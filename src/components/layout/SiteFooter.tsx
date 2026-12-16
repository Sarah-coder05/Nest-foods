import Link from "next/link";
import type { SiteSettings } from "@/types";

export function SiteFooter({ site }: { site: SiteSettings }) {
  return (
    // Extra bottom padding on phones so the floating WhatsApp button never covers the links.
    <footer className="bg-leaf pb-20 text-footer-text md:pb-0">
      <div className="mx-auto flex max-w-[1200px] flex-wrap gap-x-16 gap-y-8 px-4 py-12 md:px-6">
        <div className="flex flex-[1_1_260px] flex-col gap-2.5">
          <span className="font-display text-[22px] font-extrabold text-white">
            {site.businessName}
          </span>
          <span className="leading-normal text-footer-muted">
            {site.tagline}
          </span>
        </div>

        <div className="flex flex-[1_1_200px] flex-col gap-2 text-[15px]">
          <span className="font-semibold text-white">Visit or call</span>
          <span>{site.shopAddress}</span>
          <span>{site.phone}</span>
          <a
            href={`mailto:${site.email}`}
            className="text-gold underline hover:text-white"
          >
            {site.email}
          </a>
        </div>

        <div className="flex flex-[1_1_200px] flex-col gap-2 text-[15px]">
          <span className="font-semibold text-white">Help</span>
          <Link href="/track-order" className="text-footer-text underline hover:text-white">
            Track your order
          </Link>
          <Link href="/faq" className="text-footer-text underline hover:text-white">
            FAQ: delivery, storage, payment
          </Link>
          <Link href="/contact" className="text-footer-text underline hover:text-white">
            Contact us
          </Link>
        </div>
      </div>
    </footer>
  );
}
