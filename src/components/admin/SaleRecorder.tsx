"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import type { PaymentMethod } from "@/types";
import { recordShopSale, type RecordSaleResult } from "@/lib/actions/sales";
import { formatNaira } from "@/lib/money";
import { paymentLabel } from "@/lib/orders";
import {
  priceCart,
  setLineQuantity,
  type CartLine,
  type CartLineKind,
  type Catalog,
} from "@/lib/pricing/cart";
import { toWhatsAppNumber, whatsappLink } from "@/lib/whatsapp";
import {
  CheckIcon,
  ChevronLeftIcon,
  MinusIcon,
  PlusIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";

const payments: { id: PaymentMethod; label: string }[] = [
  { id: "cash", label: "Cash" },
  { id: "pos_card", label: "Moniepoint" },
  { id: "bank_transfer", label: "Transfer" },
];

function tileLabel(p: Catalog["products"][number]) {
  if (p.container === "refill") return `${p.sizeLitres}L own keg`;
  if (p.container === "keg" || p.container === "jerrycan") return `${p.sizeLitres}L keg`;
  return `${p.sizeLitres}L`;
}

/** The phone screen sales staff use at the shop counter. */
export function SaleRecorder({
  catalog,
  stock,
  staffName,
}: {
  catalog: Catalog;
  /** Units in stock per product id. */
  stock: Record<string, number>;
  staffName: string;
}) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [payment, setPayment] = useState<PaymentMethod>("cash");
  const [showDozens, setShowDozens] = useState(false);
  const [showCustomer, setShowCustomer] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [result, setResult] = useState<RecordSaleResult | null>(null);
  const [saving, startSaving] = useTransition();
  // One id per sale: if a slow connection makes the phone send it twice, it is saved once.
  const [clientRef, setClientRef] = useState(() => crypto.randomUUID());
  const router = useRouter();

  const priced = useMemo(() => priceCart(lines, catalog), [lines, catalog]);
  const qty = (kind: CartLineKind, id: string) =>
    lines.find((l) => l.kind === kind && l.id === id)?.quantity ?? 0;

  /** Units of a product still available after what's already in this sale. */
  const available = (productId: string) => {
    let used = 0;
    for (const l of lines) {
      if (l.kind === "product" && l.id === productId) used += l.quantity;
      if (l.kind === "package") {
        const pkg = catalog.packages.find((p) => p.id === l.id);
        if (pkg?.productId === productId) used += l.quantity * pkg.unitsPerPackage;
      }
    }
    return (stock[productId] ?? 0) - used;
  };

  const change = (kind: CartLineKind, id: string, next: number) =>
    setLines((prev) => {
      const exists = prev.some((l) => l.kind === kind && l.id === id);
      if (exists) return setLineQuantity(prev, kind, id, next);
      return next > 0 ? [...prev, { kind, id, quantity: next }] : prev;
    });

  const dozenPacks = catalog.packages.filter((p) => p.unitsPerPackage > 1);
  // Unique sizes: 4L and 5L come as both bottles and kegs.
  const dozenSizes = [
    ...new Set(
      dozenPacks.map(
        (d) => `${catalog.products.find((p) => p.id === d.productId)?.sizeLitres ?? ""}L`,
      ),
    ),
  ];
  const dozenNote =
    dozenSizes.length > 1
      ? `${dozenSizes.slice(0, -1).join(", ")} or ${dozenSizes.at(-1)}`
      : dozenSizes.join("");
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);

  function save() {
    startSaving(async () => {
      const res = await recordShopSale({
        lines,
        paymentMethod: payment,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        clientRef,
      });
      setResult(res);
    });
  }

  function reset() {
    setLines([]);
    setPayment("cash");
    setShowDozens(false);
    setShowCustomer(false);
    setCustomerName("");
    setCustomerPhone("");
    setResult(null);
    setClientRef(crypto.randomUUID());
    // Reload stock counts for the next sale.
    router.refresh();
  }

  const header = (
    <header className="sticky top-0 z-10 flex items-center gap-3 bg-ink px-2 py-2.5 text-white">
      <Link href="/admin" aria-label="Back to admin" className="flex size-11 items-center justify-center rounded-full hover:bg-white/10">
        <ChevronLeftIcon size={22} />
      </Link>
      <div>
        <h1 className="text-[17px] leading-tight font-bold">Record a shop sale</h1>
        <p className="text-[13px] text-footer-muted">{staffName} · Shop counter</p>
      </div>
    </header>
  );

  if (result?.ok) {
    const receipt = [
      "Nest Food receipt",
      `Order ${result.orderNumber}`,
      ...result.lines.map((l) => `${l.quantity} × ${l.name}: ${formatNaira(l.lineTotalKobo)}`),
      `Total: ${formatNaira(result.totalKobo)}`,
      `Paid by ${paymentLabel[result.paymentMethod]}`,
      "Thank you for buying from Nest Food!",
    ].join("\n");

    return (
      <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-admin-bg">
        {header}
        <main className="flex flex-1 flex-col gap-5 p-4">
          <div className="flex flex-col items-center gap-2 rounded-[18px] bg-white p-6 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-leaf-pill text-leaf">
              <CheckIcon size={26} />
            </span>
            <h2 className="text-xl font-bold">Sale {result.orderNumber} recorded</h2>
            <p className="font-display text-3xl font-extrabold">{formatNaira(result.totalKobo)}</p>
            <p className="text-sm text-muted">
              {paymentLabel[result.paymentMethod]} · {result.lines.length}{" "}
              {result.lines.length === 1 ? "item" : "items"}
            </p>
            <p className="mt-1 rounded-[10px] bg-warn-bg px-3 py-2 text-[13px] text-palm-hover">
              Sample only: sales are not saved until the database is set up.
            </p>
          </div>
          <a
            href={whatsappLink(toWhatsAppNumber(customerPhone), receipt)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-14 items-center justify-center gap-2.5 rounded-[14px] bg-whatsapp text-[17px] font-semibold text-white"
          >
            <WhatsAppIcon size={22} />
            Share receipt on WhatsApp
          </a>
          <button
            type="button"
            onClick={reset}
            className="min-h-14 cursor-pointer rounded-[14px] border border-line-strong bg-white text-[17px] font-semibold"
          >
            Record another sale
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-admin-bg">
      {header}

      <main className="flex flex-1 flex-col gap-3 p-4 pb-44">
        <h2 className="text-sm font-semibold text-muted">Tap a size to add it</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {catalog.products.map((p) => (
            <SizeTile
              key={p.id}
              label={tileLabel(p)}
              note={`${stock[p.id] ?? 0} in stock`}
              quantity={qty("product", p.id)}
              canAddMore={available(p.id) >= 1}
              onChange={(n) => change("product", p.id, n)}
            />
          ))}
          <button
            type="button"
            onClick={() => setShowDozens((v) => !v)}
            aria-expanded={showDozens}
            className={`flex min-h-[86px] cursor-pointer flex-col items-start justify-center rounded-[14px] border bg-white px-3.5 text-left ${
              showDozens ? "border-ink" : "border-line-strong"
            }`}
          >
            <span className="text-xl font-bold">Dozen pack</span>
            <span className="text-[13px] text-muted">{dozenNote}</span>
          </button>
        </div>

        {showDozens && (
          <div className="grid grid-cols-2 gap-2.5">
            {dozenPacks.map((d) => (
              <SizeTile
                key={d.id}
                label={d.name}
                note={`${Math.max(0, Math.floor((stock[d.productId] ?? 0) / d.unitsPerPackage))} dozen in stock`}
                quantity={qty("package", d.id)}
                canAddMore={available(d.productId) >= d.unitsPerPackage}
                onChange={(n) => change("package", d.id, n)}
              />
            ))}
          </div>
        )}

        <h2 className="mt-2 text-sm font-semibold text-muted">How did they pay?</h2>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Payment method">
          {payments.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={payment === p.id}
              onClick={() => setPayment(p.id)}
              className={`min-h-[52px] cursor-pointer rounded-[12px] border text-[15px] font-semibold ${
                payment === p.id
                  ? "border-2 border-leaf bg-leaf-pill text-leaf"
                  : "border-line-strong bg-white"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {showCustomer ? (
          <div className="mt-1 flex flex-col gap-2.5">
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Customer name
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                autoComplete="off"
                maxLength={80}
                className="min-h-12 rounded-[10px] border border-line-strong bg-white px-3 text-base font-normal"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Phone (for the WhatsApp receipt)
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                type="tel"
                inputMode="tel"
                autoComplete="off"
                maxLength={20}
                placeholder="0803 123 4567"
                className="min-h-12 rounded-[10px] border border-line-strong bg-white px-3 text-base font-normal"
              />
            </label>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowCustomer(true)}
            className="mt-1 min-h-11 cursor-pointer self-start text-[15px] font-semibold text-palm"
          >
            + Add customer name and phone (optional)
          </button>
        )}

        {result && !result.ok && (
          <p role="alert" className="rounded-[10px] bg-warn-bg px-3 py-2.5 text-sm text-palm-hover">
            {result.error}
          </p>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-white">
        <div className="mx-auto flex max-w-[480px] flex-col gap-2.5 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <span className="text-[15px] text-muted">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>
            <span className="font-display text-2xl font-extrabold">{formatNaira(priced.totalKobo)}</span>
          </div>
          <button
            type="button"
            onClick={save}
            disabled={!priced.canCheckout || saving}
            className="min-h-14 cursor-pointer rounded-[14px] bg-palm text-[17px] font-bold text-white hover:bg-palm-hover disabled:cursor-default disabled:bg-[#e7e2dd] disabled:text-muted"
          >
            {saving ? "Saving…" : "Save sale and share receipt"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SizeTile({
  label,
  note,
  quantity,
  canAddMore,
  onChange,
}: {
  label: string;
  note: string;
  quantity: number;
  canAddMore: boolean;
  onChange: (next: number) => void;
}) {
  const outOfStock = quantity === 0 && !canAddMore;

  if (outOfStock) {
    return (
      <div
        aria-disabled="true"
        className="flex min-h-[86px] flex-col justify-center rounded-[14px] border border-dashed border-line-strong bg-disabled px-3.5"
      >
        <span className="text-xl font-bold text-muted">{label}</span>
        <span className="text-[13px] font-semibold text-warn">Out of stock</span>
      </div>
    );
  }

  if (quantity === 0) {
    return (
      <button
        type="button"
        onClick={() => onChange(1)}
        className="flex min-h-[86px] cursor-pointer flex-col items-start justify-center rounded-[14px] border border-line-strong bg-white px-3.5 text-left active:bg-tint"
      >
        <span className="text-xl font-bold">{label}</span>
        <span className="text-[13px] text-muted">{note}</span>
      </button>
    );
  }

  return (
    <div className="flex min-h-[86px] flex-col justify-center gap-1.5 rounded-[14px] border-2 border-palm bg-tint px-3">
      <span className="text-xl font-bold">{label}</span>
      <div className="flex items-center justify-between" role="group" aria-label={`Quantity of ${label}`}>
        <button
          type="button"
          onClick={() => onChange(quantity - 1)}
          aria-label={`One less ${label}`}
          className="flex size-11 cursor-pointer items-center justify-center rounded-[10px] border border-line-strong bg-white"
        >
          <MinusIcon size={18} />
        </button>
        <span className="text-lg font-bold" aria-live="polite">
          {quantity}
        </span>
        <button
          type="button"
          onClick={() => onChange(quantity + 1)}
          disabled={!canAddMore}
          aria-label={`One more ${label}`}
          className="flex size-11 cursor-pointer items-center justify-center rounded-[10px] bg-palm text-white disabled:cursor-default disabled:opacity-40"
        >
          <PlusIcon size={18} />
        </button>
      </div>
    </div>
  );
}
