"use client";

import Link from "next/link";
import { CartIcon } from "@/components/ui/icons";
import { useCart } from "./CartProvider";

/** Header cart button. Shows the number of items once there is something in the cart. */
export function CartLink() {
  const { cart } = useCart();
  const count = cart.itemCount;

  return (
    <Link
      href="/cart"
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className={`flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full bg-tint text-ink hover:text-palm ${
        count > 0 ? "px-3.5" : ""
      }`}
    >
      <CartIcon size={22} />
      {count > 0 && <span className="text-[15px] font-semibold">{count}</span>}
    </Link>
  );
}
