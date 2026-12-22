import type { Metadata } from "next";
import { CheckoutSoon } from "@/components/cart/CheckoutSoon";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { getDeliveryAreas, getSiteSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const [site, areas] = await Promise.all([getSiteSettings(), getDeliveryAreas()]);
  // Customers pay by transfer, so online orders open once the owners add the shop's account.
  const open = site.bankAccountNumber !== "";

  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-6 px-4 pt-8 pb-16 md:px-6 md:pt-10">
      <h1 className="font-display text-[36px] leading-[1.05] font-extrabold tracking-[-0.02em] md:text-5xl">
        Checkout
      </h1>
      {open ? (
        <CheckoutForm areas={areas} shopAddress={site.shopAddress} />
      ) : (
        <CheckoutSoon whatsappNumber={site.whatsappNumber} />
      )}
    </div>
  );
}
