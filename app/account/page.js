import Link from 'next/link';
import { redirect } from 'next/navigation';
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

function StatusDot({ status }) {
  const color = status === 'cancelled' ? 'bg-red-600' : status === 'delivered' ? 'bg-green-600' : 'bg-amber-500';
  return <span className={`h-2 w-2 rounded-full shrink-0 ${color}`} />;
}

export default async function AccountOverviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?callbackUrl=/account');

  await dbConnect();
  const orders = await Order.find({ customerEmail: user.email }).sort({ createdAt: -1 }).lean();

  const activeCount = orders.filter((o) => o.status === 'pending' || o.status === 'confirmed').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;
  const orderValue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-ink-900/10">
          <p className="text-sm text-ink-600">Orders</p>
          <p className="mt-1 text-2xl font-medium tabular-nums text-ink-900">{orders.length}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-ink-900/10">
          <p className="text-sm text-ink-600">Active</p>
          <p className="mt-1 text-2xl font-medium tabular-nums text-ink-900">{activeCount}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-ink-900/10">
          <p className="text-sm text-ink-600">Delivered</p>
          <p className="mt-1 text-2xl font-medium tabular-nums text-ink-900">{deliveredCount}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-ink-900/10">
          <p className="text-sm text-ink-600">Order value</p>
          <p className="mt-1 text-2xl font-medium tabular-nums text-ink-900">₹{orderValue.toLocaleString('en-IN')}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-ink-900/10 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium text-ink-900">Recent orders</h2>
          {orders.length > 0 && (
            <Link href="/account/orders" className="text-sm font-medium text-coral-dark hover:text-coral transition-colors">
              View all
            </Link>
          )}
        </div>

        {orders.length === 0 ? (
          <p className="mt-3 text-sm text-ink-600">
            You have not placed any orders yet.{' '}
            <Link href="/#catalog" className="font-medium text-coral-dark hover:text-coral transition-colors">
              Browse the catalog
            </Link>
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-ink-900/10">
            {orders.slice(0, 3).map((order) => (
              <li key={order._id.toString()}>
                <Link href={`/account/orders/${order._id.toString()}`} className="py-3 flex items-center justify-between gap-4 group">
                  <span className="min-w-0">
                    <span className="block font-medium text-ink-900 group-hover:text-coral-dark transition-colors">
                      {order.orderNumber || 'Order'}
                    </span>
                    <span className="block text-xs text-ink-400 mt-0.5">
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN') : ''} · {order.items.length} item{order.items.length === 1 ? '' : 's'}
                    </span>
                  </span>
                  <span className="flex items-center gap-2 text-sm text-ink-600 shrink-0">
                    <StatusDot status={order.status} />
                    {STATUS_LABELS[order.status] || order.status}
                    <span className="font-medium tabular-nums text-ink-900 ml-2">₹{order.totalAmount.toLocaleString('en-IN')}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Link href="/account/addresses" className="bg-white p-5 rounded-2xl border border-ink-900/10 hover:border-ink-900/25 transition-colors">
          <p className="font-medium text-ink-900">Saved addresses</p>
          <p className="text-sm text-ink-600 mt-1">Addresses from your past orders, prefilled at checkout.</p>
        </Link>
        <Link href="/account/settings" className="bg-white p-5 rounded-2xl border border-ink-900/10 hover:border-ink-900/25 transition-colors">
          <p className="font-medium text-ink-900">Account settings</p>
          <p className="text-sm text-ink-600 mt-1">Update your name or change your password.</p>
        </Link>
      </div>
    </div>
  );
}
