import type { ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";
import { getSiteSettings } from "@/lib/data";

/** The centred white card used by staff sign in and change password (phone first). */
export async function AuthCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  const site = await getSiteSettings();
  return (
    <main className="flex min-h-dvh items-start justify-center px-4 py-10 sm:items-center">
      <div className="flex w-full max-w-[400px] flex-col gap-6 rounded-[24px] bg-white px-5 py-8 sm:px-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <Logo businessName={site.businessName} />
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-[26px] font-extrabold">{title}</h1>
            <p className="text-[15px] text-muted">{intro}</p>
          </div>
        </div>
        {children}
      </div>
    </main>
  );
}
