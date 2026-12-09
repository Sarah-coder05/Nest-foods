import Link from "next/link";
import { CartIcon, LogoMark } from "@/components/ui/icons";
import { mainNav } from "./nav";

/**
 * Phone: logo and cart on the first row, the nav as a swipeable row below it.
 * md and up: one row, as in the design.
 */
export function SiteHeader({ businessName }: { businessName: string }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-8 px-4 pt-3 md:px-6 md:py-4">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2.5 text-ink no-underline"
        >
          <LogoMark size={36} />
          <span className="font-display text-[22px] font-extrabold">
            {businessName}
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-1 md:order-last md:ml-0 md:gap-3">
          <Link
            href="/sign-in"
            className="px-2 py-2.5 text-[15px] font-medium text-ink hover:text-palm"
          >
            Sign in
          </Link>
          <Link
            href="/cart"
            aria-label="Cart, 0 items"
            className="flex size-11 items-center justify-center rounded-full bg-tint text-ink hover:text-palm"
          >
            <CartIcon size={22} />
          </Link>
        </div>

        <nav
          aria-label="Main"
          className="-mx-4 mt-1 w-[calc(100%+2rem)] overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:mt-0 md:w-auto md:flex-1 md:overflow-visible md:px-0"
        >
          <ul className="flex gap-6 whitespace-nowrap text-[15px] font-medium">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="block py-3 text-ink hover:text-palm md:py-2.5"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
