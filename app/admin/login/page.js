'use client';

import { useActionState } from 'react';
import { CircleAlert } from 'lucide-react';
import Image from 'next/image';
import { authenticateAdmin } from '@/app/lib/actions';

export default function AdminLoginPage() {
  const [errorMessage, formAction, isPending] = useActionState(
    authenticateAdmin,
    undefined
  );

  return (
    <div className="flex items-center justify-center min-h-screen bg-navy px-4 py-10">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl border border-ink-900/10 shadow-sm">
        <div>
            <div className="relative w-32 h-12 mb-5">
                <Image
                  src="/logo.png"
                  alt="Auralinaa"
                  fill
                  className="object-contain object-left"
                />
            </div>
            <h2 className="text-2xl font-medium text-ink-900">Admin sign in</h2>
            <p className="text-sm text-ink-600 mt-1">Authorized personnel only</p>
        </div>

        <form action={formAction} className="mt-8 space-y-5">
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-ink-600 mb-1.5">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="w-full px-4 py-3 rounded-lg border border-ink-900/15 bg-white text-ink-900 placeholder:text-ink-400 outline-none transition-colors focus:border-coral focus:ring-2 focus:ring-coral/25"
                placeholder="admin@auralinaa.com"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-ink-600 mb-1.5">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="w-full px-4 py-3 rounded-lg border border-ink-900/15 bg-white text-ink-900 placeholder:text-ink-400 outline-none transition-colors focus:border-coral focus:ring-2 focus:ring-coral/25"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full bg-coral hover:bg-coral-dark text-white rounded-lg py-3 text-base font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending ? 'Signing in…' : 'Sign in to dashboard'}
          </button>

          <div className="flex h-8 items-center" aria-live="polite" aria-atomic="true">
            {errorMessage && (
              <>
                <CircleAlert size={16} className="text-red-600 shrink-0 mr-2" />
                <p className="text-sm text-red-600">{errorMessage}</p>
              </>
            )}
          </div>
        </form>

        <div className="text-xs text-ink-400 border-t border-ink-900/10 pt-5 mt-2">
            <p>&copy; Auralinaa Foods</p>
        </div>
      </div>
    </div>
  );
}
