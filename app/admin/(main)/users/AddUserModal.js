'use client';

import { useState, useActionState } from 'react';
import { Loader2, UserPlus, X } from 'lucide-react';
import { createUserByAdmin } from '@/app/lib/actions';

export default function AddUserModal({ isSuperAdmin }) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(createUserByAdmin, null);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-4 py-2 bg-coral hover:bg-coral-dark text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
      >
        <UserPlus size={16} />
        <span>{isSuperAdmin ? 'Add user or admin' : 'Add user'}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-6 relative border border-ink-900/10">
            <div className="flex justify-between items-center border-b border-ink-900/10 pb-4">
              <h3 className="text-lg font-medium text-ink-900">
                {isSuperAdmin ? 'Create user or admin' : 'Create customer user'}
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Close"
                className="text-ink-400 hover:text-ink-900 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {state?.error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm font-medium">
                {state.error}
              </div>
            )}

            {state?.success && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-600 text-sm font-medium">
                {state.success}
              </div>
            )}

            <form
              action={async (formData) => {
                await formAction(formData);
                if (!state?.error) {
                  setTimeout(() => setIsOpen(false), 800);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-ink-600 mb-1.5">
                  Full name
                </label>
                <input
                  name="name"
                  type="text"
                  required
                  placeholder="John Doe"
                  className="w-full px-3 py-2 border border-ink-900/15 rounded-lg text-sm text-ink-900 focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/25 transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-ink-600 mb-1.5">
                  Email address
                </label>
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="user@example.com"
                  className="w-full px-3 py-2 border border-ink-900/15 rounded-lg text-sm text-ink-900 focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/25 transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-ink-600 mb-1.5">
                  Password
                </label>
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-ink-900/15 rounded-lg text-sm text-ink-900 focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/25 transition-colors"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-ink-600 mb-1.5 flex items-center justify-between">
                  <span>Role</span>
                  {!isSuperAdmin && (
                    <span className="text-xs text-amber-700 font-normal">(Super admin permission needed for admin role)</span>
                  )}
                </label>
                <select
                  name="role"
                  defaultValue="user"
                  className="w-full px-3 py-2 border border-ink-900/15 rounded-lg text-sm text-ink-900 focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/25 transition-colors bg-white"
                >
                  <option value="user">User (customer)</option>
                  {isSuperAdmin && <option value="admin">Admin (full access)</option>}
                </select>
              </div>


              <div className="flex justify-end gap-3 pt-4 border-t border-ink-900/10">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 border border-ink-900/15 text-ink-600 text-sm font-medium rounded-lg hover:bg-ink-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 bg-coral hover:bg-coral-dark text-white text-sm font-medium rounded-lg disabled:opacity-50 transition-colors flex items-center gap-2"
                >
                  {isPending && <Loader2 size={16} className="animate-spin" />}
                  {isPending ? 'Creating' : 'Create account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
