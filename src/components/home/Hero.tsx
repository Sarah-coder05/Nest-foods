import Link from "next/link";
import { PhotoSlot } from "@/components/ui/PhotoSlot";

export function Hero() {
  return (
    <section className="bg-tint">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-10 md:flex-row md:items-center md:gap-12 md:px-6 md:py-16">
        <div className="flex flex-1 flex-col gap-5 md:gap-6">
          <h1 className="font-display text-[40px] leading-[1.02] font-extrabold tracking-[-0.02em] sm:text-5xl lg:text-[60px]">
            100% pure palm oil, affordable prices
          </h1>
          <p className="max-w-[520px] text-base leading-[1.55] text-muted sm:text-lg">
            From 1L bottles for the kitchen to 25L kegs for your business.
            Order online, on WhatsApp, or pick up at our shop.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="flex min-h-12 items-center rounded-[12px] bg-palm px-6.5 py-3.5 font-semibold text-white hover:bg-palm-hover"
            >
              Shop now
            </Link>
            <Link
              href="/wholesale"
              className="flex min-h-12 items-center rounded-[12px] border border-line-strong bg-white px-6 py-3.5 font-semibold text-ink hover:border-ink"
            >
              See wholesale prices
            </Link>
          </div>
        </div>

        <PhotoSlot
          src="/home/lineup.jpg"
          alt="Nest Food palm oil in every size: 1L, 2L, 3L, 4L and 5L bottles and a 5L keg"
          placeholder="Product photo: bottles and kegs"
          sizes="(min-width: 768px) 50vw, 100vw"
          preload
          className="aspect-[1080/608] w-full rounded-[24px] md:flex-1"
        />
      </div>
    </section>
  );
}
