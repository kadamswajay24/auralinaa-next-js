'use server';

import { signIn, signOut } from '@/auth';
import { AuthError } from 'next-auth';
import mongoose from 'mongoose';
import dbConnect from '@/lib/db';
import { getCurrentUser, requireAdminUser } from '@/lib/session';
import User, { findUserByEmail, normalizeEmail, verifyPassword } from '@/models/User';
import Product from '@/models/Product';
import Order from '@/models/Order';
import Counter from '@/models/Counter';
import RateLimit from '@/models/RateLimit';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

const SUPER_ADMIN_EMAIL = 'admin@auralinaa.com';

// Server actions are directly callable endpoints, so every privileged
// action must check authorization itself -- middleware alone is not enough.
// Roles/emails are re-read from the database (see lib/session.js) so a
// demoted admin loses access immediately instead of at token expiry.
async function requireAdmin() {
  return requireAdminUser();
}

async function requireSuperAdmin() {
  const user = await getCurrentUser();
  return user?.email === SUPER_ADMIN_EMAIL ? user : null;
}

function isValidId(id) {
  return typeof id === 'string' && mongoose.isValidObjectId(id);
}

// --- Input validation (never trust client-side constraints) ---

function asTrimmedString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateName(value, label = 'Name') {
  const name = asTrimmedString(value);
  if (!name) return `${label} is required.`;
  if (name.length > 60) return `${label} must be 60 characters or fewer.`;
  return null;
}

function validateEmail(normalizedEmail) {
  if (!normalizedEmail) return 'Email is required.';
  if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return 'Enter a valid email address.';
  }
  return null;
}

function validateNewPassword(password) {
  if (typeof password !== 'string' || !password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  // bcrypt only uses the first 72 bytes; reject longer instead of truncating
  if (Buffer.byteLength(password, 'utf8') > 72) return 'Password must be 72 bytes or fewer.';
  return null;
}

const PRODUCT_CATEGORIES = ['Fish', 'Prawns', 'Crabs', 'Lobster', 'Squid', 'Shellfish'];

function parseProductForm(formData) {
  const name = asTrimmedString(formData.get('name'));
  const category = asTrimmedString(formData.get('category'));
  const description = asTrimmedString(formData.get('description'));
  const unit = asTrimmedString(formData.get('unit')) || '/kg';
  const certification = asTrimmedString(formData.get('certification'));
  const price = Number(formData.get('price'));
  const stockRaw = formData.get('stockQuantity');
  const stockQuantity = stockRaw === null || stockRaw === '' ? 0 : Number(stockRaw);

  if (!name) return { error: 'Product name is required.' };
  if (name.length > 60) return { error: 'Product name must be 60 characters or fewer.' };
  if (!Number.isFinite(price) || price <= 0) return { error: 'Enter a valid price greater than 0.' };
  if (!PRODUCT_CATEGORIES.includes(category)) return { error: 'Select a valid category.' };
  if (!description) return { error: 'Description is required.' };
  if (description.length > 2000) return { error: 'Description must be 2000 characters or fewer.' };
  if (unit.length > 20) return { error: 'Unit must be 20 characters or fewer.' };
  if (certification.length > 60) return { error: 'Certification must be 60 characters or fewer.' };
  if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
    return { error: 'Stock quantity must be a whole number of 0 or more.' };
  }

  return {
    data: {
      name,
      price,
      category,
      description,
      unit,
      certification,
      stockQuantity,
      inStock: stockQuantity > 0,
    },
  };
}

// --- Rate limiting (shared MongoDB store, works across serverless
// instances; expired windows are removed by the resetAt TTL index) ---

const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 15 * 60 * 1000;

async function isRateLimited(action, email) {
  let ip = 'unknown';
  try {
    const h = await headers();
    ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown';
  } catch {
    // headers unavailable; fall back to email-only keying
  }
  const key = `${action}:${ip}:${normalizeEmail(email)}`;

  try {
    await dbConnect();
    const now = new Date();

    const active = await RateLimit.findOneAndUpdate(
      { _id: key, resetAt: { $gt: now } },
      { $inc: { count: 1 } },
      { returnDocument: 'after' }
    );
    if (active) {
      return active.count > RATE_LIMIT;
    }

    // No live window: start a new one (also resets an expired document).
    await RateLimit.findOneAndUpdate(
      { _id: key },
      { $set: { count: 1, resetAt: new Date(now.getTime() + RATE_WINDOW_MS) } },
      { upsert: true, returnDocument: 'after' }
    );
    return false;
  } catch (error) {
    // Fail open: a limiter outage must not lock everyone out of sign-in
    // (the auth/register/order DB operations themselves will still fail
    // normally if the database is unreachable).
    console.error('Rate limit check failed, allowing request:', error);
    return false;
  }
}

