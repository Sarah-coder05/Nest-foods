"use server";

import { refresh } from "next/cache";
import type { StaffRole } from "@/types";
import { requireSuperAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { phoneLoginEmail, temporaryPassword } from "@/lib/staff-logins";
import { toWhatsAppNumber } from "@/lib/whatsapp";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Staff management, super admins only. Each action checks the caller first.
 * Changes to the staff table go through the caller's own session, so Row
 * Level Security applies; the secret key is used only for the login itself
 * (creating it, setting a password, blocking it), which a session cannot do.
 */

/** Shown once, so the super admin can pass it on. Never stored in plain text. */
export interface IssuedPassword {
  name: string;
  phone: string | null;
  password: string;
}

export type CreateStaffState =
  | { status: "idle" }
  | { status: "error"; message: string; values: { name: string; phone: string; email: string; role: StaffRole } }
  | { status: "created"; issued: IssuedPassword };

export async function createStaffMember(
  _prev: CreateStaffState,
  formData: FormData,
): Promise<CreateStaffState> {
  const me = await requireSuperAdmin();

  const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
  const phoneInput = String(formData.get("phone") ?? "");
  const role: StaffRole = formData.get("role") === "super_admin" ? "super_admin" : "admin";
  const emailInput = String(formData.get("email") ?? "").trim().toLowerCase();
  const values = { name, phone: phoneInput, email: emailInput, role };

  if (name.length < 2) return { status: "error", message: "Enter their full name.", values };
  const phone = toWhatsAppNumber(phoneInput);
  if (!phone) {
    return { status: "error", message: "Enter a Nigerian mobile number, for example 0803 123 4567.", values };
  }

  if (emailInput && !EMAIL.test(emailInput)) {
    return { status: "error", message: "Check the email address, or leave it empty.", values };
  }
  // Their real email if given (so they can reset a forgotten password), otherwise
  // a generated address. They sign in with their phone number either way.
  const loginEmail = emailInput || phoneLoginEmail(phone);

  const supabase = await createClient();
  const [{ data: samePhone }, { data: sameEmail }] = await Promise.all([
    supabase.from("staff").select("name").eq("phone", phone).maybeSingle(),
    supabase.from("staff").select("name").eq("login_email", loginEmail).maybeSingle(),
  ]);
  const existing = samePhone ?? sameEmail;
  if (existing) {
    return { status: "error", message: `${existing.name} already has a login with that number or email.`, values };
  }

  const password = temporaryPassword();
  const admin = createAdminClient();
  const { data: created, error: authError } = await admin.auth.admin.createUser({
    email: loginEmail,
    password,
    email_confirm: true,
  });
  if (authError || !created.user) {
    return { status: "error", message: "The login could not be created. Try again.", values };
  }

  const { error: staffError } = await supabase.from("staff").insert({
    id: created.user.id,
    name,
    phone,
    login_email: loginEmail,
    role,
    must_change_password: true,
    created_by: me.id,
  });
  if (staffError) {
    // Undo the half-made login so the number can be used again.
    await admin.auth.admin.deleteUser(created.user.id);
    return { status: "error", message: "The login could not be created. Try again.", values };
  }

  refresh();
  return { status: "created", issued: { name, phone, password } };
}

export type StaffActionResult =
  | { ok: true; issued?: IssuedPassword }
  | { ok: false; message: string };

async function loadTarget(staffId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("staff")
    .select("id, name, phone, role, active")
    .eq("id", staffId)
    .maybeSingle();
  return { supabase, target: data };
}

/** New temporary password; they must choose their own again on next sign in. */
export async function resetStaffPassword(staffId: string): Promise<StaffActionResult> {
  const me = await requireSuperAdmin();
  if (staffId === me.id) {
    return { ok: false, message: "To change your own password, ask the other super admin to reset it." };
  }
  const { supabase, target } = await loadTarget(staffId);
  if (!target) return { ok: false, message: "That staff member was not found." };

  const password = temporaryPassword();
  const { error } = await createAdminClient().auth.admin.updateUserById(staffId, { password });
  if (error) return { ok: false, message: "The password could not be reset. Try again." };

  await supabase.from("staff").update({ must_change_password: true }).eq("id", staffId);
  refresh();
  return { ok: true, issued: { name: target.name, phone: target.phone, password } };
}

/** "Login on / Login off". Turning a login off keeps all their records. */
export async function setStaffActive(staffId: string, active: boolean): Promise<StaffActionResult> {
  const me = await requireSuperAdmin();
  if (staffId === me.id) return { ok: false, message: "You cannot switch off your own login." };

  const { supabase, target } = await loadTarget(staffId);
  if (!target) return { ok: false, message: "That staff member was not found." };

  if (!active && target.role === "super_admin") {
    const { count } = await supabase
      .from("staff")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin")
      .eq("active", true);
    if ((count ?? 0) <= 1) return { ok: false, message: "There must always be at least one super admin." };
  }

  const { error } = await supabase.from("staff").update({ active }).eq("id", staffId);
  if (error) return { ok: false, message: "That change could not be saved. Try again." };

  // Block the login itself too, so a signed-in phone is logged out at its next refresh.
  await createAdminClient().auth.admin.updateUserById(staffId, {
    ban_duration: active ? "none" : "876000h",
  });

  refresh();
  return { ok: true };
}

/**
 * Add, change or remove the email on someone's login. With an email they can
 * reset a forgotten password themselves; they still sign in with their phone.
 */
export async function setStaffEmail(staffId: string, emailInput: string): Promise<StaffActionResult> {
  await requireSuperAdmin();
  const email = emailInput.trim().toLowerCase();
  if (email && !EMAIL.test(email)) return { ok: false, message: "Check the email address." };

  const { supabase, target } = await loadTarget(staffId);
  if (!target) return { ok: false, message: "That staff member was not found." };
  if (!email && !target.phone) {
    return { ok: false, message: "This login has no phone number, so it needs an email." };
  }
  const loginEmail = email || phoneLoginEmail(target.phone!);

  const { data: taken } = await supabase
    .from("staff")
    .select("name")
    .eq("login_email", loginEmail)
    .neq("id", staffId)
    .maybeSingle();
  if (taken) return { ok: false, message: `${taken.name} already uses that email.` };

  const { error: authError } = await createAdminClient().auth.admin.updateUserById(staffId, {
    email: loginEmail,
    email_confirm: true,
  });
  if (authError) return { ok: false, message: "The email could not be saved. Try again." };

  const { error } = await supabase.from("staff").update({ login_email: loginEmail }).eq("id", staffId);
  if (error) return { ok: false, message: "The email could not be saved. Try again." };

  refresh();
  return { ok: true };
}

const PERMISSIONS = {
  stock_in: "can_record_stock_in",
  expenses: "can_record_expenses",
} as const;

/** The brief's "if allowed by admin" switches for sales staff. */
export async function setStaffPermission(
  staffId: string,
  permission: keyof typeof PERMISSIONS,
  allowed: boolean,
): Promise<StaffActionResult> {
  await requireSuperAdmin();
  const column = PERMISSIONS[permission];
  if (!column) return { ok: false, message: "Unknown setting." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("staff")
    .update({ [column]: allowed })
    .eq("id", staffId)
    .eq("role", "admin");
  if (error) return { ok: false, message: "That change could not be saved. Try again." };

  refresh();
  return { ok: true };
}
