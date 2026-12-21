'use client';

import { useState, useTransition } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { deleteProduct } from '@/app/lib/actions';

export default function DeleteProductButton({ id, productName }) {
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const confirmDelete = () => {
    setErrorMsg('');
    startTransition(async () => {
      try {
        await deleteProduct(id);
        setIsOpen(false);
      } catch (err) {
        setErrorMsg('Failed to delete product. Please try again.');
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        disabled={isPending}
        className="text-red-600 hover:text-red-700 disabled:opacity-50 transition-colors p-1"
        title="Delete product"
      >
        <Trash2 size={18} />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4 text-left">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-5 border border-ink-900/10 relative">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 size={18} />
              </div>
              <div>
                <h3 className="text-lg font-medium text-ink-900">Delete product</h3>
                {productName && <p className="text-xs text-ink-400">{productName}</p>}
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            <p className="text-sm text-ink-600 leading-relaxed">
              Are you sure you want to delete this product? This action cannot be undone.
            </p>

            <div className="flex justify-end gap-3 pt-3 border-t border-ink-900/10">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isPending}
                className="px-4 py-2 border border-ink-900/15 text-ink-600 text-sm font-medium rounded-lg hover:bg-ink-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isPending}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {isPending && <Loader2 size={16} className="animate-spin" />}
                <span>{isPending ? 'Deleting' : 'Delete product'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
