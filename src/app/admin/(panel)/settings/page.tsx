import type { Metadata } from "next";
import { BankDetailsForm } from "@/components/settings/BankDetailsForm";
import { DeliveryAreas } from "@/components/settings/DeliveryAreas";
import { requireSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

/** Owners: the bank account for online orders, and delivery areas with their fees. */
export default async function SettingsPage() {
  await requireSuperAdmin();
  const supabase = await createClient();
  const [{ data: settings, error }, { data: areas, error: areasError }] = await Promise.all([
    supabase.from("site_settings").select("bank_name, bank_account_name, bank_account_number").single(),
    // Owners see switched-off areas too (Row Level Security).
    supabase.from("delivery_areas").select("id, name, fee_kobo, active").order("sort_order").order("name"),
  ]);
  if (error || !settings) throw new Error(`Could not load settings: ${error?.message}`);
  if (areasError) throw new Error(`Could not load delivery areas: ${areasError.message}`);

  return (
    <div className="mx-auto flex max-w-[1060px] flex-col gap-4 px-4 py-6 md:gap-5 md:px-7 md:py-8">
      <div>
        <h1 className="font-display text-[28px] leading-tight font-extrabold md:text-[32px]">Settings</h1>
        <p className="text-[15px] text-muted">How customers pay for online orders, and where you deliver.</p>
      </div>
      <div className="grid items-start gap-4 md:gap-5 lg:grid-cols-2">
        <BankDetailsForm
          bankName={settings.bank_name}
          accountName={settings.bank_account_name}
          accountNumber={settings.bank_account_number}
        />
        <DeliveryAreas
          areas={(areas ?? []).map((a) => ({ id: a.id, name: a.name, feeKobo: Number(a.fee_kobo), active: a.active }))}
        />
      </div>
    </div>
  );
}
