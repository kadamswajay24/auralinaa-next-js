import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import mongoose from 'mongoose';
import { getCurrentUser } from '@/lib/session';
import dbConnect from '@/lib/db';
import Order from '@/models/Order';
import Product from '@/models/Product';
import CancelOrderForm from './CancelOrderForm';
import BuyAgainButton from './BuyAgainButton';

export const dynamic = 'force-dynamic';

const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export default async function AccountOrderDetailPage({ params }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?callbackUrl=/account/orders');

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) notFound();

  await dbConnect();
  const order = await Order.findById(id).lean();
  if (!order || order.customerEmail !== user.email) notFound();

  const productIds = order.items.map((item) => item.product).filter((pid) => mongoose.isValidObjectId(pid));
  const currentProducts = productIds.length > 0
    ? await Product.find({ _id: { $in: productIds } }).lean()
    : [];
  const productsById = new Map(currentProducts.map((p) => [p._id.toString(), p]));

  const reorderItems = order.items
    .map((item) => {
      const current = productsById.get(item.product);
      if (!current || !Number.isInteger(current.stockQuantity) || current.stockQuantity <= 0) return null;
      return {
        id: item.product,
        name: current.name,
        price: current.price,
        unit: current.unit || '/kg',
        quantity: Math.min(item.quantity, current.stockQuantity),
        stockQuantity: current.stockQuantity,
      };
    })
    .filter(Boolean);

  const hasUnavailableItems = reorderItems.length < order.items.length;
  const showCancel = order.status === 'pending' || order.status === 'confirmed';

  return (
    <div className="space-y-6">
      <Link href="/account/orders" className="text-sm font-medium text-coral-dark hover:text-coral transition-colors">
        ← All orders
      </Link>

      <div className="bg-white rounded-2xl border border-ink-900/10 p-6 space-y-5">
        <div className="flex flex-wrap justify-between gap-3">
          <div>
            <h2 className="text-xl font-medium text-ink-900">{order.orderNumber || 'Order'}</h2>
            <p className="text-sm text-ink-600 mt-1">
              Placed {order.createdAt ? new Date(order.createdAt).toLocaleString('en-IN') : ''}
            </p>
            <p className="font-mono text-xs text-ink-400 break-all mt-1">{order._id.toString()}</p>
          </div>
          <p className="text-right">
            <span className="block text-xs text-ink-400">Total (COD)</span>
            <span className="text-xl font-medium tabular-nums text-ink-900">₹{order.totalAmount.toLocaleString('en-IN')}</span>
          </p>
        </div>

        <p className="flex items-center gap-2 text-sm text-ink-600">
          <span className={`h-2 w-2 rounded-full shrink-0 ${order.status === 'cancelled' ? 'bg-red-600' : order.status === 'delivered' ? 'bg-green-600' : 'bg-amber-500'}`} />
          <span className="font-medium text-ink-900">{STATUS_LABELS[order.status] || order.status}</span>
          <span className="text-ink-400">·</span>
          <span>{order.paymentStatus === 'paid' ? 'Paid on delivery' : 'Payment pending on delivery'}</span>
        </p>

        <div>
          <h3 className="text-sm font-medium text-ink-900 mb-2">Items</h3>
          <ul className="divide-y divide-ink-900/10">
            {order.items.map((item, index) => (
              <li key={index} className="py-2.5 flex justify-between gap-4 text-sm">
                <span className="text-ink-600">
                  {item.name} <span className="tabular-nums">× {item.quantity}</span>
                  <span className="text-ink-400"> · ₹{item.price.toLocaleString('en-IN')}{item.unit}</span>
                </span>
                <span className="font-medium tabular-nums text-ink-900 shrink-0">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-medium text-ink-900 mb-1">Delivery address</h3>
          {order.addressLine1 ? (
            <p className="text-sm text-ink-600 leading-relaxed">
              {order.addressLine1}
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
          <p className="text-sm text-ink-600 mt-1">{order.customerName} · {order.customerPhone}</p>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          {reorderItems.length > 0 && <BuyAgainButton items={reorderItems} />}
          {showCancel && <CancelOrderForm orderId={order._id.toString()} version={order.__v ?? 0} />}
        </div>
        {reorderItems.length > 0 && hasUnavailableItems && (
          <p className="text-xs text-ink-400">Some items from this order are currently unavailable and were left out of “Buy again”. Prices may have changed since you ordered.</p>
        )}

        {order.history?.length > 0 && (
          <div className="pt-4 border-t border-ink-900/10">
            <h3 className="text-sm font-medium text-ink-900">History</h3>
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
    </div>
  );
}