// --- Product image uploads ---
// The extension is derived from the file's actual bytes (magic numbers),
// never from the client-supplied filename or MIME type, and the stored
// filename is a random UUID -- so neither path traversal nor disguised
// content (e.g. HTML renamed to .png) can get through.

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function detectImageExtension(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  const head = buffer.subarray(0, 12).toString('latin1');
  if (head.startsWith('GIF87a') || head.startsWith('GIF89a')) return 'gif';
  if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') return 'webp';
  if (head.slice(4, 8) === 'ftyp' && ['avif', 'avis'].includes(head.slice(8, 12))) return 'avif';
  return null;
}

async function saveProductImage(imageFile) {
  if (!imageFile) return { path: null };
  if (typeof imageFile === 'string' || typeof imageFile.arrayBuffer !== 'function') {
    return { error: 'Upload a valid image file.' };
  }
  if (!imageFile.size) return { path: null };
  if (imageFile.size > MAX_IMAGE_BYTES) return { error: 'Image must be 5MB or smaller.' };

  const buffer = Buffer.from(await imageFile.arrayBuffer());
  const extension = detectImageExtension(buffer);
  if (!extension) return { error: 'Only JPG, PNG, WebP, AVIF or GIF images are allowed.' };

  const filename = `${randomUUID()}.${extension}`;
  const uploadDir = path.join(process.cwd(), 'uploads');
  await fs.promises.mkdir(uploadDir, { recursive: true });
  await fs.promises.writeFile(path.join(uploadDir, filename), buffer);
  return { path: `/uploads/${filename}` };
}

async function removeUploadedImage(imagePath) {
  if (!imagePath || !imagePath.startsWith('/uploads/')) return;
  const filename = path.basename(imagePath);
  // New uploads live in uploads/; legacy ones are in public/uploads/
  const dirs = [
    path.join(process.cwd(), 'uploads'),
    path.join(process.cwd(), 'public', 'uploads'),
  ];
  for (const dir of dirs) {
    try {
      await fs.promises.unlink(path.join(/*turbopackIgnore: true*/ dir, filename));
      return;
    } catch (err) {
      if (err.code !== 'ENOENT') console.error('Failed to remove uploaded image:', err);
    }
  }
}

export async function addProduct(prevState, formData) {
  try {
    if (!(await requireAdmin())) {
      return { message: 'Access denied. Admin privileges required.' };
    }

    const parsed = parseProductForm(formData);
    if (parsed.error) return { message: parsed.error };

    await dbConnect();

    const saved = await saveProductImage(formData.get('image'));
    if (saved.error) return { message: saved.error };

    try {
      await Product.create({ ...parsed.data, image: saved.path });
    } catch (createError) {
      await removeUploadedImage(saved.path);
      throw createError;
    }

    revalidatePath('/admin/products');
    revalidatePath('/');
    return { message: 'Product added successfully!' };
  } catch (error) {
    console.error('Error adding product:', error);
    return { message: 'Failed to add product.' };
  }
}

export async function deleteProduct(id) {
  try {
    if (!(await requireAdmin())) {
      throw new Error('Access denied.');
    }
    if (!isValidId(id)) {
      throw new Error('Product not found.');
    }

    await dbConnect();
    const existing = await Product.findById(id).lean();
    await Product.findByIdAndDelete(id);
    if (existing) await removeUploadedImage(existing.image);
    revalidatePath('/admin/products');
    revalidatePath('/');
  } catch (error) {
    console.error('Error deleting product:', error);
    throw new Error('Failed to delete product.');
  }
}

