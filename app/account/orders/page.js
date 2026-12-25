import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShoppingBasket } from 'lucide-react';
import { getCurrentUser } from '@/lib/session';
import dbConnect from '@/lib/db';
import Order from '@/models/Order';

export const dynamic = 'force-dynamic';

const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export default async function AccountOrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?callbackUrl=/account/orders');

  await dbConnect();
  const orders = await Order.find({ customerEmail: user.email }).sort({ createdAt: -1 }).lean();

  return (
    <div className="space-y-4">
      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-ink-900/10 p-12 text-center">
          <div className="flex justify-center mb-4 text-ink-400">
            <ShoppingBasket size={28} />
          </div>
          <h2 className="text-lg font-medium text-ink-900">No orders yet</h2>
          <p className="text-ink-600 mt-2">When you place an order, it will appear here.</p>
          <Link
            href="/#catalog"
            className="mt-5 inline-block bg-coral hover:bg-coral-dark text-white rounded-lg px-5 py-2.5 text-sm font-medium transition-colors"
          >
            Browse the catalog
          </Link>
        </div>
      ) : (
        orders.map((order) => (
          <Link
            key={order._id.toString()}
            href={`/account/orders/${order._id.toString()}`}
            className="block bg-white rounded-2xl border border-ink-900/10 p-5 hover:border-ink-900/25 transition-colors group"
          >
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <p className="font-medium text-ink-900 group-hover:text-coral-dark transition-colors">
                  {order.orderNumber || 'Order'}
                </p>
                <p className="text-xs text-ink-400 mt-0.5">
                  {order.createdAt ? new Date(order.createdAt).toLocaleString('en-IN') : ''}
                </p>
              </div>
              <p className="text-right">
                <span className="block text-xs text-ink-400">Total (COD)</span>
                <span className="font-medium tabular-nums text-ink-900">₹{order.totalAmount.toLocaleString('en-IN')}</span>
              </p>
            </div>

            <ul className="mt-3 space-y-1">
              {order.items.map((item, index) => (
                <li key={index} className="flex justify-between gap-4 text-sm">
                  <span className="text-ink-600">
                    {item.name} <span className="tabular-nums">× {item.quantity}</span>
                  </span>
                  <span className="tabular-nums text-ink-900 shrink-0">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                </li>
              ))}
            </ul>

            <p className="mt-3 pt-3 border-t border-ink-900/10 flex items-center gap-2 text-sm text-ink-600">
              <span className={`h-2 w-2 rounded-full shrink-0 ${order.status === 'cancelled' ? 'bg-red-600' : order.status === 'delivered' ? 'bg-green-600' : 'bg-amber-500'}`} />
              {STATUS_LABELS[order.status] || order.status}
              <span className="text-ink-400">·</span>
              {order.paymentStatus === 'paid' ? 'Paid on delivery' : 'Payment pending on delivery'}
            </p>
          </Link>
        ))
      )}
    </div>
  );
}
