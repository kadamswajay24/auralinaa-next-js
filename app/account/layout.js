import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import AccountNav from './AccountNav';

export default async function AccountLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login?callbackUrl=/account');
  }

  return (
    <main className="min-h-screen bg-ink-50 px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-coral text-white text-lg font-medium flex items-center justify-center shrink-0">
            {user.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div>
            <h1 className="text-2xl font-medium text-ink-900">{user.name}</h1>
            <p className="text-sm text-ink-600">{user.email}</p>
          </div>
        </div>

        <AccountNav />

        <div className="mt-6">
          {children}
        </div>
      </div>
    </main>
  );
}
