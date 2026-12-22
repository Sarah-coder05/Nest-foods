import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { DeliveryArea, SiteSettings } from "@/types";
import { createPublicClient } from "@/lib/supabase/public";
import { SETTINGS_TAG } from "./catalog-tags";

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(SETTINGS_TAG);

  const { data, error } = await createPublicClient()
    .from("site_settings")
    .select(
      "business_name, tagline, shop_address, phone, email, whatsapp_number, whatsapp_message, bank_name, bank_account_name, bank_account_number",
    )
    .single();
  if (error || !data) throw new Error(`Could not load shop details: ${error?.message}`);

  return {
    businessName: data.business_name,
    tagline: data.tagline,
    shopAddress: data.shop_address,
    phone: data.phone,
    email: data.email,
    whatsappNumber: data.whatsapp_number,
    whatsappMessage: data.whatsapp_message,
    bankName: data.bank_name,
    bankAccountName: data.bank_account_name,
    bankAccountNumber: data.bank_account_number,
  };
}

/** Delivery areas customers can choose at checkout (active ones, in the owners' order). */
export async function getDeliveryAreas(): Promise<DeliveryArea[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(SETTINGS_TAG);

  const { data, error } = await createPublicClient()
    .from("delivery_areas")
    .select("id, name, fee_kobo, active")
    .eq("active", true)
    .order("sort_order")
    .order("name");
  if (error) throw new Error(`Could not load delivery areas: ${error.message}`);

  return (data ?? []).map((a) => ({ id: a.id, name: a.name, feeKobo: Number(a.fee_kobo), active: a.active }));
}
