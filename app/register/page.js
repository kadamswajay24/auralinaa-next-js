'use client';

import { useActionState } from 'react';
import { CircleAlert } from 'lucide-react';
import { register } from '@/app/lib/actions';

export default function RegisterPage() {
  const [state, formAction, isPending] = useActionState(register, undefined);

  return (
    <div className="flex items-center justify-center min-h-screen bg-navy px-4 py-10">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl border border-ink-900/10 shadow-sm">
        <div>
          <h2 className="text-2xl font-medium text-ink-900">Create account</h2>
          <p className="text-sm text-ink-600 mt-1">Join Auralinaa Foods today</p>
        </div>

        <form action={formAction} className="mt-8 space-y-5">
          <div className="space-y-4">
            <div>
                <label htmlFor="name" className="block text-sm font-medium text-ink-600 mb-1.5">
                    Full name
                </label>
                <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    className="w-full px-4 py-3 rounded-lg border border-ink-900/15 bg-white text-ink-900 placeholder:text-ink-400 outline-none transition-colors focus:border-coral focus:ring-2 focus:ring-coral/25"
                    placeholder="John Doe"
                />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-ink-600 mb-1.5">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="w-full px-4 py-3 rounded-lg border border-ink-900/15 bg-white text-ink-900 placeholder:text-ink-400 outline-none transition-colors focus:border-coral focus:ring-2 focus:ring-coral/25"
                placeholder="you@example.com"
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
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={72}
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
            {isPending ? 'Creating account…' : 'Create account'}
          </button>

          {state && (
              <div className="flex items-center gap-2 text-red-600">
                  <CircleAlert size={16} className="shrink-0" />
                  <p className="text-sm">{state}</p>
              </div>
          )}
        </form>

        <div className="text-sm text-ink-600 border-t border-ink-900/10 pt-6 mt-6">
            <p>
                Already have an account?{' '}
                <a href="/login" className="font-medium text-coral-dark hover:text-coral transition-colors">
                    Sign in
                </a>
            </p>
        </div>
      </div>
    </div>
  );
}
