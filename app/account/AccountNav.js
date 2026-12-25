'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/account', label: 'Overview', exact: true },
  { href: '/account/orders', label: 'Orders', exact: false },
  { href: '/account/addresses', label: 'Addresses', exact: false },
  { href: '/account/settings', label: 'Settings', exact: false },
];

export default function AccountNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-2 overflow-x-auto mt-6" aria-label="Account">
      {TABS.map((tab) => {
        const active = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              active
                ? 'bg-navy text-white'
                : 'bg-white border border-ink-900/10 text-ink-600 hover:text-ink-900 hover:border-ink-900/25'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
