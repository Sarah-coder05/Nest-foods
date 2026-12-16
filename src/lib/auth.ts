import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { StaffUser } from "@/types";
import { createClient } from "@/lib/supabase/server";

export interface SignedInStaff extends StaffUser {
  mustChangePassword: boolean;
  canRecordStockIn: boolean;
  canRecordExpenses: boolean;
}

/**
 * The signed-in staff member, or null. Read once per request.
 * Staff rows are protected by Row Level Security, so a user can only ever
 * read their own row here.
 */
export const getSignedInStaff = cache(async (): Promise<SignedInStaff | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return null;

  const { data } = await supabase
    .from("staff")
    .select("id, name, phone, role, active, must_change_password, can_record_stock_in, can_record_expenses")
    .eq("id", userId)
    .maybeSingle();
  if (!data || !data.active) return null;

  return {
    id: data.id,
    name: data.name,
    phone: data.phone,
    role: data.role,
    active: data.active,
    mustChangePassword: data.must_change_password,
    canRecordStockIn: data.can_record_stock_in,
    canRecordExpenses: data.can_record_expenses,
  };
});

/**
 * Any active staff member. Sends everyone else to sign in, and anyone on a
 * temporary password to choose their own first.
 */
export async function requireStaff(
  options: { allowTemporaryPassword?: boolean } = {},
): Promise<SignedInStaff> {
  const staff = await getSignedInStaff();
  if (!staff) redirect("/admin/sign-in");
  if (staff.mustChangePassword && !options.allowTemporaryPassword) {
    redirect("/admin/change-password");
  }
  return staff;
}

/**
 * Owners only. Sales staff are sent to their own screen instead.
 * The database enforces the same rule with Row Level Security; this check
 * only decides which page to show.
 */
export async function requireSuperAdmin(): Promise<SignedInStaff> {
  const staff = await requireStaff();
  if (staff.role !== "super_admin") redirect(staffHome(staff));
  return staff;
}

/** Where a staff member lands after signing in. */
export function staffHome(staff: Pick<StaffUser, "role">): string {
  // Sales staff get their own dashboard in a later step; until then, the sale screen.
  return staff.role === "super_admin" ? "/admin" : "/admin/sales/new";
}
