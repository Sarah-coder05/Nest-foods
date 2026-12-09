import type { AppliedDiscount, CartLine } from "@/lib/pricing/cart";

/*
 * The cart is kept in the browser (localStorage) so guests can shop without
 * an account. If storage is blocked (private mode), the cart still works for
 * the visit, it just isn't remembered.
 *
 * The discount stored here was checked by the server when applied, and is
 * checked again on the server at checkout; it is only remembered for display.
 */

export interface CartState {
  lines: CartLine[];
  discount: AppliedDiscount | null;
}

const KEY = "nestfoods.cart.v1";
const EMPTY: CartState = { lines: [], discount: null };

let state: CartState | null = null;
const listeners = new Set<() => void>();

function parseDiscount(d: unknown): AppliedDiscount | null {
  if (!d || typeof d !== "object") return null;
  const x = d as Record<string, unknown>;
  if (typeof x.code !== "string") return null;
  if (x.type === "percent" && typeof x.percent === "number") {
    return { code: x.code, type: "percent", percent: x.percent };
  }
  if (x.type === "fixed" && Number.isInteger(x.amountKobo)) {
    return { code: x.code, type: "fixed", amountKobo: x.amountKobo as number };
  }
  return null;
}

function parse(raw: string | null): CartState {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw) as { lines?: unknown; discount?: unknown };
    const lines = Array.isArray(data?.lines) ? data.lines : [];
    return {
      lines: lines.filter(
        (l): l is CartLine =>
          !!l &&
          (l.kind === "product" || l.kind === "package") &&
          typeof l.id === "string" &&
          Number.isInteger(l.quantity) &&
          l.quantity > 0,
      ),
      discount: parseDiscount(data?.discount),
    };
  } catch {
    return EMPTY;
  }
}

function load(): CartState {
  if (state === null) {
    try {
      state = parse(window.localStorage.getItem(KEY));
    } catch {
      state = EMPTY;
    }
  }
  return state;
}

export function getCartSnapshot(): CartState {
  return load();
}

export function getServerCartSnapshot(): CartState {
  return EMPTY;
}

export function setCartState(next: CartState) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: keep the cart in memory only.
  }
  listeners.forEach((l) => l());
}

export function subscribeToCart(listener: () => void) {
  listeners.add(listener);
  // Keep tabs in sync.
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
