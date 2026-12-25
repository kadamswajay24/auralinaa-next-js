import { getCurrentUser } from '@/lib/session';
import dbConnect from '@/lib/db';
import Order from '@/models/Order';
import CheckoutForm from './CheckoutForm';

export default async function CheckoutPage() {
  const user = await getCurrentUser();

  let initialAddress = null;
  if (user) {
    await dbConnect();
    const latest = await Order.findOne({ customerEmail: user.email })
      .sort({ createdAt: -1 })
      .select('addressLine1 addressLine2 landmark city state pincode')
      .lean();
    if (latest?.addressLine1) {
      initialAddress = {
        addressLine1: latest.addressLine1 || '',
        addressLine2: latest.addressLine2 || '',
        landmark: latest.landmark || '',
        city: latest.city || '',
        state: latest.state || '',
        pincode: latest.pincode || '',
      };
    }
  }

  return (
    <main className="min-h-screen bg-ink-50 px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-medium text-ink-900">Checkout</h1>
        <p className="text-sm text-ink-600 mt-1">Cash on delivery — pay when your order arrives.</p>
        <CheckoutForm
          userName={user?.name || ''}
          userEmail={user?.email || ''}
          initialAddress={initialAddress}
        />
      </div>
    </main>
  );
}
