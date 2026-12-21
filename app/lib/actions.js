'use server';

import { signIn, signOut } from '@/auth';
import { AuthError } from 'next-auth';
import mongoose from 'mongoose';
import dbConnect from '@/lib/db';
import { getCurrentUser, requireAdminUser } from '@/lib/session';
import User, { findUserByEmail, normalizeEmail, verifyPassword } from '@/models/User';
import Product from '@/models/Product';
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

// --- Rate limiting (best-effort, per-instance; use a shared store in prod) ---

const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const rateLimitAttempts = new Map();

async function isRateLimited(action, email) {
  let ip = 'unknown';
  try {
    const h = await headers();
    ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown';
  } catch {
    // headers unavailable; fall back to email-only keying
  }
  const key = `${action}:${ip}:${normalizeEmail(email)}`;
  const now = Date.now();

  if (rateLimitAttempts.size > 1000) {
    for (const [k, entry] of rateLimitAttempts) {
      if (entry.resetAt <= now) rateLimitAttempts.delete(k);
    }
  }

  const entry = rateLimitAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitAttempts.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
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
  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  await fs.promises.mkdir(uploadDir, { recursive: true });
  await fs.promises.writeFile(path.join(uploadDir, filename), buffer);
  return { path: `/uploads/${filename}` };
}

async function removeUploadedImage(imagePath) {
  if (!imagePath || !imagePath.startsWith('/uploads/')) return;
  const filename = path.basename(imagePath);
  try {
    await fs.promises.unlink(path.join(process.cwd(), 'public', 'uploads', filename));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Failed to remove uploaded image:', err);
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

export async function toggleProductStock(id, inStock) {
  try {
    if (!(await requireAdmin())) {
      throw new Error('Access denied.');
    }
    if (!isValidId(id)) {
      throw new Error('Product not found.');
    }

    await dbConnect();
    await Product.findByIdAndUpdate(id, { inStock: Boolean(inStock) });
    revalidatePath('/admin/products');
    revalidatePath('/');
  } catch (error) {
    console.error('Error updating stock:', error);
    throw new Error('Failed to update stock.');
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



