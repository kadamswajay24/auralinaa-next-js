'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { updateOrderStatus } from '@/app/lib/actions';

const ALL_STATUSES = ['pending', 'confirmed', 'delivered', 'cancelled'];
const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
// Mirrors ORDER_TRANSITIONS in app/lib/actions.js — the server re-checks
// every transition, this only keeps invalid choices out of the UI.
const ALLOWED_STATUSES = {
  pending: ['pending', 'confirmed', 'cancelled'],
  confirmed: ['confirmed', 'delivered', 'cancelled'],
  delivered: ['delivered'],
  cancelled: ['cancelled'],
};

const selectClassName = 'px-2.5 py-1.5 rounded-lg border border-ink-900/15 bg-white text-sm text-ink-900 focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/25 transition-colors disabled:opacity-50';

export default function OrderStatusForm({ orderId, status, paymentStatus, version }) {
  const [state, formAction, isPending] = useActionState(
    updateOrderStatus.bind(null, orderId),
    null
  );

  const allowedStatuses = ALLOWED_STATUSES[status] || [status];
  const paymentLocked = status !== 'delivered';

  return (
    // Keyed by the current values: when the server re-renders this order
    // after a save, remounting resets the uncontrolled selects to the
    // saved values instead of leaving stale choices that a second Save
    // would submit (e.g. silently flipping paid back to unpaid).
    <form key={`${status}-${paymentStatus}-${version}`} action={formAction} className="space-y-3">
      <input type="hidden" name="expectedVersion" value={version} />
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor={`status-${orderId}`} className="block text-xs font-medium text-ink-600 mb-1">Order status</label>
          <select id={`status-${orderId}`} name="status" defaultValue={status} className={selectClassName}>
            {ALL_STATUSES.filter((s) => allowedStatuses.includes(s)).map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`payment-${orderId}`} className="block text-xs font-medium text-ink-600 mb-1">Payment (COD)</label>
          {paymentLocked ? (
            <>
              <select id={`payment-${orderId}`} disabled defaultValue={paymentStatus} className={selectClassName}>
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
              </select>
              <input type="hidden" name="paymentStatus" value={paymentStatus} />
            </>
          ) : (
            <select id={`payment-${orderId}`} name="paymentStatus" defaultValue={paymentStatus} className={selectClassName}>
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
            </select>
          )}
        </div>
        <div>
          <label htmlFor={`note-${orderId}`} className="block text-xs font-medium text-ink-600 mb-1">Note (optional)</label>
          <input
            id={`note-${orderId}`}
            name="note"
            type="text"
            maxLength={200}
            placeholder="Internal note"
            className="w-44 px-2.5 py-1.5 rounded-lg border border-ink-900/15 bg-white text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/25 transition-colors"
          />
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
      {paymentLocked && status !== 'cancelled' && (
        <p className="text-xs text-ink-400">Payment can be marked paid after delivery.</p>
      )}
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state?.success && <p className="text-sm text-green-700">{state.success}</p>}
    </form>
  );
}
