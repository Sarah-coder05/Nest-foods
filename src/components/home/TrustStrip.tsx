import type { ComponentType } from "react";
import { CardIcon, DropIcon, ShopIcon, TruckIcon } from "@/components/ui/icons";

export function TrustStrip({ shopAddress }: { shopAddress: string }) {
  const points: { icon: ComponentType<{ size?: number }>; title: string; text: string }[] = [
    { icon: DropIcon, title: "100% pure, no additives", text: "Straight from the jerrycan" },
    { icon: TruckIcon, title: "Delivery across Abuja", text: "Fee shown by area at checkout" },
    { icon: ShopIcon, title: "Pick up at our shop", text: shopAddress },
    { icon: CardIcon, title: "Easy payment", text: "Bank transfer online; cash, card or transfer in the shop" },
  ];

  return (
    <section className="border-b border-line">
      <ul className="mx-auto grid max-w-[1200px] grid-cols-1 gap-5 px-4 py-7 min-[480px]:grid-cols-2 md:px-6 lg:grid-cols-4">
        {points.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-center gap-3">
            <span className="shrink-0 text-leaf">
              <Icon size={28} />
            </span>
            <div>
              <div className="font-semibold">{title}</div>
              <div className="text-sm text-muted">{text}</div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
