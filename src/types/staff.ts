export type StaffRole = "owner" | "sales";

export interface StaffUser {
  id: string;
  name: string;
  phone: string;
  role: StaffRole;
  active: boolean;
}
