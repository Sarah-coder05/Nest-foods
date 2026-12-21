"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSignedInStaff, staffHome } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { toWhatsAppNumber } from "@/lib/whatsapp";

export interface FormState {
  error: string | null;
}

// One message for every failure, so the form never reveals which phone
// numbers or emails have a login.
const WRONG_DETAILS = "That phone number or email and password don't match. Check them and try again.";

/** Turn what the person typed into the email their login uses. */
async function loginEmailFor(identifier: string): Promise<string | null> {
  const trimmed = identifier.trim();
  if (trimmed.includes("@")) return trimmed.toLowerCase();

  const phone = toWhatsAppNumber(trimmed);
  if (!phone) return null;
  // Staff rows are private, so look the phone up with the server key.
  const { data } = await createAdminClient()
    .from("staff")
    .select("login_email")
    .eq("phone", phone)
    .eq("active", true)
    .maybeSingle();
  return data?.login_email ?? null;
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const identifier = String(formData.get("identifier") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!identifier.trim() || !password) {
    return { error: "Enter your phone number or email, and your password." };
  }

  const email = await loginEmailFor(identifier);
  if (!email) return { error: WRONG_DETAILS };

  const supabase = await createClient();
  const { data: auth, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !auth.user) {
    if (error?.status === 429) {
      return { error: "Too many tries. Wait a few minutes, then try again." };
    }
    return { error: WRONG_DETAILS };
  }

  // Same client, now signed in: RLS lets the user read only their own row.
  const { data: staff } = await supabase
    .from("staff")
    .select("role, active, must_change_password")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (!staff || !staff.active) {
    // A valid login that is not (or no longer) an active staff member.
    await supabase.auth.signOut();
    return { error: "This login is switched off. Ask a super admin to turn it back on." };
  }

  redirect(staff.must_change_password ? "/admin/change-password" : staffHome(staff));
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const staff = await getSignedInStaff();
  if (!staff) redirect("/admin/sign-in");

  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (password !== confirm) return { error: "The two passwords are different. Type them again." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") {
      return { error: "Choose a new password, not the temporary one." };
    }
    if (error.code === "weak_password") {
      return { error: "That password is too easy to guess. Try a longer one." };
    }
    return { error: "Your password could not be changed. Try again." };
  }

  const { error: flagError } = await supabase.rpc("mark_password_changed");
  if (flagError) return { error: "Your password was changed, but something went wrong. Sign in again." };

  redirect(staffHome(staff));
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/sign-in");
}

/** Generated login addresses for phone-only staff end in .invalid and receive no mail. */
function canReceiveEmail(email: string | null): email is string {
  return !!email && !email.endsWith(".invalid");
}

export interface ResetRequestState {
  status: "idle" | "sent" | "error";
  message: string | null;
}

/**
 * "Forgot your password?": email a reset link to the login's email address.
 * The reply is the same whether or not the login exists, so the form cannot
 * be used to find out who works here.
 */
export async function requestPasswordReset(
  _prev: ResetRequestState,
  formData: FormData,
): Promise<ResetRequestState> {
  const identifier = String(formData.get("identifier") ?? "").trim();
  if (!identifier) return { status: "error", message: "Enter your phone number or email." };

  const email = await loginEmailFor(identifier);
  if (canReceiveEmail(email)) {
    const origin = (await headers()).get("origin") ?? "";
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/admin/auth/confirm`,
    });
    if (error?.code === "over_email_send_rate_limit") {
      // The project's hourly email limit, not this person's fault.
      return { status: "error", message: "Too many reset emails have been sent in the last hour. Try again later, or ask a super admin." };
    }
    if (error?.status === 429) {
      return { status: "error", message: "A reset link was sent less than a minute ago. Check your email, or wait a minute and try again." };
    }
  }

  return {
    status: "sent",
    message:
      "If that login has an email address, we have sent a reset link to it. Check your inbox and spam folder. " +
      "No email after a few minutes? Ask a super admin to reset your password.",
  };
}

/** "Change my password" for someone who is signed in and knows their current password. */
export async function changeMyPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const current = String(formData.get("current") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const staff = await getSignedInStaff();
  if (!staff) redirect("/admin/sign-in");

  if (!current) return { error: "Enter your current password." };
  if (password.length < 8) return { error: "Use at least 8 characters for the new password." };
  if (password !== confirm) return { error: "The two new passwords are different. Type them again." };
  if (password === current) return { error: "Choose a password different from your current one." };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const email = claims?.claims?.email;
  if (typeof email !== "string") redirect("/admin/sign-in");

  // Check the current password, so nobody can change it on a phone left signed in.
  const { error: wrong } = await supabase.auth.signInWithPassword({ email, password: current });
  if (wrong) {
    return { error: wrong.status === 429 ? "Too many tries. Wait a few minutes." : "Your current password is not right." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "weak_password") return { error: "That password is too easy to guess. Try a longer one." };
    return { error: "Your password could not be changed. Try again." };
  }

  redirect(`${staffHome(staff)}?password=changed`);
}
