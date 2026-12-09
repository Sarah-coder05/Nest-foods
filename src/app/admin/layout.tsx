import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Nest Foods admin" },
  robots: { index: false, follow: false },
};

/** Everything under /admin: staff and owner screens. Logins come with Supabase. */
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-dvh bg-admin-bg">{children}</div>;
}
