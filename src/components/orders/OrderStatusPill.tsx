import type { OrderStatus } from "@/types";
import { statusLabel } from "@/lib/orders";

/** Status of an online order, with "waiting for payment" told apart from "check payment". */
export function OrderStatusPill({
  status,
  paid,
  proofSent,
}: {
  status: OrderStatus;
  paid: boolean;
  proofSent: boolean;
}) {
  let label: string = statusLabel[status];
  let tone = "bg-leaf-pill text-leaf";
  if (status === "received" && !paid) {
    label = proofSent ? "Check payment" : "Waiting for payment";
    tone = proofSent ? "bg-gold text-ink" : "bg-disabled text-muted";
  } else if (status === "cancelled") {
    tone = "bg-warn-bg text-warn";
  } else if (status === "completed") {
    tone = "bg-leaf text-white";
  }
  return <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap ${tone}`}>{label}</span>;
}
