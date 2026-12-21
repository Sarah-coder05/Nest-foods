import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { SiteSettings } from "@/types";
import { createPublicClient } from "@/lib/supabase/public";
import { SETTINGS_TAG } from "./catalog-tags";

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(SETTINGS_TAG);

  const { data, error } = await createPublicClient()
    .from("site_settings")
    .select("business_name, tagline, shop_address, phone, email, whatsapp_number, whatsapp_message")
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
  };
}
