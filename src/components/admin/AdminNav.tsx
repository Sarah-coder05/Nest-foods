"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const adminNav = [
  { href: "/admin", label: "At a glance" },
  { href: "/admin/sales/new", label: "Record a sale" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/expenses", label: "Expenses" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/settings", label: "Settings" },
] as const;

/** Admin menu. A swipeable row on phones, a column in the sidebar on large screens. */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <ul className="flex gap-1 whitespace-nowrap lg:flex-col">
      {adminNav.map((item) => {
        const current =
          item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-[10px] px-3 text-[15px] lg:min-h-12 ${
                current
                  ? "bg-white/12 font-semibold text-white"
                  : "text-footer-text hover:bg-white/6 hover:text-white"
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
