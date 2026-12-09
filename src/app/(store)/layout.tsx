import { CartProvider } from "@/components/cart/CartProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { getPackages, getProducts, getSiteSettings } from "@/lib/data";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const [site, products, packages] = await Promise.all([
    getSiteSettings(),
    getProducts(),
    getPackages(),
  ]);

  return (
    <CartProvider catalog={{ products, packages }}>
      <div className="flex min-h-dvh flex-col">
        <SiteHeader businessName={site.businessName} />
        <main className="flex-1">{children}</main>
        <SiteFooter site={site} />
        <WhatsAppButton number={site.whatsappNumber} message={site.whatsappMessage} />
      </div>
    </CartProvider>
  );
}
