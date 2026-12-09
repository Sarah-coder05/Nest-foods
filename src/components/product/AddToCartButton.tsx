"use client";

import { useEffect, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { CheckIcon } from "@/components/ui/icons";
import type { CartLineKind } from "@/lib/pricing/cart";

/** "Add to cart", or a disabled "Out of stock" button. */
export function AddToCartButton({
  kind,
  id,
  inStock,
}: {
  kind: CartLineKind;
  id: string;
  inStock: boolean;
}) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1600);
    return () => clearTimeout(t);
  }, [added]);

  if (!inStock) {
    return (
      <button
        type="button"
        disabled
        className="mt-auto min-h-11 w-full rounded-[10px] bg-disabled px-3 py-3 text-[15px] font-semibold text-muted"
      >
        Out of stock
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        add(kind, id);
        setAdded(true);
      }}
      className={`mt-auto flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[10px] px-3 py-3 text-[15px] font-semibold text-white ${
        added ? "bg-leaf" : "bg-palm hover:bg-palm-hover active:bg-palm-hover"
      }`}
    >
      {added ? (
        <>
          <CheckIcon size={18} />
          Added
        </>
      ) : (
        "Add to cart"
      )}
      <span className="sr-only" aria-live="polite">
        {added ? "Added to cart" : ""}
      </span>
    </button>
  );
}
