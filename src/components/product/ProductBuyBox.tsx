"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { CheckIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import { formatNaira } from "@/lib/money";

const MAX_QUANTITY = 99;

/** Quantity picker and "Add to cart" on the product page. */
export function ProductBuyBox({
  productId,
  name,
  unitPriceKobo,
  inStock,
}: {
  productId: string;
  name: string;
  unitPriceKobo: number;
  inStock: boolean;
}) {
  const { add } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState<number | null>(null);

  if (!inStock) {
    return (
      <div className="flex flex-col gap-3">
        <button
          type="button"
          disabled
          className="min-h-12 w-full rounded-[12px] bg-disabled p-[15px] font-semibold text-muted"
        >
          Out of stock
        </button>
        <p className="text-sm text-muted">
          We&apos;re repackaging more. Message us on WhatsApp to hear when
          it&apos;s back.
        </p>
      </div>
    );
  }

  const change = (next: number) => {
    setQuantity(Math.min(MAX_QUANTITY, Math.max(1, next)));
    setAdded(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span id="qty-label" className="font-semibold">
          Quantity
        </span>
        <div className="flex items-center gap-1" role="group" aria-labelledby="qty-label">
          <button
            type="button"
            onClick={() => change(quantity - 1)}
            disabled={quantity <= 1}
            aria-label={`One less ${name}`}
            className="flex size-12 cursor-pointer items-center justify-center rounded-[10px] border border-line-strong hover:border-ink disabled:cursor-default disabled:opacity-40"
          >
            <MinusIcon size={20} />
          </button>
          <span className="w-12 text-center text-lg font-semibold" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => change(quantity + 1)}
            disabled={quantity >= MAX_QUANTITY}
            aria-label={`One more ${name}`}
            className="flex size-12 cursor-pointer items-center justify-center rounded-[10px] bg-palm text-white hover:bg-palm-hover disabled:cursor-default disabled:opacity-40"
          >
            <PlusIcon size={20} />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          add("product", productId, quantity);
          setAdded(quantity);
        }}
        className={`flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] p-[15px] font-semibold text-white ${
          added ? "bg-leaf" : "bg-palm hover:bg-palm-hover"
        }`}
      >
        {added ? (
          <>
            <CheckIcon size={18} />
            Added to cart
          </>
        ) : (
          `Add to cart · ${formatNaira(unitPriceKobo * quantity)}`
        )}
      </button>

      <p aria-live="polite" className="min-h-5 text-center text-sm">
        {added && (
          <>
            {added} × {name} added.{" "}
            <Link href="/cart" className="font-semibold text-palm underline">
              View cart
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
