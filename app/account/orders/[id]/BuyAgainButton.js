'use client';

import { useRouter } from 'next/navigation';
import { ShoppingCart } from 'lucide-react';
import { readCart, writeCart } from '@/lib/cart';

export default function BuyAgainButton({ items }) {
  const router = useRouter();

  function buyAgain() {
    const cart = readCart();
    const next = [...cart];
    for (const item of items) {
      const existing = next.find((entry) => entry.id === item.id);
      if (existing) {
        existing.quantity = Math.min(existing.quantity + item.quantity, item.stockQuantity ?? existing.quantity + item.quantity);
      } else {
        next.push({ ...item });
      }
    }
    writeCart(next);
    router.push('/checkout');
  }

  return (
    <button
      type="button"
      onClick={buyAgain}
      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-coral hover:bg-coral-dark text-white text-sm font-medium transition-colors"
    >
      <ShoppingCart size={16} />
      Buy again
    </button>
  );
}
