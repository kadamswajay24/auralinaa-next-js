import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { authConfig } from './auth.config';
import dbConnect from './lib/db';
import { findUserByEmail, isBcryptHash, normalizeEmail, verifyPassword } from './models/User';

export const { auth, signIn, signOut, handlers } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET,
  providers: [
    Credentials({
      async authorize(credentials) {
        await dbConnect();

        try {
          const email = normalizeEmail(credentials?.email);
          const password = credentials?.password;
          if (!email || typeof password !== 'string' || !password) return null;

          const user = await findUserByEmail(email, { includePassword: true });
          if (!user) return null;

          const isLegacyPassword = !isBcryptHash(user.password);
          const passwordValid = await verifyPassword(user.password, password);
          if (!passwordValid) return null;

          // Transparent migration: re-hash legacy plain-text passwords and
          // normalize mixed-case emails on successful sign-in. The User
          // pre-save hook performs the actual hashing.
          const normalizedEmail = normalizeEmail(user.email);
          let migrated = false;
          if (isLegacyPassword) {
            user.password = password;
            // Same value as loaded, so force the pre-save hook to re-hash it
            user.markModified('password');
            migrated = true;
          }
          if (normalizedEmail !== user.email) {
            user.email = normalizedEmail;
            migrated = true;
          }
          if (migrated) {
            try {
              await user.save();
            } catch (migrationError) {
              console.error('Failed to migrate legacy credentials:', migrationError);
            }
          }

          return {
            id: user._id.toString(),
            name: user.name,
            email: normalizedEmail,
            role: user.role,
          };

        } catch (error) {
          console.error('Auth error:', error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
  },
});

export const { GET, POST } = handlers;
