import type { CustomerType, OrderChannel, OrderStatus, PaymentMethod, QuoteRequest, StaffUser } from "@/types";
import type { CartLine } from "@/lib/pricing/cart";

/** SAMPLE DATA ONLY. Replaced by Supabase tables later. */

export const sampleStaff: StaffUser[] = [
  { id: "staff_owner", name: "Owner", phone: "", role: "owner", active: true },
  { id: "staff_blessing", name: "Blessing", phone: "", role: "sales", active: true },
];

/** The staff member "signed in" until real logins exist. */
export const sampleCurrentStaffId = "staff_blessing";

export interface SampleOrder {
  number: string;
  channel: OrderChannel;
  customerName: string;
  /** Customer phone, used with the order number to track an order. */
  customerPhone: string;
  customerType: CustomerType;
  lines: CartLine[];
  fulfilment: "delivery" | "pickup";
  deliveryArea: string | null;
  paymentMethod: PaymentMethod;
  paymentNote: string;
  status: OrderStatus;
  staffId: string | null;
  /** Time of day in Lagos, "HH:MM". Sample orders are all from today. */
  time: string;
}

export const sampleOrders: SampleOrder[] = [
  {
    number: "NF-1044",
    channel: "online",
    customerName: "Musa B.",
    customerPhone: "0803 000 0001",
    customerType: "reseller",
    lines: [{ kind: "package", id: "pkg_jerrycan_bulk", quantity: 6 }],
    fulfilment: "pickup",
    deliveryArea: null,
    paymentMethod: "transfer_with_proof",
    paymentNote: "Transfer proof uploaded",
    status: "received",
    staffId: null,
    time: "12:05",
  },
  {
    number: "NF-1043",
    channel: "online",
    customerName: "Amaka O.",
    customerPhone: "0803 000 0002",
    customerType: "retail",
    lines: [
      { kind: "product", id: "prod_2l", quantity: 2 },
      { kind: "product", id: "prod_1l", quantity: 1 },
    ],
    fulfilment: "delivery",
    deliveryArea: "Wuse 2",
    paymentMethod: "paystack",
    paymentNote: "Paid by card",
    status: "received",
    staffId: null,
    time: "11:58",
  },
  {
    number: "NF-1041",
    channel: "shop",
    customerName: "Walk-in",
    customerPhone: "0803 000 0003",
    customerType: "retail",
    lines: [{ kind: "product", id: "prod_1l", quantity: 3 }],
    fulfilment: "pickup",
    deliveryArea: null,
    paymentMethod: "cash",
    paymentNote: "",
    status: "completed",
    staffId: "staff_blessing",
    time: "11:42",
  },
  {
    number: "NF-1040",
    channel: "whatsapp",
    customerName: "Chinedu A.",
    customerPhone: "0803 000 0004",
    customerType: "retail",
    lines: [{ kind: "product", id: "prod_25l", quantity: 1 }],
    fulfilment: "delivery",
    deliveryArea: "Gwarinpa",
    paymentMethod: "bank_transfer",
    paymentNote: "",
    status: "out_for_delivery",
    staffId: "staff_blessing",
    time: "11:15",
  },
  {
    number: "NF-1039",
    channel: "online",
    customerName: "Halima S.",
    customerPhone: "0803 000 0005",
    customerType: "retail",
    lines: [{ kind: "package", id: "pkg_2l_dozen", quantity: 3 }],
    fulfilment: "delivery",
    deliveryArea: "Garki",
    paymentMethod: "paystack",
    paymentNote: "",
    status: "completed",
    staffId: null,
    time: "10:58",
  },
  {
    number: "NF-1038",
    channel: "shop",
    customerName: "Walk-in",
    customerPhone: "0803 000 0006",
    customerType: "retail",
    lines: [{ kind: "product", id: "prod_3l", quantity: 2 }],
    fulfilment: "pickup",
    deliveryArea: null,
    paymentMethod: "pos_card",
    paymentNote: "",
    status: "completed",
    staffId: "staff_owner",
    time: "10:20",
  },
];

export const sampleQuoteRequests: QuoteRequest[] = [
  {
    id: "quote_1042",
    number: "NF-1042",
    customerName: "Grace E.",
    customerPhone: "",
    summary: "50 × 1L, custom label",
    occasion: "Wedding",
    neededBy: "2026-12-19",
    status: "new",
  },
];

/**
 * Week and month totals and profit, until Supabase can add them up from real
 * orders and expenses. Today's figures are worked out from `sampleOrders`.
 */
export const sampleSalesSummary = {
  week: { totalKobo: 1_126_000_00, orders: 141 },
  month: { totalKobo: 3_870_000_00, orders: 486, profitKobo: 612_400_00 },
};
