import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import SignOut from "@/components/SignOut";
import { requireUser } from "@/lib/auth/guard";
import { can, isStaff, type Perm } from "@/lib/rbac";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export const metadata = { title: "My account", robots: { index: false, follow: false } };
const NAV: [string, string, Perm | null][] = [["Overview", "/dashboard", null], ["Catalogue", "/dashboard/catalogue", "wholesale:view"], ["Quick order", "/dashboard/quick-order", "order:place"], ["Cart", "/dashboard/cart", "order:place"], ["Checkout", "/dashboard/checkout", "order:place"], ["Orders", "/dashboard/orders", null], ["Returns", "/dashboard/returns", null], ["Quotations", "/dashboard/quotations", "quote:request"], ["Payments", "/dashboard/payments", null], ["Saved", "/dashboard/saved", null], ["Addresses", "/dashboard/addresses", null], ["Support", "/dashboard/support", null], ["Account", "/dashboard/account", null]];
export default async function Layout({ children }: { children: ReactNode }) {
  const u = await requireUser("/dashboard"); if (isStaff(u.role)) redirect("/admin");
  const sellerProfile = await db.seller.findUnique({ where: { ownerUserId: u.id }, select: { id: true } }); if (sellerProfile) redirect("/seller");
  return (<div className="shell"><nav aria-label="Account" className="side">{NAV.filter(([, , p]) => !p || can(u.role, p)).map(([l, h]) => <Link key={h} href={h}>{l}</Link>)}{sellerProfile ? <><Link href="/seller">Seller portal</Link><Link href="/seller/products">Seller products</Link></> : <Link href="/seller/apply">Become a seller</Link>}<SignOut /></nav><main>{children}</main></div>);
}
