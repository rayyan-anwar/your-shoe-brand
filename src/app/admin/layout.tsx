import Link from "next/link";
import type { ReactNode } from "react";
import SignOut from "@/components/SignOut";
import { requireStaff } from "@/lib/auth/guard";
import { can, type Perm } from "@/lib/rbac";
export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false, follow: false } };
const NAV: [string, string, Perm | null][] = [["Overview", "/admin", null], ["Applications", "/admin/applications", "admin:applications"], ["Sellers", "/admin/sellers", "admin:applications"], ["Brand discovery", "/admin/discovery", "admin:catalogue"], ["Distributors", "/admin/distributors", "admin:distributors"], ["Products", "/admin/products", "admin:catalogue"], ["Inventory", "/admin/inventory", "admin:stock"], ["Orders", "/admin/orders", "admin:orders"], ["Quotations", "/admin/quotations", "admin:quotes"], ["Enquiries", "/admin/enquiries", "admin:enquiries"], ["Reports", "/admin/reports", "admin:orders"], ["Content", "/admin/content", "admin:settings"], ["Settings", "/admin/settings", "admin:settings"], ["Audit log", "/admin/audit", "admin:settings"]];
export default async function Layout({ children }: { children: ReactNode }) {
  const u = await requireStaff("/admin");
  return (<div className="shell"><nav aria-label="Admin" className="side">{NAV.filter(([, , p]) => !p || can(u.role, p)).map(([l, h]) => <Link key={h} href={h}>{l}</Link>)}<SignOut /></nav><main>{children}</main></div>);
}
