"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { StaffRole } from "@/types";

/** `salesStaff`: also shown to sales staff. Everything else is for super admins only. */
export const adminNav = [
  { href: "/admin", label: "At a glance", salesStaff: false },
  { href: "/admin/sales/new", label: "Record a sale", salesStaff: true },
  { href: "/admin/orders", label: "Orders", salesStaff: true },
  { href: "/admin/inventory", label: "Inventory", salesStaff: false },
  { href: "/admin/expenses", label: "Expenses", salesStaff: false },
  { href: "/admin/reports", label: "Reports", salesStaff: false },
  { href: "/admin/customers", label: "Customers", salesStaff: false },
  { href: "/admin/staff", label: "Staff", salesStaff: false },
  { href: "/admin/settings", label: "Settings", salesStaff: false },
] as const;

/**
 * Admin menu. A swipeable row on phones, a column in the sidebar on large screens.
 * Hiding links is only for tidiness: each page and the database check the role too.
 */
export function AdminNav({ role }: { role: StaffRole }) {
  const pathname = usePathname();
  const items = adminNav.filter((item) => role === "super_admin" || item.salesStaff);

  return (
    <ul className="flex gap-1 whitespace-nowrap lg:flex-col">
      {items.map((item) => {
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
