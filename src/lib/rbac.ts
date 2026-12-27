export type Role = "ADMIN" | "SALES_MANAGER" | "DISTRIBUTOR" | "BUSINESS_CUSTOMER";
export type Perm = "wholesale:view" | "order:place" | "quote:request" | "admin:catalogue" | "admin:stock" | "admin:applications" | "admin:approve" | "admin:distributors" | "admin:orders" | "admin:payments" | "admin:invoices" | "admin:quotes" | "admin:settings" | "admin:enquiries";
const ALL: Perm[] = ["wholesale:view", "order:place", "quote:request", "admin:catalogue", "admin:stock", "admin:applications", "admin:approve", "admin:distributors", "admin:orders", "admin:payments", "admin:invoices", "admin:quotes", "admin:settings", "admin:enquiries"];
const MAP: Record<Role, Perm[]> = {
  ADMIN: ALL,
  SALES_MANAGER: ["wholesale:view", "quote:request", "admin:applications", "admin:orders", "admin:quotes", "admin:enquiries"],
  DISTRIBUTOR: ["wholesale:view", "order:place", "quote:request"],
  BUSINESS_CUSTOMER: ["order:place", "quote:request"],
};
export const can = (role: Role, perm: Perm) => MAP[role].includes(perm);
export const isStaff = (role: Role) => role === "ADMIN" || role === "SALES_MANAGER";
