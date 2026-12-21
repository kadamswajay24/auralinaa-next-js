import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    maxlength: [60, 'Name cannot be more than 60 characters'],
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    select: false,
  },
  role: {
    type: String,
    default: 'user',
    enum: ['user', 'admin'],
  },
}, { timestamps: true });

export function isBcryptHash(value) {
  return typeof value === 'string' && /^\$2[aby]\$\d{2}\$/.test(value);
}

// Compare a candidate against a stored hash, falling back to plain-text
// equality for legacy (pre-hash) records. Unknown users still pay for a
// bcrypt comparison so response timing doesn't reveal account existence.
const DUMMY_HASH = '$2b$10$1LLIOmbeCmi/KKOIEOsz3e4XmoqnDP.yI6jJLdF4/sJUN0g.QK24.';
export async function verifyPassword(storedPassword, candidate) {
  if (typeof candidate !== 'string') return false;
  if (!isBcryptHash(storedPassword)) {
    if (typeof storedPassword !== 'string') {
      await bcrypt.compare(candidate, DUMMY_HASH);
      return false;
    }
    return storedPassword === candidate;
  }
  return bcrypt.compare(candidate, storedPassword);
}

// Hash passwords on save (covers registration and admin-created accounts).
// Already-hashed values are left alone, so legacy plain-text passwords can
// be migrated by re-assigning the plain text and saving (see auth.js).
UserSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  if (isBcryptHash(this.password)) return;
  this.password = await bcrypt.hash(this.password, 10);
});

const User = mongoose.models.User || mongoose.model('User', UserSchema);

export function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Case-insensitive lookup so pre-normalization accounts (stored with mixed
// case) can still sign in; authorize() rewrites their email on login.
export async function findUserByEmail(email, { includePassword = false } = {}) {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  const query = User.findOne({
    email: new RegExp(`^${escapeRegExp(normalized)}$`, 'i'),
  });
  if (includePassword) query.select('+password');
  return query;
}

export default User;
