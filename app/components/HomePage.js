"use client";
import { useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Fish, MapPin, Menu, ShoppingCart, X } from 'lucide-react';
import { handleSignOut } from '@/app/lib/actions';
import { getServerCart, readCart, subscribeCart, writeCart } from '@/lib/cart';
import CartDrawer from './CartDrawer';

export default function HomePage({ user, products }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const cart = useSyncExternalStore(subscribeCart, readCart, getServerCart);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  function addToCart(product) {
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      const max = product.stockQuantity || existing.quantity;
      writeCart(cart.map((item) =>
        item.id === product.id ? { ...item, quantity: Math.min(item.quantity + 1, max || item.quantity + 1) } : item
      ));
    } else {
      writeCart([...cart, {
        id: product.id,
        name: product.name,
        price: product.price,
        unit: product.unit || '/kg',
        quantity: 1,
        stockQuantity: product.stockQuantity,
      }]);
    }
    setCartOpen(true);
  }

  function setCartQuantity(id, quantity) {
    writeCart(cart.map((item) =>
      item.id === id
        ? { ...item, quantity: Math.max(1, Math.min(quantity, item.stockQuantity ?? quantity)) }
        : item
    ));
  }

  function removeCartItem(id) {
    writeCart(cart.filter((item) => item.id !== id));
  }

  const cartButton = (
    <button
      onClick={() => setCartOpen(true)}
      className="relative p-2 text-slate-200 hover:text-white transition-colors"
      aria-label="Open cart"
    >
      <ShoppingCart size={20} />
      {cartCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 h-5 min-w-5 px-1 rounded-full bg-coral text-white text-[11px] font-medium tabular-nums flex items-center justify-center">
          {cartCount}
        </span>
      )}
    </button>
  );

  return (
    <main className="min-h-screen bg-ink-50">
      {/* Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-navy border-b border-white/10 text-white">
        <div className="container mx-auto px-6 py-3 flex justify-between items-center">
          <Link href="/" className="relative h-14 w-56 hover:opacity-80 transition-opacity">
            <Image
              src="/logo.png"
              alt="Auralinaa Foods Logo"
              fill
              sizes="(max-width: 768px) 150px, 200px"
              className="object-contain object-left"
              priority
            />
          </Link>

          <div className="hidden md:flex space-x-8 items-center text-sm">
            <Link href="#home" className="text-slate-200 hover:text-white transition-colors">Home</Link>
            <Link href="#about" className="text-slate-200 hover:text-white transition-colors">Story</Link>
            <Link href="#products" className="text-slate-200 hover:text-white transition-colors">Products</Link>
            <Link href="#contact" className="text-slate-200 hover:text-white transition-colors">Contact</Link>

            {cartButton}

            {user ? (
                <div className="flex items-center gap-4 ml-4">
                    <Link href="/account" className="text-sm whitespace-nowrap text-slate-200 hover:text-white transition-colors">Account</Link>
                    {user.role === 'admin' && (
                        <Link href="/admin" className="text-sm whitespace-nowrap text-white bg-white/10 hover:bg-white/15 transition-colors px-3 py-1.5 rounded-lg">
                            Admin
                        </Link>
                    )}
                    <span className="text-sm whitespace-nowrap text-slate-300">Hi, {user.name}</span>
                    <form action={handleSignOut}>
                        <button className="whitespace-nowrap bg-coral hover:bg-coral-dark text-white px-4 py-2 rounded-lg transition-colors text-sm font-medium">
                            Log out
                        </button>
                    </form>
                </div>
            ) : (
                <Link href="/login" className="whitespace-nowrap bg-coral hover:bg-coral-dark text-white px-5 py-2 rounded-lg transition-colors text-sm font-medium ml-4">
                    Log in
                </Link>
            )}
          </div>

          <div className="md:hidden flex items-center gap-1">
            {cartButton}
            <button
              className="p-2 text-white"
              aria-label="Toggle menu"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden bg-navy border-t border-white/10">
            <div className="flex flex-col p-6 space-y-4 text-sm">
              <Link href="#home" className="text-slate-200 hover:text-white transition-colors" onClick={() => setIsMenuOpen(false)}>Home</Link>
              <Link href="#about" className="text-slate-200 hover:text-white transition-colors" onClick={() => setIsMenuOpen(false)}>Story</Link>
              <Link href="#products" className="text-slate-200 hover:text-white transition-colors" onClick={() => setIsMenuOpen(false)}>Products</Link>
              <Link href="#contact" className="text-slate-200 hover:text-white transition-colors" onClick={() => setIsMenuOpen(false)}>Contact</Link>
              {user ? (
                  <>
                      <div className="flex justify-between items-center">
                          <span className="text-slate-300">Hi, {user.name}</span>
                          {user.role === 'admin' && (
                              <Link href="/admin" className="text-sm text-white bg-white/10 px-3 py-1.5 rounded-lg">
                                  Admin panel
                              </Link>
                          )}
                      </div>
                      <Link href="/account" className="text-slate-200 hover:text-white transition-colors" onClick={() => setIsMenuOpen(false)}>Account</Link>
                      <form action={handleSignOut}>
                           <button className="text-left w-full text-slate-200 hover:text-white transition-colors">Log out</button>
                      </form>
                  </>
              ) : (
                  <Link href="/login" className="text-slate-200 hover:text-white transition-colors" onClick={() => setIsMenuOpen(false)}>Log in</Link>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section id="home" className="relative min-h-[560px] lg:min-h-[640px] flex items-center text-white">
        <div className="absolute inset-0 z-0">
          <Image
            src="https://images.unsplash.com/photo-1524704654690-b56c05c78a00?q=80&w=2069&auto=format&fit=crop"
            alt="Fishermen on Boat"
            fill
            sizes="100vw"
            unoptimized
            className="object-cover brightness-[0.55]"
            priority
          />
        </div>

        <div className="relative z-10 container mx-auto px-6 md:px-12 w-full">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-medium leading-[1.05]">
              Seafood from Taloja&rsquo;s fishing boats
            </h1>
            <p className="mt-5 text-lg md:text-xl text-slate-200 max-w-xl mx-auto leading-relaxed">
              Catch bought directly from coastal fishermen, priced by the kilo and delivered fresh.
            </p>
            <Link
              href="#catalog"
              className="mt-8 inline-block bg-white text-ink-900 text-base font-medium px-6 py-3 rounded-lg hover:bg-slate-200 transition-colors"
            >
              Browse the catalog
            </Link>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20 md:py-24 px-6 md:px-12 bg-white">
        <div className="container mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div className="relative h-[400px] md:h-[480px] rounded-2xl overflow-hidden">
            <Image
              src="https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=2070&auto=format&fit=crop"
              alt="Sustainable Fishing"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              unoptimized
              className="object-cover"
            />
          </div>

          <div>
            <h2 className="text-3xl md:text-4xl font-medium text-ink-900 mb-5">Our story</h2>
            <p className="text-base md:text-lg text-ink-600 leading-relaxed">
              Auralinaa works at the intersection of fisheries, sustainability, and livelihoods—connecting coastal communities to global markets.
            </p>
            <p className="mt-4 text-base md:text-lg text-ink-600 leading-relaxed">
              We believe in empowering local fishermen while ensuring the highest standards of quality and environmental responsibility. Through direct partnerships and fair trade practices, we ensure that every catch supports a brighter future for our oceans and the people who depend on them.
            </p>
          </div>
        </div>
      </section>

      {/* Offerings Section */}
      <section id="products" className="py-20 md:py-24 px-6 md:px-12 bg-ink-50">
        <div className="container mx-auto">
          <h2 className="text-center text-3xl md:text-4xl font-medium text-ink-900 mb-12">What we offer</h2>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-ink-900/10 transition-colors hover:border-ink-900/25">
              <h3 className="text-lg font-medium text-ink-900 mb-2">Fresh seafood</h3>
              <p className="text-ink-600 leading-relaxed">
                Seafood from trusted local fishermen, delivered fresh every day.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-ink-900/10 transition-colors hover:border-ink-900/25">
              <h3 className="text-lg font-medium text-ink-900 mb-2">Processed products</h3>
              <p className="text-ink-600 leading-relaxed">
                Responsibly processed seafood products ready for the global market.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-ink-900/10 transition-colors hover:border-ink-900/25">
              <h3 className="text-lg font-medium text-ink-900 mb-2">Supply chain support</h3>
              <p className="text-ink-600 leading-relaxed">
                Support from sourcing to delivery, with quality checks at each step.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section id="catalog" className="py-20 md:py-24 px-6 md:px-12 bg-white">
        <div className="container mx-auto">
          <h2 className="text-center text-3xl md:text-4xl font-medium text-ink-900 mb-4">Our selection</h2>
          <p className="text-center text-ink-600 mb-12 max-w-2xl mx-auto">Sustainably sourced seafood, delivered fresh to your doorstep.</p>

          {products.length === 0 && (
            <p className="text-center text-ink-600 mb-12">Our catalog is being updated — please check back soon.</p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <div key={product.id} className="bg-white rounded-2xl overflow-hidden border border-ink-900/10 transition-colors hover:border-ink-900/25">
                {product.image ? (
                     <div className="relative w-full h-48">
                         <Image
                             src={product.image}
                             alt={product.name}
                             fill
                             unoptimized
                             className="object-cover"
                         />
                     </div>
                ) : (
                    <div className="w-full h-48 bg-ink-50 flex items-center justify-center">
                        <Fish size={28} className="text-ink-400" />
                    </div>
                )}

                <div className="p-5">
                  <p className="flex items-center gap-2 text-sm text-ink-600">
                    {product.stockQuantity > 0 ? (
                      <>
                        <span className="h-2 w-2 rounded-full bg-green-600 shrink-0" />
                        <span>In stock · <span className="tabular-nums">{product.stockQuantity}</span></span>
                      </>
                    ) : (
                      <>
                        <span className="h-2 w-2 rounded-full bg-red-600 shrink-0" />
                        <span>Out of stock</span>
                      </>
                    )}
                  </p>

                  <h3 className="mt-2 text-lg font-medium text-ink-900">{product.name}</h3>

                  <p className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-xl font-medium tabular-nums text-ink-900">₹{product.price.toLocaleString('en-IN')}</span>
                    <span className="text-sm text-ink-400">{product.unit}</span>
                  </p>

                  <p className="mt-2 text-sm text-ink-600 mb-4 leading-relaxed line-clamp-2">{product.description}</p>

                  <div className="pt-4 border-t border-ink-900/10 flex justify-between items-center">
                    <span className="font-mono text-xs text-ink-400">
                      {product.certification}
                    </span>
                    {product.stockQuantity > 0 ? (
                      <button
                        onClick={() => addToCart(product)}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-coral-dark hover:text-coral transition-colors"
                      >
                        Add to cart <ShoppingCart size={16} />
                      </button>
                    ) : (
                      <button disabled className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-400 cursor-not-allowed">
                        Out of stock
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sustainability Section */}
      <section id="sustainability" className="py-20 md:py-24 px-6 md:px-12 bg-navy text-white">
        <div className="container mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-medium">Sustainability first</h2>
          <p className="mt-4 text-lg text-slate-300 max-w-3xl mx-auto leading-relaxed">
            We are committed to sustainable fishing practices that protect marine ecosystems while supporting coastal communities. Every product in our catalog is sourced with strict environmental and ethical standards.
          </p>
        </div>
      </section>

      {/* Impact Section */}
      <section className="py-16 px-6 md:px-12 bg-dark-blue text-white">
        <div className="container mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="border-t border-white/15 pt-4">
              <h3 className="text-base font-medium">Fishermen empowerment</h3>
            </div>
            <div className="border-t border-white/15 pt-4">
              <h3 className="text-base font-medium">Traceability and quality</h3>
            </div>
            <div className="border-t border-white/15 pt-4">
              <h3 className="text-base font-medium">Ethical sourcing</h3>
            </div>
            <div className="border-t border-white/15 pt-4">
              <h3 className="text-base font-medium">Ocean health</h3>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20 md:py-24 px-6 md:px-12 bg-ink-50">
        <div className="container mx-auto max-w-4xl">
          <h2 className="text-center text-3xl md:text-4xl font-medium text-ink-900 mb-10">Contact us</h2>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-ink-900/10">
              <h3 className="text-lg font-medium text-ink-900 mb-1">Email us</h3>
              <a href="mailto:info@auralinaa.com" className="text-ink-600 hover:text-coral-dark transition-colors">info@auralinaa.com</a>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-ink-900/10">
              <h3 className="text-lg font-medium text-ink-900 mb-1">Call us</h3>
              <a href="tel:+911234567890" className="text-ink-600 hover:text-coral-dark transition-colors">+91 123 456 7890</a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-navy text-white pt-16 pb-8 px-6">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div className="col-span-1 md:col-span-2">
              <div className="relative h-14 w-48 mb-4">
                <Image
                  src="/logo.png"
                  alt="Auralinaa Foods Logo"
                  fill
                  sizes="(max-width: 768px) 150px, 200px"
                  className="object-contain object-left"
                />
              </div>
              <p className="text-slate-300 max-w-sm leading-relaxed">
                Auralinaa Foods connects coastal fishing communities with customers, and works to protect the marine ecosystems behind every catch.
              </p>
            </div>

            <div>
              <h3 className="text-base font-medium mb-4 text-white">Quick links</h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li><Link href="#home" className="hover:text-white transition-colors">Home</Link></li>
                <li><Link href="#about" className="hover:text-white transition-colors">About us</Link></li>
                <li><Link href="#products" className="hover:text-white transition-colors">Our products</Link></li>
                <li><Link href="#sustainability" className="hover:text-white transition-colors">Sustainability</Link></li>
                <li><Link href="#contact" className="hover:text-white transition-colors">Contact</Link></li>
                <li><Link href="/admin/login" className="text-slate-400 hover:text-white transition-colors text-sm">Admin login</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-base font-medium mb-4 text-white">Find us</h3>
              <p className="text-slate-300 text-sm flex items-center gap-2">
                <MapPin size={16} className="shrink-0" /> Taloja, India
              </p>
            </div>
          </div>

          <div className="border-t border-white/10 pt-8 text-center text-slate-400 text-sm">
            <p>&copy; {new Date().getFullYear()} Auralinaa Foods. All rights reserved.</p>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onSetQuantity={setCartQuantity}
        onRemove={removeCartItem}
      />
    </main>
  );
}
