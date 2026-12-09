import Link from "next/link";
import type { Package } from "@/types";

function minimumLabel(pkg: Package): string {
  const unit =
    pkg.minimumOrder === 1 ? pkg.unitName.singular : pkg.unitName.plural;
  return `Min. ${pkg.minimumOrder} ${unit}`;
}

export function WholesaleBanner({ packages }: { packages: Package[] }) {
  return (
    <section className="px-4 md:px-6">
      <div className="mx-auto flex max-w-[1152px] flex-col gap-8 rounded-[24px] bg-leaf px-5 py-8 text-white md:rounded-[28px] md:p-12 lg:flex-row lg:items-center lg:gap-10">
        <div className="flex flex-1 flex-col gap-4 md:gap-[18px]">
          <span className="text-sm font-semibold tracking-[0.06em] text-gold uppercase">
            For shops, caterers and resellers
          </span>
          <h2 className="font-display text-[30px] leading-[1.08] font-extrabold md:text-[40px]">
            Buy wholesale. The more you buy, the less you pay.
          </h2>
          <p className="text-base leading-[1.55] text-leaf-text md:text-[17px]">
            Tier prices apply automatically in your cart. Register as a reseller
            for repeat orders.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/wholesale"
              className="flex min-h-12 items-center rounded-[12px] bg-white px-6 py-3.5 font-semibold text-leaf hover:bg-tint"
            >
              View wholesale packages
            </Link>
            <Link
              href="/reseller"
              className="flex min-h-12 items-center rounded-[12px] border border-leaf-line px-5.5 py-3 font-semibold text-white hover:border-white"
            >
              Become a reseller
            </Link>
          </div>
        </div>

        <ul className="grid flex-1 grid-cols-2 gap-3">
          {packages.map((pkg) => (
            <li key={pkg.id} className="rounded-[16px] bg-leaf-card p-4 md:p-[18px]">
              <div className="text-base font-bold md:text-[17px]">{pkg.name}</div>
              <div className="mt-1 text-sm text-leaf-text">{pkg.contents}</div>
              <div className="mt-3 text-sm font-semibold text-gold">
                {minimumLabel(pkg)}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
