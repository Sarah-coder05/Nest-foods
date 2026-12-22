"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { mainNav } from "./nav";

/**
 * Main nav links. The current page is shown in palm red. On pages whose
 * address is only known when someone opens them (such as an order page),
 * the links show plain until the address arrives.
 */
export function NavLinks() {
  return (
    <Suspense fallback={<Links pathname={null} />}>
      <CurrentLinks />
    </Suspense>
  );
}

function CurrentLinks() {
  return <Links pathname={usePathname()} />;
}

function Links({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex gap-6 whitespace-nowrap text-[15px] font-medium">
      {mainNav.map((item) => {
        const current =
          pathname !== null && (pathname === item.href || pathname.startsWith(`${item.href}/`));
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={`block py-3 hover:text-palm md:py-2.5 ${
                current ? "font-semibold text-palm" : "text-ink"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
