'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { updateOrderStatus } from '@/app/lib/actions';

const selectClassName = 'px-2.5 py-1.5 rounded-lg border border-ink-900/15 bg-white text-sm text-ink-900 focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/25 transition-colors';

export default function OrderStatusForm({ orderId, status, paymentStatus }) {
  const [state, formAction, isPending] = useActionState(
    updateOrderStatus.bind(null, orderId),
    null
  );

  return (
    <form action={formAction} className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor={`status-${orderId}`} className="block text-xs font-medium text-ink-600 mb-1">Order status</label>
          <select id={`status-${orderId}`} name="status" defaultValue={status} className={selectClassName}>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div>
          <label htmlFor={`payment-${orderId}`} className="block text-xs font-medium text-ink-600 mb-1">Payment (COD)</label>
          <select id={`payment-${orderId}`} name="paymentStatus" defaultValue={paymentStatus} className={selectClassName}>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="px-3 py-1.5 bg-coral hover:bg-coral-dark text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isPending && <Loader2 size={14} className="animate-spin" />}
          {isPending ? 'Saving' : 'Save'}
        </button>
      </div>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state?.success && <p className="text-sm text-green-700">{state.success}</p>}
    </form>
  );
}
