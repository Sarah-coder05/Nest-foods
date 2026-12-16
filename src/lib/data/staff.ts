import "server-only";
import type { Kobo, StaffRole } from "@/types";
import { createClient } from "@/lib/supabase/server";

export interface TeamMember {
  id: string;
  name: string;
  phone: string | null;
  /** Real email for staff who sign in with one; null for phone logins. */
  email: string | null;
  role: StaffRole;
  active: boolean;
  mustChangePassword: boolean;
  canRecordStockIn: boolean;
  canRecordExpenses: boolean;
}

export interface StaffTill {
  staffId: string;
  name: string;
  sales: number;
  cashKobo: Kobo;
  posKobo: Kobo;
  transferKobo: Kobo;
  totalKobo: Kobo;
}

/**
 * Everything on the Staff page. Reads go through the signed-in user's
 * session, so Row Level Security returns everyone only for a super admin.
 */
export async function getStaffPage(): Promise<{ team: TeamMember[]; tills: StaffTill[] }> {
  const supabase = await createClient();
  const [{ data: staff, error }, { data: tills, error: tillError }] = await Promise.all([
    supabase
      .from("staff")
      .select("id, name, phone, login_email, role, active, must_change_password, can_record_stock_in, can_record_expenses, created_at")
      .order("role") // enum order: super_admin first, then admin
      .order("created_at"),
    supabase.rpc("staff_sales_today"),
  ]);
  if (error) throw new Error(`Could not load staff: ${error.message}`);
  if (tillError) throw new Error(`Could not load today's sales: ${tillError.message}`);

  const team: TeamMember[] = (staff ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    phone: s.phone,
    email: s.login_email && !s.login_email.endsWith(".invalid") ? s.login_email : null,
    role: s.role,
    active: s.active,
    mustChangePassword: s.must_change_password,
    canRecordStockIn: s.can_record_stock_in,
    canRecordExpenses: s.can_record_expenses,
  }));

  const byId = new Map(team.map((m) => [m.id, m]));
  const rows: StaffTill[] = ((tills ?? []) as {
    staff_id: string;
    sales: number;
    cash_kobo: number;
    pos_kobo: number;
    transfer_kobo: number;
    total_kobo: number;
  }[])
    .map((t) => ({
      staffId: t.staff_id,
      name: byId.get(t.staff_id)?.name ?? "Unknown",
      sales: t.sales,
      cashKobo: Number(t.cash_kobo),
      posKobo: Number(t.pos_kobo),
      transferKobo: Number(t.transfer_kobo),
      totalKobo: Number(t.total_kobo),
    }))
    // Show people who are active or took money today.
    .filter((t) => byId.get(t.staffId)?.active || t.sales > 0 || t.totalKobo > 0)
    .sort((a, b) => b.totalKobo - a.totalKobo || a.name.localeCompare(b.name));

  return { team, tills: rows };
}

/** Phone in local format for display, e.g. "0813 488 7765". */
export function displayPhone(phone: string | null): string {
  if (!phone) return "";
  const local = phone.startsWith("234") ? `0${phone.slice(3)}` : phone;
  return local.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3");
}
