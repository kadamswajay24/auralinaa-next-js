import { redirect } from 'next/navigation';
import { ShoppingBasket } from 'lucide-react';
import { requireAdminUser } from '@/lib/session';
import dbConnect from '@/lib/db';
import Order from '@/models/Order';
import OrderStatusForm from './OrderStatusForm';

export const dynamic = 'force-dynamic';

const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export default async function AdminOrdersPage() {
  if (!(await requireAdminUser())) redirect('/login');

  await dbConnect();
  const orders = await Order.find({}).sort({ createdAt: -1 }).lean();
  const serialized = orders.map((order) => ({
    ...order,
    _id: order._id.toString(),
    createdAt: order.createdAt?.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-medium text-ink-900">Orders</h1>
        <p className="text-sm text-ink-600 mt-1">Cash on delivery orders, newest first</p>
      </div>

      {serialized.length === 0 ? (
        <div className="bg-white rounded-2xl border border-ink-900/10 p-12 text-center">
          <div className="flex justify-center mb-4 text-ink-400">
            <ShoppingBasket size={28} />
          </div>
          <h3 className="text-lg font-medium text-ink-900">No orders yet</h3>
          <p className="text-ink-600 mt-2">Orders placed at checkout will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {serialized.map((order) => (
            <div key={order._id} className="bg-white rounded-2xl border border-ink-900/10 p-6 space-y-4">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  {order.orderNumber && <p className="font-medium text-ink-900">{order.orderNumber}</p>}
                  <p className="font-mono text-xs text-ink-400 break-all">{order._id}</p>
                  <p className="mt-1 text-sm text-ink-600">
                    {order.createdAt ? new Date(order.createdAt).toLocaleString('en-IN') : ''}
                  </p>
                </div>
                <p className="text-right">
                  <span className="block text-xs text-ink-400">Total (COD)</span>
                  <span className="text-xl font-medium tabular-nums text-ink-900">₹{order.totalAmount.toLocaleString('en-IN')}</span>
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-ink-900">{order.customerName}</p>
                  <p className="text-ink-600 tabular-nums">{order.customerPhone}</p>
                  <p className="text-ink-600">{order.customerEmail}</p>
                  {order.addressLine1 ? (
                    <p className="text-ink-600 mt-1 leading-relaxed">
                      {order.addressLine1}
                      <br />
                      {order.addressLine2}
                      {order.landmark && <><br />Landmark: {order.landmark}</>}
                      <br />
                      {order.city}{order.state ? `, ${order.state}` : ''} — <span className="tabular-nums">{order.pincode}</span>
                    </p>
                  ) : (
                    <p className="text-ink-600 mt-1 leading-relaxed">
                      {order.deliveryAddress}, {order.city} — <span className="tabular-nums">{order.pincode}</span>
                    </p>
                  )}
                </div>
                <ul className="space-y-1.5">
                  {order.items.map((item, index) => (
                    <li key={index} className="flex justify-between gap-4">
                      <span className="text-ink-600">
                        {item.name} <span className="tabular-nums">× {item.quantity}</span>
                        <span className="text-ink-400"> · ₹{item.price.toLocaleString('en-IN')}{item.unit}</span>
                      </span>
                      <span className="font-medium tabular-nums text-ink-900 shrink-0">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-ink-900/10 flex flex-wrap justify-between gap-4 items-start">
                <p className="flex items-center gap-2 text-sm text-ink-600">
                  <span className={`h-2 w-2 rounded-full shrink-0 ${order.status === 'cancelled' ? 'bg-red-600' : order.status === 'delivered' ? 'bg-green-600' : 'bg-amber-500'}`} />
                  <span>{STATUS_LABELS[order.status] || order.status}</span>
                  <span className="text-ink-400">·</span>
                  <span>{order.paymentStatus === 'paid' ? 'Paid on delivery' : 'Payment pending on delivery'}</span>
                </p>
                <OrderStatusForm orderId={order._id} status={order.status} paymentStatus={order.paymentStatus} version={order.__v ?? 0} />
              </div>

              {order.history?.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-ink-900">History</h4>
                  <ul className="mt-2 space-y-1.5 border-l border-ink-900/10 pl-3">
                    {order.history.map((entry, index) => (
                      <li key={index} className="text-xs text-ink-600">
                        <span className="font-medium text-ink-900">
                          {entry.field === 'status'
                            ? `${entry.from || '—'} → ${entry.to}`
                            : `Payment ${entry.from || '—'} → ${entry.to}`}
                        </span>
                        {' · '}{new Date(entry.at).toLocaleString('en-IN')}
                        {' · '}{entry.by}
                        {entry.note && <> — {entry.note}</>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
