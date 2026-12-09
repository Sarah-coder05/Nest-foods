"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { mainNav } from "./nav";

/** Main nav links. The current page is shown in palm red. */
export function NavLinks() {
  const pathname = usePathname();

  return (
    <ul className="flex gap-6 whitespace-nowrap text-[15px] font-medium">
      {mainNav.map((item) => {
        const current =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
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
