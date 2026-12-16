/** "super_admin": the owners, who can do everything. "admin": sales staff. */
export type StaffRole = "super_admin" | "admin";

export interface StaffUser {
  id: string;
  name: string;
  phone: string | null;
  role: StaffRole;
  active: boolean;
}
