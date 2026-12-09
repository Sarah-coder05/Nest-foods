import type { Metadata } from "next";
import { CartPanel } from "@/components/cart/CartPanel";

export const metadata: Metadata = { title: "Your cart" };

export default function CartPage() {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-6 px-4 pt-8 pb-16 md:px-6 md:pt-10">
      <h1 className="font-display text-[36px] leading-[1.05] font-extrabold tracking-[-0.02em] md:text-5xl">
        Your cart
      </h1>
      <CartPanel variant="page" />
    </div>
  );
}
