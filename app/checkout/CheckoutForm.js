'use client';

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { CircleAlert, Loader2, LocateFixed, MapPin, PackageCheck } from 'lucide-react';
import { createOrder } from '@/app/lib/actions';
import { clearCart, getServerCart, readCart, subscribeCart } from '@/lib/cart';

const inputClassName = 'w-full px-4 py-3 rounded-lg border border-ink-900/15 bg-white text-ink-900 placeholder:text-ink-400 outline-none transition-colors focus:border-coral focus:ring-2 focus:ring-coral/25';
const labelClassName = 'block text-sm font-medium text-ink-600 mb-1.5';

function applyNominatimResult(result, setters) {
  const address = result.address || {};
  const displayParts = (result.display_name || '').split(',').map((part) => part.trim()).filter(Boolean);

  // Line 1 is the house/flat only — never the locality name, which would
  // otherwise be duplicated into every address field for village results.
  setters.setAddressLine1(
    [address.house_number, address.building].filter(Boolean).join(' ').trim()
  );

  const streetFromParts = [
    address.road,
    address.suburb || address.neighbourhood || address.quarter,
  ].filter(Boolean).join(', ');
  const locality = address.village || address.town || displayParts[0] || '';
  setters.setAddressLine2(streetFromParts.length >= 5 ? streetFromParts : locality);

  // City excludes village- and county-level names (those belong in the
  // street line / are too coarse); blank is better than a wrong city.
  setters.setCity(
    address.city || address.town || address.municipality || ''
  );
  setters.setState(address.state || '');
  const pinMatch = (address.postcode || '').match(/\d{6}/);
  setters.setPincode(pinMatch ? pinMatch[0] : '');
}

