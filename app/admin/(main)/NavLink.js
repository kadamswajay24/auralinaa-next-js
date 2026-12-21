'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function NavLink({ href, className = '', activeClassName = 'bg-white/10 text-white', children }) {
  const pathname = usePathname();
  const isActive = href === '/admin' ? pathname === '/admin' : pathname?.startsWith(href);

  return (
    <Link href={href} className={`${className} ${isActive ? activeClassName : ''}`}>
      {children}
    </Link>
  );
}
