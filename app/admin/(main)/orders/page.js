import { ShoppingBasket } from 'lucide-react';

export default function AdminOrdersPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-medium text-ink-900">Orders</h1>
          <p className="text-sm text-ink-600 mt-1">Customer order management is not available yet</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-ink-900/10 p-12 text-center">
        <div className="flex justify-center mb-4 text-ink-400">
          <ShoppingBasket size={28} />
        </div>
        <h3 className="text-lg font-medium text-ink-900">No orders yet</h3>
        <p className="text-ink-600 mt-2">This storefront does not take orders yet. When ordering is implemented, orders will appear here.</p>
      </div>
    </div>
  );
}