export async function updateProduct(id, prevState, formData) {
  try {
    if (!(await requireAdmin())) {
      return { message: 'Access denied. Admin privileges required.' };
    }

    const parsed = parseProductForm(formData);
    if (parsed.error) return { message: parsed.error };
    if (!isValidId(id)) return { message: 'Product not found.' };

    await dbConnect();

    const existing = await Product.findById(id).lean();
    if (!existing) return { message: 'Product not found.' };

    const saved = await saveProductImage(formData.get('image'));
    if (saved.error) return { message: saved.error };

    const updateData = { ...parsed.data };
    if (saved.path) updateData.image = saved.path;

    try {
      await Product.findByIdAndUpdate(id, updateData);
    } catch (updateError) {
      await removeUploadedImage(saved.path);
      throw updateError;
    }
    if (saved.path) await removeUploadedImage(existing.image);

    revalidatePath('/admin/products');
    revalidatePath('/');
    return { message: 'Product updated successfully!' };
  } catch (error) {
    console.error('Error updating product:', error);
    return { message: 'Failed to update product.' };
  }
}

export async function authenticate(prevState, formData) {
  try {
    const email = formData.get('email');
    const password = formData.get('password');

    if (await isRateLimited('login', email)) {
      return 'Too many sign-in attempts. Please try again later.';
    }
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return 'Invalid credentials.';
    }

    await signIn('credentials', formData);
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case 'CredentialsSignin':
          return 'Invalid credentials.';
        default:
          return 'Something went wrong.';
      }
    }
    throw error;
  }
}

export async function authenticateAdmin(prevState, formData) {
  const { email: rawEmail, password } = Object.fromEntries(formData);
  const email = normalizeEmail(rawEmail);

  try {
    if (await isRateLimited('admin-login', email)) {
      return 'Too many sign-in attempts. Please try again later.';
    }
    if (!email || typeof password !== 'string' || !password) {
      return 'Invalid admin credentials.';
    }

    await dbConnect();

    // Verify the password first: account existence and role must never be
    // revealed to someone who doesn't hold the credentials. Unknown emails
    // return the same message (and timing cost) as a wrong password.
    const user = await findUserByEmail(email, { includePassword: true });
    const passwordValid = await verifyPassword(user?.password, password);
    if (!user || !passwordValid) {
      return 'Invalid admin credentials.';
    }
    if (user.role !== 'admin') {
      return 'Access denied. Admin privileges required.';
    }

    await signIn('credentials', { 
      email, 
      password, 
      redirectTo: '/admin' 
    });
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case 'CredentialsSignin':
          return 'Invalid admin credentials.';
        default:
          return 'Something went wrong.';
      }
    }
    throw error;
  }
}

export async function register(prevState, formData) {
  const { name: rawName, email: rawEmail, password } = Object.fromEntries(formData);
  const name = asTrimmedString(rawName);
  const email = normalizeEmail(rawEmail);

  try {
    if (await isRateLimited('register', email)) {
      return 'Too many attempts. Please try again later.';
    }

    const validationError = validateName(name) || validateEmail(email) || validateNewPassword(password);
    if (validationError) return validationError;

    await dbConnect();

    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      return 'User already exists.';
    }

    await User.create({ name, email, password });
  } catch (error) {
    return 'Failed to register user.';
  }
  
  // Login after registration
  try {
    await signIn('credentials', { email, password });
  } catch (error) {
    if (error instanceof AuthError) {
        switch (error.type) {
          case 'CredentialsSignin':
            return 'Invalid credentials.';
          default:
            return 'Something went wrong.';
        }
      }
      throw error;
  }
}

export async function handleSignOut() {
    await signOut();
}

export async function createUserByAdmin(prevState, formData) {
  const name = asTrimmedString(formData.get('name'));
  const password = formData.get('password');
  const requestedRole = formData.get('role') || 'user';

  try {
    const user = await requireAdmin();
    if (!user) {
      return { error: 'Access denied. Admin privileges required.' };
    }

    const isSuperAdmin = user.email === SUPER_ADMIN_EMAIL;

    // Only Super Admin can create Admin accounts; anything else is a User
    const role = requestedRole === 'admin' ? 'admin' : 'user';
    if (role === 'admin' && !isSuperAdmin) {
      return { error: 'Only the Super Admin (admin@auralinaa.com) can create Admin accounts.' };
    }

    const email = normalizeEmail(formData.get('email'));
    const validationError = validateName(name) || validateEmail(email) || validateNewPassword(password);
    if (validationError) {
      return { error: validationError };
    }

    await dbConnect();

    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      return { error: 'User with this email already exists.' };
    }

    await User.create({ name, email, password, role });
    revalidatePath('/admin/users');
    return { success: `Successfully created ${role} account!` };
  } catch (error) {
    console.error('Error creating user:', error);
    return { error: 'Failed to create user.' };
  }
}