export default function CheckoutForm({ userName, userEmail, initialAddress = null }) {
  const cart = useSyncExternalStore(subscribeCart, readCart, getServerCart);
  // One key per checkout mount: retries/double-submits reuse it so the
  // server can return the original order instead of creating a duplicate.
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `checkout-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
  );
  const [state, formAction, isPending] = useActionState(createOrder, null);

  const [addressLine1, setAddressLine1] = useState(initialAddress?.addressLine1 || '');
  const [addressLine2, setAddressLine2] = useState(initialAddress?.addressLine2 || '');
  const [city, setCity] = useState(initialAddress?.city || '');
  const [stateName, setStateName] = useState(initialAddress?.state || '');
  const [pincode, setPincode] = useState(initialAddress?.pincode || '');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const searchTimer = useRef(null);
  const abortController = useRef(null);

  useEffect(() => {
    if (state?.orderId) {
      clearCart();
    }
  }, [state]);

  function handleAddressChange(event) {
    const value = event.target.value;
    setAddressLine2(value);
    setSuggestions([]);
    setLocationError(null);

    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (abortController.current) abortController.current.abort();

    if (value.trim().length < 4) {
      setSearching(false);
      return;
    }

    setSearching(true);
    searchTimer.current = setTimeout(async () => {
      const controller = new AbortController();
      abortController.current = controller;
      try {
        const params = new URLSearchParams({
          format: 'jsonv2',
          addressdetails: '1',
          limit: '5',
          countrycodes: 'in',
          q: value.trim(),
        });
        const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) throw new Error('Address search failed');
        const results = await response.json();
        setSuggestions(Array.isArray(results) ? results : []);
      } catch {
        // Manual entry remains available if suggestions are unavailable.
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 450);
  }

  function selectSuggestion(result) {
    applyNominatimResult(result, { setAddressLine1, setAddressLine2, setCity, setState: setStateName, setPincode });
    setSuggestions([]);
    setLocationError(null);
  }

  async function detectLocation() {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError('Location detection is not supported by this browser. Please type your address.');
      return;
    }

    setDetecting(true);
    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
        });
      });
      const params = new URLSearchParams({
        format: 'jsonv2',
        addressdetails: '1',
        lat: String(position.coords.latitude),
        lon: String(position.coords.longitude),
      });
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error('Reverse geocode failed');
      const result = await response.json();
      if (result?.address?.country_code && result.address.country_code !== 'in') {
        setLocationError('Detected location is outside India. Please type your delivery address.');
        return;
      }
      applyNominatimResult(result, { setAddressLine1, setAddressLine2, setCity, setState: setStateName, setPincode });
    } catch (error) {
      setLocationError(
        error?.code === 1
          ? 'Location permission denied. Please type your address instead.'
          : 'Could not detect your location. Please type your address instead.'
      );
    } finally {
      setDetecting(false);
    }
  }

  if (state?.orderId) {
    return (
      <div className="mt-6 bg-white rounded-2xl border border-ink-900/10 p-8 text-center">
        <PackageCheck size={36} className="mx-auto text-green-600" />
        <h2 className="mt-4 text-xl font-medium text-ink-900">Order placed</h2>
        <p className="mt-2 text-ink-600">
          Thank you. Please keep <span className="font-medium tabular-nums text-ink-900">₹{state.totalAmount.toLocaleString('en-IN')}</span> ready to pay in cash when your order is delivered.
        </p>
        {state.orderNumber && <p className="mt-3 font-medium text-ink-900">{state.orderNumber}</p>}
        <p className="mt-1 font-mono text-xs text-ink-400 break-all">{state.orderId}</p>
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
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      <div className="bg-white rounded-2xl border border-ink-900/10 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium text-ink-900">Delivery details</h2>
          <button
            type="button"
            onClick={detectLocation}
            disabled={detecting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ink-900/15 text-sm font-medium text-ink-600 hover:bg-ink-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {detecting ? <Loader2 size={16} className="animate-spin" /> : <LocateFixed size={16} />}
            {detecting ? 'Detecting…' : 'Use my location'}
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="name" className={labelClassName}>Full name</label>
            <input id="name" name="name" type="text" autoComplete="name" required defaultValue={userName} className={inputClassName} placeholder="Your name" />
          </div>
          <div>
            <label htmlFor="phone" className={labelClassName}>Phone number</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              required
              minLength={10}
              pattern="[6-9][0-9]{9}"
              title="Enter a 10-digit mobile number starting with 6, 7, 8, or 9"
              onInput={(event) => {
                let digits = event.target.value.replace(/\D/g, '');
                if (digits.length > 10) {
                  if (digits.startsWith('91')) digits = digits.slice(2);
                  else if (digits.startsWith('0')) digits = digits.slice(1);
                }
                event.target.value = digits.slice(0, 10);
              }}
              className={inputClassName}
              placeholder="9876543210"
            />
            <p className="mt-1 text-xs text-ink-400">10-digit mobile number</p>
          </div>
        </div>

        <div>
          <label htmlFor="email" className={labelClassName}>Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={userEmail} className={inputClassName} placeholder="you@example.com" />
        </div>

        <div>
          <label htmlFor="addressLine1" className={labelClassName}>Flat / house number</label>
          <input
            id="addressLine1"
            name="addressLine1"
            type="text"
            required
            minLength={3}
            maxLength={60}
            value={addressLine1}
            onChange={(event) => setAddressLine1(event.target.value)}
            className={inputClassName}
            placeholder="Flat 4B, Sunshine Apartments"
            autoComplete="address-line1"
          />
        </div>

        <div
          className="relative"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setSuggestions([]);
            }
          }}
        >
          <label htmlFor="addressLine2" className={`${labelClassName} flex items-center justify-between`}>
            <span>Street address</span>
            {searching && <span className="text-xs font-normal text-ink-400">Searching…</span>}
          </label>
          <textarea
            id="addressLine2"
            name="addressLine2"
            rows={2}
            required
            minLength={5}
            maxLength={160}
            value={addressLine2}
            onChange={handleAddressChange}
            className={inputClassName}
            placeholder="MG Road, Taloja — start typing for suggestions"
            autoComplete="street-address"
          />
          {suggestions.length > 0 && (
            <ul className="absolute z-20 mt-1 w-full max-h-64 overflow-y-auto bg-white border border-ink-900/10 rounded-lg shadow-lg">
              {suggestions.map((result) => {
                const parts = (result.display_name || '').split(',').map((part) => part.trim());
                return (
                  <li key={result.place_id ?? result.osm_id}>
                    <button
                      type="button"
                      onMouseDown={(event) => {
                        event.preventDefault();
                        selectSuggestion(result);
                      }}
                      onClick={() => selectSuggestion(result)}
                      className="w-full flex gap-2 px-3 py-2 text-left hover:bg-ink-50 transition-colors"
                    >
                      <MapPin size={16} className="mt-0.5 shrink-0 text-ink-400" />
                      <span>
                        <span className="block text-sm text-ink-900 leading-snug">{parts.slice(0, 2).join(', ')}</span>
                        <span className="block text-xs text-ink-400 leading-snug">{parts.slice(2).join(', ')}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div>
          <label htmlFor="landmark" className={labelClassName}>
            Landmark <span className="font-normal text-ink-400">(optional)</span>
          </label>
          <input
            id="landmark"
            name="landmark"
            type="text"
            maxLength={100}
            defaultValue={initialAddress?.landmark || ''}
            className={inputClassName}
            placeholder="Near station, hospital, or well-known shop"
          />
        </div>

        {locationError && (
          <p className="flex items-center gap-2 text-sm text-red-600" role="alert">
            <CircleAlert size={16} className="shrink-0" />
            {locationError}
          </p>
        )}

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="city" className={labelClassName}>City</label>
            <input id="city" name="city" type="text" autoComplete="address-level2" required value={city} onChange={(event) => setCity(event.target.value)} className={inputClassName} placeholder="City" />
          </div>
          <div>
            <label htmlFor="state" className={labelClassName}>State</label>
            <input id="state" name="state" type="text" autoComplete="address-level1" required maxLength={60} value={stateName} onChange={(event) => setStateName(event.target.value)} className={inputClassName} placeholder="State" />
          </div>
          <div>
            <label htmlFor="pincode" className={labelClassName}>Pincode</label>
            <input id="pincode" name="pincode" type="text" inputMode="numeric" autoComplete="postal-code" required maxLength={6} value={pincode} onChange={(event) => setPincode(event.target.value.replace(/[^\d]/g, ''))} className={inputClassName} placeholder="400001" />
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
        className="w-full bg-coral hover:bg-coral-dark text-white rounded-lg px-6 py-3 text-base font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isPending && <Loader2 size={18} className="animate-spin" />}
        {isPending ? 'Placing order' : 'Place order — pay on delivery'}
      </button>
    </form>
  );
}
