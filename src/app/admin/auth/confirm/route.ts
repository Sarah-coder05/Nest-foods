import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Where the password reset email's link lands. Signs the person in for this
 * one purpose, then sends them to choose a new password.
 *
 * Works with the recommended email template link
 *   {{ .SiteURL }}/admin/auth/confirm?token_hash={{ .TokenHash }}&type=recovery
 * (any phone or computer), and with Supabase's default link, which returns a
 * one-time code (only in the browser that asked for the email).
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const code = url.searchParams.get("code");
  const supabase = await createClient();

  let ok = false;
  if (tokenHash && type === "recovery") {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  } else if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  }

  const next = url.clone();
  next.search = "";
  next.pathname = ok ? "/admin/change-password" : "/admin/forgot-password";
  if (!ok) next.searchParams.set("error", "expired");
  return NextResponse.redirect(next);
}