export async function toggleUserRole(userId, currentRole) {
  try {
    const user = await requireSuperAdmin();
    if (!user) {
      return { error: 'Only the Super Admin (admin@auralinaa.com) can change user roles.' };
    }
    const currentUserEmail = user.email;

    if (!isValidId(userId)) {
      return { error: 'User not found in database.' };
    }

    await dbConnect();

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return { error: 'User not found in database.' };
    }

    // Prevent demoting self
    if (normalizeEmail(targetUser.email) === currentUserEmail) {
      return { error: 'You cannot demote your own account.' };
    }

    // Prevent demoting Super Admin
    if (normalizeEmail(targetUser.email) === SUPER_ADMIN_EMAIL) {
      return { error: 'Super Admin account role cannot be changed.' };
    }

    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    await User.findByIdAndUpdate(userId, { role: newRole });
    revalidatePath('/admin/users');
    return { success: true };
  } catch (error) {
    console.error('Error updating user role:', error);
    return { error: 'Failed to update user role.' };
  }
}

export async function deleteUser(userId) {
  try {
    const user = await requireAdmin();
    if (!user) {
      return { error: 'Access denied. Admin privileges required.' };
    }
    const currentUserEmail = user.email;

    if (!isValidId(userId)) {
      return { error: 'User not found in database.' };
    }

    await dbConnect();

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return { error: 'User not found in database.' };
    }

    // Prevent self deletion
    if (normalizeEmail(targetUser.email) === currentUserEmail) {
      return { error: 'You cannot delete your own account.' };
    }

    // Prevent deleting Super Admin
    if (normalizeEmail(targetUser.email) === SUPER_ADMIN_EMAIL) {
      return { error: 'Super Admin account cannot be deleted.' };
    }

    await User.findByIdAndDelete(userId);
    revalidatePath('/admin/users');
    return { success: true };
  } catch (error) {
    console.error('Error deleting user:', error);
    return { error: 'Failed to delete user.' };
  }
}

// --- Cash on delivery orders ---
// Prices and stock are always re-read from the database; the client only
// supplies product ids and quantities.

function parseCartItems(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return { error: 'Your cart is empty.' };

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: 'Your cart is empty.' };
  }
  if (!Array.isArray(parsed) || parsed.length === 0) return { error: 'Your cart is empty.' };

  const merged = new Map();
  for (const item of parsed) {
    if (!item || typeof item !== 'object' || !isValidId(item.id)) {
      return { error: 'One item in your cart is no longer available.' };
    }
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return { error: 'Invalid quantity for an item in your cart.' };
    }
    merged.set(item.id, (merged.get(item.id) || 0) + quantity);
  }

  const items = [...merged.entries()].map(([id, quantity]) => ({ id, quantity }));
  if (items.some((item) => item.quantity > 99)) {
    return { error: 'Invalid quantity for an item in your cart.' };
  }
  return { items };
}

async function restoreStock(items) {
  for (const item of items) {
    // Compensating rollback for the non-transactional decrement loop:
    // retry once per item before giving up (and logging loudly).
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const product = await Product.findByIdAndUpdate(
          item.id,
          { $inc: { stockQuantity: item.quantity } },
          { returnDocument: 'after' }
        );
        if (product) {
          await Product.findByIdAndUpdate(item.id, { inStock: product.stockQuantity > 0 });
        }
        break;
      } catch (error) {
        if (attempt === 1) {
          console.error('Failed to restore stock for product:', item.id, error);
        }
      }
    }
  }
}

