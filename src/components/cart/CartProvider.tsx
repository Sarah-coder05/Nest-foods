"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  addLine,
  priceCart,
  setLineQuantity,
  type AppliedDiscount,
  type CartLineKind,
  type Catalog,
  type PricedCart,
} from "@/lib/pricing/cart";
import {
  getCartSnapshot,
  getServerCartSnapshot,
  setCartState,
  subscribeToCart,
  type CartState,
} from "./cart-store";

interface CartContextValue {
  cart: PricedCart;
  catalog: Catalog;
  add: (kind: CartLineKind, id: string, quantity?: number) => void;
  setQuantity: (kind: CartLineKind, id: string, quantity: number) => void;
  remove: (kind: CartLineKind, id: string) => void;
  clear: () => void;
  applyDiscount: (discount: AppliedDiscount | null) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function update(change: (s: CartState) => Partial<CartState>) {
  const current = getCartSnapshot();
  setCartState({ ...current, ...change(current) });
}

export function CartProvider({
  catalog,
  children,
}: {
  catalog: Catalog;
  children: ReactNode;
}) {
  const { lines } = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot,
  );

  // Discount codes are off: the owners have none and checkout does not take them.
  // A code remembered from an earlier visit is ignored so the totals match the order.
  const cart = useMemo(() => priceCart(lines, catalog, null), [lines, catalog]);

  const add = useCallback(
    (kind: CartLineKind, id: string, quantity = 1) =>
      update((s) => ({ lines: addLine(s.lines, kind, id, quantity) })),
    [],
  );
  const setQuantity = useCallback(
    (kind: CartLineKind, id: string, quantity: number) =>
      update((s) => ({ lines: setLineQuantity(s.lines, kind, id, quantity) })),
    [],
  );
  const remove = useCallback(
    (kind: CartLineKind, id: string) =>
      update((s) => ({ lines: setLineQuantity(s.lines, kind, id, 0) })),
    [],
  );
  const clear = useCallback(() => setCartState({ lines: [], discount: null }), []);
  const applyDiscount = useCallback(
    (next: AppliedDiscount | null) => update(() => ({ discount: next })),
    [],
  );

  const value = useMemo(
    () => ({ cart, catalog, add, setQuantity, remove, clear, applyDiscount }),
    [cart, catalog, add, setQuantity, remove, clear, applyDiscount],
  );

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
