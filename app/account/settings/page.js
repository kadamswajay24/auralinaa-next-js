import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { ChangePasswordForm, UpdateProfileForm } from './SettingsForms';

export const dynamic = 'force-dynamic';

export default async function AccountSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?callbackUrl=/account/settings');

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-ink-900/10 p-6">
        <h2 className="text-lg font-medium text-ink-900 mb-5">Profile</h2>
        <UpdateProfileForm userName={user.name} userEmail={user.email} />
      </div>

      <div className="bg-white rounded-2xl border border-ink-900/10 p-6">
        <h2 className="text-lg font-medium text-ink-900 mb-5">Password</h2>
        <ChangePasswordForm />
      </div>
    </div>
  );
}
