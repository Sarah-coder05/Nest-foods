import { WhatsAppIcon } from "@/components/ui/icons";
import { whatsappLink } from "@/lib/whatsapp";

/** Floating "Order on WhatsApp" button shown on every storefront page. */
export function WhatsAppButton({
  number,
  message,
}: {
  number: string;
  message: string;
}) {
  return (
    <a
      href={whatsappLink(number, message)}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed right-4 bottom-4 z-50 flex min-h-12 items-center gap-2.5 rounded-full bg-whatsapp px-5 py-3.5 font-semibold text-white shadow-[0_6px_20px_rgba(0,0,0,0.18)] hover:text-white hover:brightness-110 md:right-5 md:bottom-5"
    >
      <WhatsAppIcon size={22} />
      Order on WhatsApp
    </a>
  );
}