export async function createOrder(prevState, formData) {
  const customerName = asTrimmedString(formData.get('name'));
  const email = normalizeEmail(formData.get('email'));
  const customerPhone = asTrimmedString(formData.get('phone'));
  const addressLine1 = asTrimmedString(formData.get('addressLine1'));
  const addressLine2 = asTrimmedString(formData.get('addressLine2'));
  const landmark = asTrimmedString(formData.get('landmark'));
  const city = asTrimmedString(formData.get('city'));
  const state = asTrimmedString(formData.get('state'));
  const pincode = asTrimmedString(formData.get('pincode'));
  const idempotencyKey = asTrimmedString(formData.get('idempotencyKey'));

  try {
    if (await isRateLimited('order', email)) {
      return { error: 'Too many orders placed recently. Please try again later.' };
    }

    const parsed = parseCartItems(formData.get('items'));
    if (parsed.error) return { error: parsed.error };

    // Only a plain 10-digit Indian mobile (starting 6-9) is accepted.
    const phoneMatch = customerPhone.match(/^([6-9]\d{9})$/);

    const validationError =
      validateName(customerName, 'Full name') ||
      validateEmail(email) ||
      (!customerPhone
        ? 'Phone number is required.'
        : !phoneMatch
          ? 'Enter a valid 10-digit mobile number.'
          : null) ||
      validateName(addressLine1, 'Flat / house number') ||
      (!addressLine2
        ? 'Street address is required.'
        : addressLine2.length < 5
          ? 'Enter your street address (street and locality).'
          : addressLine2.length > 160
            ? 'Street address must be 160 characters or fewer.'
            : null) ||
      (landmark.length > 100 ? 'Landmark must be 100 characters or fewer.' : null) ||
      validateName(city, 'City') ||
      validateName(state, 'State') ||
      (!/^[0-9]{6}$/.test(pincode) ? 'Enter a valid 6-digit pincode.' : null);
    if (validationError) return { error: validationError };
    if (idempotencyKey && !/^[A-Za-z0-9-]{8,64}$/.test(idempotencyKey)) {
      return { error: 'Invalid checkout session. Please refresh the page and try again.' };
    }

    await dbConnect();

    // Idempotent retry: a resubmitted checkout with the same key returns
    // the original order instead of decrementing stock a second time.
    if (idempotencyKey) {
      const existing = await Order.findOne({ idempotencyKey }).lean();
      if (existing) {
        return {
          success: 'Order placed successfully.',
          orderId: existing._id.toString(),
          orderNumber: existing.orderNumber || null,
          totalAmount: existing.totalAmount,
        };
      }
    }

    const productsById = new Map();
    for (const item of parsed.items) {
      const product = await Product.findById(item.id).lean();
      if (!product) {
        return { error: 'One item in your cart is no longer available.' };
      }
      if (!Number.isInteger(product.stockQuantity) || product.stockQuantity < item.quantity) {
        return { error: `${product.name} is out of stock.` };
      }
      productsById.set(item.id, product);
    }

    const decremented = [];
    try {
      const orderItems = [];
      let totalAmount = 0;

      for (const item of parsed.items) {
        const updated = await Product.findOneAndUpdate(
          { _id: item.id, stockQuantity: { $gte: item.quantity } },
          { $inc: { stockQuantity: -item.quantity } },
          { returnDocument: 'after' }
        );
        if (!updated) {
          await restoreStock(decremented);
          return { error: 'One item just went out of stock. Please review your cart.' };
        }
        decremented.push(item);
        if (updated.stockQuantity === 0) {
          await Product.findByIdAndUpdate(item.id, { inStock: false });
        }

        const product = productsById.get(item.id);
        orderItems.push({
          product: item.id,
          name: product.name,
          price: product.price,
          quantity: item.quantity,
          unit: product.unit || '/kg',
        });
        totalAmount += product.price * item.quantity;
      }

      const counter = await Counter.findOneAndUpdate(
        { _id: 'order' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after' }
      );

      const order = await Order.create({
        customerName,
        customerEmail: email,
        customerPhone: phoneMatch[1],
        deliveryAddress: `${addressLine1}, ${addressLine2}${landmark ? `, Landmark: ${landmark}` : ''}, ${city}, ${state} - ${pincode}`,
        addressLine1,
        addressLine2,
        landmark,
        city,
        state,
        pincode,
        items: orderItems,
        totalAmount: Math.round(totalAmount * 100) / 100,
        paymentMethod: 'cod',
        paymentStatus: 'unpaid',
        status: 'pending',
        orderNumber: `AUR-${String(counter.seq).padStart(6, '0')}`,
        idempotencyKey: idempotencyKey || undefined,
        history: [
          { field: 'status', from: null, to: 'pending', by: email, note: 'Order placed' },
        ],
      });

      revalidatePath('/');
      revalidatePath('/admin/products');
      revalidatePath('/admin/orders');
      return {
        success: 'Order placed successfully.',
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        totalAmount: order.totalAmount,
      };
    } catch (innerError) {
      await restoreStock(decremented);
      // Lost a race with the same idempotency key: return the winning order.
      if (innerError?.code === 11000 && idempotencyKey) {
        const existing = await Order.findOne({ idempotencyKey }).lean().catch(() => null);
        if (existing) {
          return {
            success: 'Order placed successfully.',
            orderId: existing._id.toString(),
            orderNumber: existing.orderNumber || null,
            totalAmount: existing.totalAmount,
          };
        }
      }
      throw innerError;
    }
  } catch (error) {
    console.error('Error creating order:', error);
    return { error: 'Failed to place your order. Please try again.' };
  }
}

const ORDER_TRANSITIONS = {
  pending: ['pending', 'confirmed', 'cancelled'],
  confirmed: ['confirmed', 'delivered', 'cancelled'],
  delivered: ['delivered'],
  cancelled: ['cancelled'],
};

export async function updateOrderStatus(orderId, prevState, formData) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return { error: 'Access denied. Admin privileges required.' };
    }
    if (!isValidId(orderId)) {
      return { error: 'Order not found.' };
    }

    const status = asTrimmedString(formData.get('status'));
    const paymentStatus = asTrimmedString(formData.get('paymentStatus'));
    const note = asTrimmedString(formData.get('note'));
    const expectedVersion = Number(formData.get('expectedVersion'));
    if (
      !['pending', 'confirmed', 'delivered', 'cancelled'].includes(status) ||
      !['unpaid', 'paid'].includes(paymentStatus)
    ) {
      return { error: 'Invalid order status.' };
    }
    if (note.length > 200) {
      return { error: 'Note must be 200 characters or fewer.' };
    }

    await dbConnect();
    const order = await Order.findById(orderId);
    if (!order) {
      return { error: 'Order not found.' };
    }

    // Stale-form guard: the form must have been rendered with the order's
    // current version. A second tab, a back/forward-cache page, or any
    // form rendered before the last save is rejected instead of silently
    // submitting its outdated status/payment choices.
    if (!Number.isInteger(expectedVersion) || expectedVersion !== order.__v) {
      return { error: 'This order was just updated elsewhere. Refresh the page and try again.' };
    }

    if (!ORDER_TRANSITIONS[order.status]?.includes(status)) {
      return { error: `A ${order.status} order cannot move to ${status}.` };
    }
    // COD cash is collected on delivery, so payment can only be recorded
    // against a delivered order, and cancelled orders are frozen.
    if (order.status === 'cancelled' && (status !== order.status || paymentStatus !== order.paymentStatus)) {
      return { error: 'A cancelled order cannot be changed.' };
    }
    if (paymentStatus === 'paid' && order.paymentStatus !== 'paid' && status !== 'delivered') {
      return { error: 'COD payment can only be recorded once the order is delivered.' };
    }
    if (paymentStatus === 'unpaid' && order.paymentStatus === 'paid' && status !== 'delivered') {
      return { error: 'A paid order cannot move back before delivery.' };
    }

    const statusChanged = status !== order.status;
    const paymentChanged = paymentStatus !== order.paymentStatus;
    if (!statusChanged && !paymentChanged) {
      return { success: 'Order updated.' };
    }

    const cancelling = status === 'cancelled' && order.status !== 'cancelled';
    const now = new Date();

    if (statusChanged) {
      order.history.push({ field: 'status', from: order.status, to: status, by: admin.email, note, at: now });
      if (status === 'confirmed') order.confirmedAt = now;
      if (status === 'delivered') order.deliveredAt = now;
      if (status === 'cancelled') order.cancelledAt = now;
      order.status = status;
    }
    if (paymentChanged) {
      order.history.push({
        field: 'payment',
        from: order.paymentStatus,
        to: paymentStatus,
        by: admin.email,
        note: statusChanged ? '' : note,
        at: now,
      });
      order.paidAt = paymentStatus === 'paid' ? now : null;
      order.paymentStatus = paymentStatus;
    }

    try {
      await order.save();
    } catch (saveError) {
      if (saveError.name === 'VersionError') {
        return { error: 'This order was just updated by someone else. Refresh the page and try again.' };
      }
      throw saveError;
    }

    if (cancelling) {
      await restoreStock(order.items.map((item) => ({ id: item.product, quantity: item.quantity })));
    }

    revalidatePath('/admin/orders');
    revalidatePath('/admin/products');
    revalidatePath('/');
    return { success: 'Order updated.' };
  } catch (error) {
    console.error('Error updating order:', error);
    return { error: 'Failed to update order.' };
  }
}

