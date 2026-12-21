import Link from "next/link";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { Logo } from "@/components/layout/Logo";
import { requireStaff } from "@/lib/auth";
import { signOut } from "@/lib/actions/auth";
import { getSiteSettings } from "@/lib/data";

/**
 * Admin screens with the menu. Phone: dark top bar with a swipeable menu.
 * Large screens: dark sidebar, as in the design.
 * Only signed-in staff get past this layout; pages check the role as well.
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
          <span className="lg:hidden">
            <Suspense fallback={null}>
              <SignedInAs />
            </Suspense>
          </span>
        </div>
        <nav
          aria-label="Admin"
          className="min-h-[60px] overflow-x-auto px-3 py-2 [scrollbar-width:none] lg:overflow-visible lg:p-0"
        >
          <Suspense fallback={null}>
            <StaffNav />
          </Suspense>
        </nav>
        <div className="mx-2.5 mt-auto hidden border-t border-white/12 pt-4 lg:block">
          <Suspense fallback={null}>
            <SignedInAs />
          </Suspense>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <Suspense fallback={<p className="p-6 text-muted">Loading</p>}>
          <StaffOnly>{children}</StaffOnly>
        </Suspense>
      </main>
    </div>
  );
}

async function StaffOnly({ children }: { children: React.ReactNode }) {
  await requireStaff();
  return children;
}

async function StaffNav() {
  const staff = await requireStaff();
  return <AdminNav role={staff.role} />;
}

async function SignedInAs() {
  const staff = await requireStaff();
  return (
    <form action={signOut} className="flex items-center gap-3 text-[13px] text-footer-muted">
      <span>
        <b className="text-white">{staff.name}</b>
        <span className="hidden lg:block">
          {staff.role === "super_admin" ? "Super admin" : "Sales staff"}
        </span>
      </span>
      <Link
        href="/admin/account/password"
        className="flex min-h-11 items-center px-1 text-white underline hover:text-footer-text"
      >
        Password
      </Link>
      <button
        type="submit"
        className="min-h-11 cursor-pointer rounded-[10px] px-2 text-white underline hover:text-footer-text"
      >
        Sign out
      </button>
    </form>
  );
}
