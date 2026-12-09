import "server-only";
import type { SiteSettings } from "@/types";
import { sampleSiteSettings } from "./sample/site";

export async function getSiteSettings(): Promise<SiteSettings> {
  return sampleSiteSettings;
}
