'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { changeMyPassword, updateMyProfile } from '@/app/lib/actions';

const inputClassName = 'w-full px-4 py-3 rounded-lg border border-ink-900/15 bg-white text-ink-900 placeholder:text-ink-400 outline-none transition-colors focus:border-coral focus:ring-2 focus:ring-coral/25';
const labelClassName = 'block text-sm font-medium text-ink-600 mb-1.5';
const buttonClassName = 'bg-coral hover:bg-coral-dark text-white rounded-lg px-5 py-2.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2';

function Feedback({ state }) {
  if (!state) return null;
  if (state.error) return <p className="text-sm text-red-600" role="alert">{state.error}</p>;
  if (state.success) return <p className="text-sm text-green-700">{state.success}</p>;
  return null;
}

export function UpdateProfileForm({ userName, userEmail }) {
  const [state, formAction, isPending] = useActionState(updateMyProfile, null);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="profile-name" className={labelClassName}>Full name</label>
        <input id="profile-name" name="name" type="text" required maxLength={60} defaultValue={userName} className={inputClassName} placeholder="Your name" />
      </div>
      <div>
        <label htmlFor="profile-email" className={labelClassName}>Email address</label>
        <input id="profile-email" type="email" value={userEmail} readOnly disabled className={`${inputClassName} bg-ink-50 text-ink-600`} />
        <p className="mt-1 text-xs text-ink-400">Email cannot be changed here — it identifies your orders.</p>
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={isPending} className={buttonClassName}>
        {isPending && <Loader2 size={16} className="animate-spin" />}
        {isPending ? 'Saving' : 'Save profile'}
      </button>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, formAction, isPending] = useActionState(changeMyPassword, null);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="current-password" className={labelClassName}>Current password</label>
        <input id="current-password" name="currentPassword" type="password" autoComplete="current-password" required className={inputClassName} placeholder="••••••••" />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="new-password" className={labelClassName}>New password</label>
          <input id="new-password" name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={inputClassName} placeholder="••••••••" />
        </div>
        <div>
          <label htmlFor="confirm-password" className={labelClassName}>Confirm new password</label>
          <input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={inputClassName} placeholder="••••••••" />
        </div>
      </div>
      <p className="text-xs text-ink-400">At least 8 characters. Other devices stay signed in until their sessions expire.</p>
      <Feedback state={state} />
      <button type="submit" disabled={isPending} className={buttonClassName}>
        {isPending && <Loader2 size={16} className="animate-spin" />}
        {isPending ? 'Changing password' : 'Change password'}
      </button>
    </form>
  );
}
