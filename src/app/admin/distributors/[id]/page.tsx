import Link from "next/link";
import { or404, requirePerm } from "@/lib/auth/guard";
import { getDistributorDetail } from "@/lib/services/admin";
import { listPricingGroups } from "@/lib/services/applications";
import JsonForm from "@/components/JsonForm";
import { DataTable } from "@/components/ui";
import { inr, when } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; await requirePerm("admin:distributors", `/admin/distributors/${id}`);
  const [d, groups] = await Promise.all([or404(getDistributorDetail(id)), listPricingGroups()]); const p = d.profile;
  return (<><h1>{p.businessName}</h1><dl><dt>Contact</dt><dd>{p.user.name} · {p.user.email} {p.user.phone ?? ""}</dd><dt>GSTIN</dt><dd>{p.gstin ?? "—"}</dd><dt>Orders</dt><dd>{d.count} orders, {inr(d.total)} booked</dd></dl>
    <h2>Terms</h2><p className="mute">Credit terms need an explicit limit and are never enabled automatically. Suspending signs the user out everywhere.</p>
    <JsonForm action={`/api/admin/distributors/${id}`} method="PATCH" refresh keepForm submit="Save terms" fields={[
      { name: "pricingGroupId", label: "Pricing group", type: "select", empty: "null", options: [{ value: "", label: "Default wholesale prices" }, ...groups.map((g) => ({ value: g.id, label: g.name }))] },
      { name: "discountPct", label: "Individual discount % (e.g. 5 or 2.5)", empty: "null" }, { name: "status", label: "Account status", type: "select", options: ["ACTIVE", "SUSPENDED"] },
      { name: "creditEnabled", label: "Credit terms enabled", type: "checkbox" }, { name: "creditLimit", label: "Credit limit (₹)", empty: "null" }]}
      defaults={{ pricingGroupId: p.pricingGroupId ?? "", discountPct: p.discountPct?.toString() ?? "", status: p.user.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE", creditEnabled: p.creditEnabled, creditLimit: p.creditLimit?.toString() ?? "" }} />
    <h2>Purchase history</h2><DataTable caption="Latest 20 orders" head={["Order", "Placed", "Status", "Payment", "Total"]} rows={d.orders.map((o) => [<Link key="o" href={`/admin/orders/${o.id}`}>{o.orderNumber}</Link>, when(o.placedAt), o.status, o.paymentStatus, inr(o.grandTotal.toString())])} empty="No orders yet." /></>);
}
