import { redirect } from 'next/navigation';
import { requireAdminUser } from '@/lib/session';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import Product from '@/models/Product';
import Order from '@/models/Order';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  if (!(await requireAdminUser())) redirect('/login');

  await dbConnect();
  const userCount = await User.countDocuments();
  const productCount = await Product.countDocuments();
  const orderCount = await Order.countDocuments();
  const revenueResult = await Order.aggregate([
    { $match: { status: 'delivered', paymentStatus: 'paid' } },
    { $group: { _id: null, total: { $sum: '$totalAmount' } } },
  ]);
  const revenue = revenueResult[0]?.total || 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-medium text-ink-900">Dashboard</h1>
        <p className="text-sm text-ink-600 mt-1">Your admin control center</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-ink-900/10">
          <p className="text-sm text-ink-600">Total users</p>
          <h3 className="mt-1 text-3xl font-medium tabular-nums text-ink-900">{userCount}</h3>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-ink-900/10">
          <p className="text-sm text-ink-600">Products</p>
          <h3 className="mt-1 text-3xl font-medium tabular-nums text-ink-900">{productCount}</h3>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-ink-900/10">
          <p className="text-sm text-ink-600">Orders</p>
          <h3 className="mt-1 text-3xl font-medium tabular-nums text-ink-900">{orderCount}</h3>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-ink-900/10">
          <p className="text-sm text-ink-600">Revenue collected</p>
          <h3 className="mt-1 text-3xl font-medium tabular-nums text-ink-900">₹{revenue.toLocaleString('en-IN')}</h3>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-ink-900/10 p-6">
        <h2 className="text-lg font-medium text-ink-900 mb-4">Recent activity</h2>
        <div className="py-8 text-ink-400">
          <p className="text-sm">No recent activity to show</p>
        </div>
      </div>
    </div>
  );
}
