'use client';

import { useActionState, useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { CircleAlert, Loader2, PackageCheck } from 'lucide-react';
import { createOrder } from '@/app/lib/actions';
import { clearCart, getServerCart, readCart, subscribeCart } from '@/lib/cart';

const inputClassName = 'w-full px-4 py-3 rounded-lg border border-ink-900/15 bg-white text-ink-900 placeholder:text-ink-400 outline-none transition-colors focus:border-coral focus:ring-2 focus:ring-coral/25';
const labelClassName = 'block text-sm font-medium text-ink-600 mb-1.5';

export default function CheckoutForm({ userName, userEmail }) {
  const cart = useSyncExternalStore(subscribeCart, readCart, getServerCart);
  const [state, formAction, isPending] = useActionState(createOrder, null);

  useEffect(() => {
    if (state?.orderId) {
      clearCart();
    }
  }, [state]);

  if (state?.orderId) {
    return (
      <div className="mt-6 bg-white rounded-2xl border border-ink-900/10 p-8 text-center">
        <PackageCheck size={36} className="mx-auto text-green-600" />
        <h2 className="mt-4 text-xl font-medium text-ink-900">Order placed</h2>
        <p className="mt-2 text-ink-600">
          Thank you. Please keep <span className="font-medium tabular-nums text-ink-900">₹{state.totalAmount.toLocaleString('en-IN')}</span> ready to pay in cash when your order is delivered.
        </p>
        <p className="mt-3 font-mono text-xs text-ink-400 break-all">Order {state.orderId}</p>
        <Link
          href="/#catalog"
          className="mt-6 inline-block bg-coral hover:bg-coral-dark text-white rounded-lg px-5 py-2.5 text-sm font-medium transition-colors"
        >
          Continue browsing
        </Link>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mt-6 bg-white rounded-2xl border border-ink-900/10 p-8 text-center">
        <p className="text-ink-600">Your cart is empty.</p>
        <Link
          href="/#catalog"
          className="mt-4 inline-block bg-coral hover:bg-coral-dark text-white rounded-lg px-5 py-2.5 text-sm font-medium transition-colors"
        >
          Browse the catalog
        </Link>
      </div>
    );
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <form action={formAction} className="mt-6 space-y-6">
      <input type="hidden" name="items" value={JSON.stringify(cart.map((item) => ({ id: item.id, quantity: item.quantity })))} />

      <div className="bg-white rounded-2xl border border-ink-900/10 p-6 space-y-4">
        <h2 className="text-lg font-medium text-ink-900">Delivery details</h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="name" className={labelClassName}>Full name</label>
            <input id="name" name="name" type="text" autoComplete="name" required defaultValue={userName} className={inputClassName} placeholder="Your name" />
          </div>
          <div>
            <label htmlFor="phone" className={labelClassName}>Phone number</label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" required minLength={7} maxLength={20} title="Enter a 10-digit mobile number, with country code if you have one" className={inputClassName} placeholder="+91 98765 43210" />
          </div>
        </div>

        <div>
          <label htmlFor="email" className={labelClassName}>Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={userEmail} className={inputClassName} placeholder="you@example.com" />
        </div>

        <div>
          <label htmlFor="address" className={labelClassName}>Delivery address</label>
          <textarea id="address" name="address" rows={3} required minLength={10} className={inputClassName} placeholder="House / flat number, street, landmark" />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="city" className={labelClassName}>City</label>
            <input id="city" name="city" type="text" autoComplete="address-level2" required className={inputClassName} placeholder="City" />
          </div>
          <div>
            <label htmlFor="pincode" className={labelClassName}>Pincode</label>
            <input id="pincode" name="pincode" type="text" inputMode="numeric" autoComplete="postal-code" required maxLength={6} className={inputClassName} placeholder="400001" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-ink-900/10 p-6">
        <h2 className="text-lg font-medium text-ink-900 mb-4">Your order</h2>
        <ul className="divide-y divide-ink-900/10">
          {cart.map((item) => (
            <li key={item.id} className="py-3 flex justify-between gap-4">
              <span className="text-sm text-ink-600">
                <span className="font-medium text-ink-900">{item.name}</span>{' '}
                <span className="tabular-nums">× {item.quantity}</span>
              </span>
              <span className="text-sm font-medium tabular-nums text-ink-900 shrink-0">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
            </li>
          ))}
        </ul>
        <div className="pt-4 mt-2 border-t border-ink-900/10 flex justify-between items-baseline">
          <span className="text-sm text-ink-600">Total to pay on delivery</span>
          <span className="text-xl font-medium tabular-nums text-ink-900">₹{total.toLocaleString('en-IN')}</span>
        </div>
        <p className="mt-2 text-xs text-ink-400">Payment method: cash on delivery. Our team will call to confirm your order.</p>
      </div>

      {state?.error && (
        <div className="flex items-center gap-2 text-red-600" role="alert">
          <CircleAlert size={16} className="shrink-0" />
          <p className="text-sm">{state.error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full sm:w-auto bg-coral hover:bg-coral-dark text-white rounded-lg px-6 py-3 text-base font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isPending && <Loader2 size={18} className="animate-spin" />}
        {isPending ? 'Placing order' : 'Place order — pay on delivery'}
      </button>
    </form>
  );
}