// --- Customer account ---

export async function cancelMyOrder(orderId, prevState, formData) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { error: 'Please sign in to manage your orders.' };
    }
    if (!isValidId(orderId)) {
      return { error: 'Order not found.' };
    }

    const expectedVersion = Number(formData.get('expectedVersion'));
    const note = asTrimmedString(formData.get('note'));
    if (note.length > 200) {
      return { error: 'Note must be 200 characters or fewer.' };
    }

    await dbConnect();
    const order = await Order.findById(orderId);
    if (!order || normalizeEmail(order.customerEmail) !== user.email) {
      return { error: 'Order not found.' };
    }
    if (!Number.isInteger(expectedVersion) || expectedVersion !== order.__v) {
      return { error: 'This order was just updated elsewhere. Refresh the page and try again.' };
    }
    if (!['pending', 'confirmed'].includes(order.status)) {
      return { error: `A ${order.status} order cannot be cancelled.` };
    }

    const now = new Date();
    order.history.push({
      field: 'status',
      from: order.status,
      to: 'cancelled',
      by: user.email,
      note: note || 'Cancelled by customer',
      at: now,
    });
    order.status = 'cancelled';
    order.cancelledAt = now;

    try {
      await order.save();
    } catch (saveError) {
      if (saveError.name === 'VersionError') {
        return { error: 'This order was just updated elsewhere. Refresh the page and try again.' };
      }
      throw saveError;
    }

    await restoreStock(order.items.map((item) => ({ id: item.product, quantity: item.quantity })));

    revalidatePath('/account');
    revalidatePath('/account/orders');
    revalidatePath(`/account/orders/${orderId}`);
    revalidatePath('/');
    revalidatePath('/admin/products');
    revalidatePath('/admin/orders');
    return { success: 'Order cancelled. Its items are back in stock.' };
  } catch (error) {
    console.error('Error cancelling order:', error);
    return { error: 'Failed to cancel this order. Please try again.' };
  }
}

