import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { getSiteSettings } from "@/lib/data";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const site = await getSiteSettings();

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader businessName={site.businessName} />
      <main className="flex-1">{children}</main>
      <SiteFooter site={site} />
      <WhatsAppButton number={site.whatsappNumber} message={site.whatsappMessage} />
    </div>
  );
}
