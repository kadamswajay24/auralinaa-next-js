'use client';

import Link from 'next/link';
import { Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react';

export default function CartDrawer({ open, onClose, items, onSetQuantity, onRemove }) {
  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 bg-ink-950/50" onClick={onClose}>
      <aside
        className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
        aria-label="Shopping cart"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-ink-900/10">
          <h2 className="text-lg font-medium text-ink-900">Your cart</h2>
          <button onClick={onClose} aria-label="Close cart" className="p-1 text-ink-400 hover:text-ink-900 transition-colors">
            <X size={20} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <ShoppingCart size={32} className="text-ink-400" />
            <p className="text-ink-600">Your cart is empty</p>
            <button
              onClick={onClose}
              className="mt-2 px-4 py-2 rounded-lg border border-ink-900/15 text-sm font-medium text-ink-600 hover:bg-ink-50 transition-colors"
            >
              Continue browsing
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto divide-y divide-ink-900/10">
              {items.map((item) => (
                <div key={item.id} className="px-5 py-4 flex gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-ink-900 truncate">{item.name}</p>
                    <p className="text-sm text-ink-600 tabular-nums mt-0.5">
                      ₹{item.price.toLocaleString('en-IN')}{item.unit} × {item.quantity}
                    </p>
                    <div className="flex items-center gap-2 mt-3">
                      <button
                        onClick={() => onSetQuantity(item.id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        aria-label="Decrease quantity"
                        className="h-8 w-8 flex items-center justify-center rounded-lg border border-ink-900/15 text-ink-600 hover:bg-ink-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Minus size={16} />
                      </button>
                      <span className="w-8 text-center tabular-nums text-sm font-medium text-ink-900">{item.quantity}</span>
                      <button
                        onClick={() => onSetQuantity(item.id, item.quantity + 1)}
                        disabled={item.stockQuantity != null && item.quantity >= item.stockQuantity}
                        aria-label="Increase quantity"
                        className="h-8 w-8 flex items-center justify-center rounded-lg border border-ink-900/15 text-ink-600 hover:bg-ink-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-between shrink-0">
                    <span className="font-medium tabular-nums text-ink-900">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                    <button
                      onClick={() => onRemove(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1 text-ink-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-ink-900/10 p-5 space-y-4">
              <div className="flex justify-between items-baseline">
                <span className="text-sm text-ink-600">Subtotal</span>
                <span className="text-lg font-medium tabular-nums text-ink-900">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <p className="text-xs text-ink-400">Pay in cash when your order is delivered.</p>
              <Link
                href="/checkout"
                onClick={onClose}
                className="block w-full text-center bg-coral hover:bg-coral-dark text-white rounded-lg py-3 text-base font-medium transition-colors"
              >
                Checkout
              </Link>
              <button
                onClick={onClose}
                className="w-full py-2 rounded-lg border border-ink-900/15 text-sm font-medium text-ink-600 hover:bg-ink-50 transition-colors"
              >
                Continue browsing
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