export async function updateMyProfile(prevState, formData) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return { error: 'Please sign in to manage your account.' };
    }

    const name = asTrimmedString(formData.get('name'));
    const validationError = validateName(name, 'Full name');
    if (validationError) return { error: validationError };

    await dbConnect();
    const user = await User.findById(currentUser.id);
    if (!user) {
      return { error: 'Account not found.' };
    }
    user.name = name;
    await user.save();

    revalidatePath('/account');
    revalidatePath('/account/settings');
    revalidatePath('/');
    return { success: 'Profile updated.' };
  } catch (error) {
    console.error('Error updating profile:', error);
    return { error: 'Failed to update your profile.' };
  }
}

export async function changeMyPassword(prevState, formData) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return { error: 'Please sign in to manage your account.' };
    }

    const currentPassword = formData.get('currentPassword');
    const newPassword = formData.get('newPassword');
    const confirmPassword = formData.get('confirmPassword');

    if (typeof newPassword !== 'string' || newPassword !== confirmPassword) {
      return { error: 'New passwords do not match.' };
    }
    const validationError = validateNewPassword(newPassword);
    if (validationError) return { error: validationError };

    await dbConnect();
    const user = await User.findById(currentUser.id).select('+password');
    if (!user) {
      return { error: 'Account not found.' };
    }
    if (!(await verifyPassword(user.password, currentPassword))) {
      return { error: 'Current password is incorrect.' };
    }

    // Pre-save hook hashes the new password. Existing sessions/JWTs are
    // stateless and remain valid until they expire.
    user.password = newPassword;
    user.markModified('password');
    await user.save();

    return { success: 'Password changed.' };
  } catch (error) {
    console.error('Error changing password:', error);
    return { error: 'Failed to change your password.' };
  }
}



