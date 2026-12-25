import Image from 'next/image';
import { Fish, Home, LogOut, ShoppingBag, Users } from 'lucide-react';
import { handleSignOut } from '@/app/lib/actions';
import { auth } from '@/auth';
import NavLink from './NavLink';

const linkClassName = 'flex items-center gap-2.5 h-9 px-3 rounded-lg text-sm text-slate-300 hover:bg-white/5 hover:text-white transition-colors';

export default async function AdminLayout({ children }) {
  const session = await auth();

  return (
    <div className="min-h-screen bg-ink-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-navy text-white fixed h-full z-20 hidden md:block">
        <div className="p-4">
            <div className="relative h-12 w-full mb-6 px-2">
                <Image
                  src="/logo.png"
                  alt="Auralinaa"
                  fill
                  className="object-contain object-left"
                />
            </div>

            <nav className="space-y-1">
                <NavLink href="/admin" className={linkClassName}>
                    <Home size={18} className="shrink-0" />
                    <span>Dashboard</span>
                </NavLink>
                <NavLink href="/admin/products" className={linkClassName}>
                    <Fish size={18} className="shrink-0" />
                    <span>Products</span>
                </NavLink>
                <NavLink href="/admin/orders" className={linkClassName}>
                    <ShoppingBag size={18} className="shrink-0" />
                    <span>Orders</span>
                </NavLink>
                <NavLink href="/admin/users" className={linkClassName}>
                    <Users size={18} className="shrink-0" />
                    <span>Users</span>
                </NavLink>
            </nav>
        </div>

        <div className="absolute bottom-0 w-full p-4 border-t border-white/10">
            <div className="flex items-center gap-3 mb-4 px-2">
                <div className="w-9 h-9 rounded-full bg-coral flex items-center justify-center text-white font-medium">
                    {session?.user?.name?.[0] || 'A'}
                </div>
                <div>
                    <p className="text-sm font-medium">{session?.user?.name || 'Admin'}</p>
                    <p className="text-xs text-slate-400">Administrator</p>
                </div>
            </div>
            <form action={handleSignOut}>
                <button className="w-full h-9 flex items-center justify-center gap-2 px-3 bg-white/10 hover:bg-white/15 rounded-lg text-sm transition-colors">
                    <LogOut size={16} />
                    <span>Sign out</span>
                </button>
            </form>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 min-h-screen">
        {/* Mobile navigation (sidebar is desktop-only) */}
        <div className="md:hidden sticky top-0 z-30 bg-navy text-white">
          <div className="px-4 py-3 flex items-center justify-between">
            <span className="font-medium">{session?.user?.name || 'Admin'}</span>
            <form action={handleSignOut}>
              <button className="bg-white/10 hover:bg-white/15 rounded-lg px-3 py-1.5 text-sm flex items-center gap-2 transition-colors">
                <LogOut size={16} />
                <span>Sign out</span>
              </button>
            </form>
          </div>
          <nav className="flex gap-2 overflow-x-auto px-4 pb-3 text-sm">
            <NavLink href="/admin" className="px-3 py-1.5 rounded-lg whitespace-nowrap text-slate-200 transition-colors">Dashboard</NavLink>
            <NavLink href="/admin/products" className="px-3 py-1.5 rounded-lg whitespace-nowrap text-slate-200 transition-colors">Products</NavLink>
            <NavLink href="/admin/orders" className="px-3 py-1.5 rounded-lg whitespace-nowrap text-slate-200 transition-colors">Orders</NavLink>
            <NavLink href="/admin/users" className="px-3 py-1.5 rounded-lg whitespace-nowrap text-slate-200 transition-colors">Users</NavLink>
          </nav>
        </div>

        <div className="mx-auto max-w-[1440px] p-6 md:p-8">
            {children}
        </div>
      </main>
    </div>
  );
}
