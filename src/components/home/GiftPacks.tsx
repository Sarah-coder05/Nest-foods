import Link from "next/link";
import { PhotoSlot } from "@/components/ui/PhotoSlot";

export function GiftPacks() {
  return (
    <section>
      <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-12 md:flex-row md:items-center md:gap-10 md:px-6 md:py-16">
        <PhotoSlot
          src={null}
          alt="Nest Foods gift pack with a custom label"
          placeholder="Gift pack photo with custom label"
          sizes="(min-width: 768px) 45vw, 100vw"
          className="aspect-[4/3] w-full rounded-[24px] md:flex-1"
        />
        <div className="flex flex-col gap-4 md:flex-1 md:gap-[18px]">
          <span className="text-sm font-semibold tracking-[0.06em] text-palm uppercase">
            Souvenir and gift packs
          </span>
          <h2 className="font-display text-[30px] leading-[1.08] font-extrabold md:text-[40px]">
            A gift your guests will actually use
          </h2>
          <p className="text-base leading-[1.55] text-muted md:text-[17px]">
            Weddings, church programmes, end-of-year gifts. Choose the size and
            quantity, add your own label text, and we send you a price.
          </p>
          <Link
            href="/gift-packs"
            className="flex min-h-12 items-center self-start rounded-[12px] bg-palm px-6.5 py-3.5 font-semibold text-white hover:bg-palm-hover"
          >
            Request a quote
          </Link>
        </div>
      </div>
    </section>
  );
}
