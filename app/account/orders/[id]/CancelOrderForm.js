'use client';

import { useActionState, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { cancelMyOrder } from '@/app/lib/actions';

export default function CancelOrderForm({ orderId, version }) {
  const [confirming, setConfirming] = useState(false);
  const [state, formAction, isPending] = useActionState(cancelMyOrder.bind(null, orderId), null);

  if (state?.success) {
    return <p className="text-sm text-green-700">{state.success}</p>;
  }

  if (!confirming) {
    return (
      <div>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="px-4 py-2 rounded-lg border border-red-200 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          Cancel order
        </button>
        {state?.error && <p className="mt-2 text-sm text-red-600">{state.error}</p>}
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="expectedVersion" value={version} />
      <p className="text-sm text-ink-600">Cancel this order? Its items will go back in stock. This cannot be undone.</p>
      <div>
        <label htmlFor="cancel-note" className="block text-sm font-medium text-ink-600 mb-1.5">
          Reason (optional)
        </label>
        <input
          id="cancel-note"
          name="note"
          type="text"
          maxLength={200}
          placeholder="Let us know why, if you like"
          className="w-full px-3 py-2 rounded-lg border border-ink-900/15 bg-white text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/25 transition-colors"
        />
      </div>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isPending && <Loader2 size={16} className="animate-spin" />}
          {isPending ? 'Cancelling' : 'Confirm cancellation'}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={isPending}
          className="px-4 py-2 rounded-lg border border-ink-900/15 text-sm font-medium text-ink-600 hover:bg-ink-50 transition-colors disabled:opacity-50"
        >
          Keep order
        </button>
      </div>
    </form>
  );
}
