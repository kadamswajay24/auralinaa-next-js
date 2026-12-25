import { redirect } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { getCurrentUser } from '@/lib/session';
import dbConnect from '@/lib/db';
import Order from '@/models/Order';

export const dynamic = 'force-dynamic';

export default async function AccountAddressesPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?callbackUrl=/account/addresses');

  await dbConnect();
  const orders = await Order.find({ customerEmail: user.email })
    .sort({ createdAt: -1 })
    .select('addressLine1 addressLine2 landmark city state pincode deliveryAddress createdAt')
    .lean();

  const seen = new Set();
  const addresses = [];
  for (const order of orders) {
    const key = order.addressLine1
      ? [order.addressLine1, order.addressLine2, order.landmark, order.city, order.state, order.pincode].join('|')
      : `${order.deliveryAddress || ''}|${order.city}|${order.pincode}`;
    if (seen.has(key)) continue;
    seen.add(key);
    addresses.push(order);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-600">
        Addresses from your past orders. When you are signed in, your most recent address is filled in automatically at checkout.
      </p>

      {addresses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-ink-900/10 p-12 text-center">
          <div className="flex justify-center mb-4 text-ink-400">
            <MapPin size={28} />
          </div>
          <h2 className="text-lg font-medium text-ink-900">No saved addresses yet</h2>
          <p className="text-ink-600 mt-2">Delivery addresses from your orders will appear here.</p>
        </div>
      ) : (
        addresses.map((order, index) => (
          <div key={index} className="bg-white rounded-2xl border border-ink-900/10 p-5">
            {order.addressLine1 ? (
              <p className="text-sm text-ink-600 leading-relaxed">
                <span className="font-medium text-ink-900">{order.addressLine1}</span>
                <br />
                {order.addressLine2}
                {order.landmark && <><br />Landmark: {order.landmark}</>}
                <br />
                {order.city}{order.state ? `, ${order.state}` : ''} — <span className="tabular-nums">{order.pincode}</span>
              </p>
            ) : (
              <p className="text-sm text-ink-600 leading-relaxed">
                {order.deliveryAddress}, {order.city} — <span className="tabular-nums">{order.pincode}</span>
              </p>
            )}
            <p className="text-xs text-ink-400 mt-2">
              Last used {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN') : ''}
              {order.orderNumber ? ` · ${order.orderNumber}` : ''}
            </p>
          </div>
        ))
      )}
    </div>
  );
}
