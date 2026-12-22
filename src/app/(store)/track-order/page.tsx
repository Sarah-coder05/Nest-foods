import type { Metadata } from "next";
import { TrackOrderForm } from "@/components/track/TrackOrderForm";

export const metadata: Metadata = {
  title: "Track your order",
  description: "See where your Nest Food order is with your order number and phone number.",
};

export default function TrackOrderPage() {
  return (
    <div className="mx-auto flex max-w-[560px] flex-col gap-6 px-4 pt-8 pb-16 md:px-6 md:pt-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[36px] leading-[1.05] font-extrabold tracking-[-0.02em] md:text-5xl">
          Track your order
        </h1>
        <p className="text-base text-muted md:text-[17px]">
          Enter the order number you got when you ordered (it starts with NF)
          and the phone number you ordered with.
        </p>
      </div>
      <TrackOrderForm />
    </div>
  );
}
