import Link from "next/link";
import { requireStaff } from "@/lib/auth/guard";
import { adminOverview } from "@/lib/services/admin";
import { DataTable, Stat } from "@/components/ui";
import { inr, when } from "@/lib/format";
export default async function Page() {
  await requireStaff("/admin"); const o = await adminOverview();
  return (<><h1>Overview</h1><p className="mute">All figures are read live from the database. “Booked” excludes cancelled orders; “received” counts verified payments only.</p>
    <div className="grid"><Stat label="Total orders" value={o.orders} /><Stat label="Pending orders" value={o.pending} /><Stat label="Booked sales" value={inr(o.booked)} /><Stat label="Payments received" value={inr(o.received)} /><Stat label="Outstanding" value={inr(o.outstanding)} hint="Booked minus received" />
      <Stat label="Approved distributors" value={o.distributors} /><Stat label="Pending applications" value={<Link href="/admin/applications?status=PENDING">{o.pendingApplications}</Link>} /><Stat label="Low-stock variants" value={<Link href="/admin/inventory">{o.lowStock}</Link>} hint={`Available ≤ ${o.lowAt}`} /></div>
    <h2>Best-selling products</h2><DataTable caption="Best sellers by pairs sold (non-cancelled orders)" head={["SKU", "Product", "Pairs", "Revenue (ex-tax)"]} rows={o.best.map((b) => [b.sku, b.productName, b.qty, inr(b.revenue)])} empty="No sales yet." />
    <h2>Recent activity</h2><DataTable caption="Latest audited actions" head={["When", "Who", "Action", "Item"]} rows={o.recent.map((r) => [when(r.createdAt), r.actor?.email ?? "system", r.action, `${r.entityType} ${r.entityId ?? ""}`])} empty="No activity yet." /></>);
}
