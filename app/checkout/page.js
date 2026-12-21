import { auth } from '@/auth';
import CheckoutForm from './CheckoutForm';

export default async function CheckoutPage() {
  const session = await auth();

  return (
    <main className="min-h-screen bg-ink-50 px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-medium text-ink-900">Checkout</h1>
        <p className="text-sm text-ink-600 mt-1">Cash on delivery — pay when your order arrives.</p>
        <CheckoutForm
          userName={session?.user?.name || ''}
          userEmail={session?.user?.email || ''}
        />
      </div>
    </main>
  );
}
