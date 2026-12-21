// Browser cart storage shared by the storefront and checkout.
// Backed by localStorage and read via useSyncExternalStore so React can
// subscribe to same-tab and cross-tab changes without effect setState.

const CART_STORAGE_KEY = 'auralinaa-cart-v1';
const CART_CHANGE_EVENT = 'auralinaa-cart-change';
const EMPTY_CART = [];

let cachedRaw;
let cachedCart = EMPTY_CART;

function isValidCartItem(item) {
  return (
    item &&
    typeof item.id === 'string' &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    typeof item.price === 'number'
  );
}

export function readCart() {
  if (typeof window === 'undefined') return EMPTY_CART;

  let raw = null;
  try {
    raw = window.localStorage.getItem(CART_STORAGE_KEY);
  } catch {
    return EMPTY_CART;
  }
  if (raw === cachedRaw) return cachedCart;

  cachedRaw = raw;
  if (!raw) {
    cachedCart = EMPTY_CART;
    return cachedCart;
  }
  try {
    const parsed = JSON.parse(raw);
    cachedCart = Array.isArray(parsed) ? parsed.filter(isValidCartItem) : EMPTY_CART;
  } catch {
    cachedCart = EMPTY_CART;
  }
  return cachedCart;
}

export function getServerCart() {
  return EMPTY_CART;
}

export function subscribeCart(onStoreChange) {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(CART_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(CART_CHANGE_EVENT, onStoreChange);
  };
}

export function writeCart(items) {
  cachedCart = items;
  try {
    cachedRaw = JSON.stringify(items);
    window.localStorage.setItem(CART_STORAGE_KEY, cachedRaw);
  } catch {
    cachedRaw = undefined;
  }
  window.dispatchEvent(new Event(CART_CHANGE_EVENT));
}

export function clearCart() {
  writeCart([]);
}
