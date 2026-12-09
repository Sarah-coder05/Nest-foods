export type CustomerType = "retail" | "reseller" | "wholesale";

export interface Address {
  label: string;
  line: string;
  deliveryAreaId: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  addresses: Address[];
  type: CustomerType;
}
