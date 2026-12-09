import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { Logo } from "@/components/layout/Logo";
import { getSiteSettings } from "@/lib/data";

/**
 * Admin screens with the menu. Phone: dark top bar with a swipeable menu.
 * Large screens: dark sidebar, as in the design.
 */
export default async function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  const site = await getSiteSettings();

  return (
    <div className="lg:flex lg:min-h-dvh">
      <aside className="bg-ink text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[220px] lg:flex-none lg:flex-col lg:gap-6 lg:px-3.5 lg:py-6">
        <div className="flex items-center justify-between px-4 pt-3 lg:px-2.5 lg:pt-0">
          <Link href="/admin" className="flex min-h-11 items-center">
            <span className="lg:hidden">
              <Logo businessName={site.businessName} variant="mark" />
            </span>
            <span className="hidden lg:block">
              <Logo businessName={site.businessName} tone="dark" />
            </span>
          </Link>
          <span className="text-[13px] text-footer-muted lg:hidden">
            Signed in as <b className="text-white">Owner</b>
          </span>
        </div>
        <nav
          aria-label="Admin"
          className="overflow-x-auto px-3 py-2 [scrollbar-width:none] lg:overflow-visible lg:p-0"
        >
          <AdminNav />
        </nav>
        <p className="mx-2.5 hidden border-t border-white/12 pt-4 text-[13px] text-footer-muted lg:block">
          Signed in as <b className="text-white">Owner</b>
        </p>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
