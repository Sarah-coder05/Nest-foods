import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Supabase client for public data (catalogue, shop details), acting as a
 * signed-out visitor. It reads no cookies, so it can be used inside cached
 * functions. Row Level Security limits it to what anyone may see.
 */
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
