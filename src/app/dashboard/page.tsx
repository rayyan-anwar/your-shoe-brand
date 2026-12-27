import Link from "next/link";
import { requireUser } from "@/lib/auth/guard";
import { isApprovedDistributor } from "@/lib/auth/session";
import { creditUsed } from "@/lib/services/admin";
import { listOwnOrders } from "@/lib/services/orders";
import { listOwn } from "@/lib/services/quotations";
import { Badge, DataTable, Stat } from "@/components/ui";
import { inr, when } from "@/lib/format";
export default async function Page() {
  const u = await requireUser("/dashboard"); const ok = isApprovedDistributor(u); const d = u.distributor;
  const [orders, quotes, used] = await Promise.all([listOwnOrders(u, 1), listOwn(u), d?.creditEnabled ? creditUsed(u.id) : Promise.resolve(null)]);
  return (<><h1>Welcome, {u.name}</h1>
    <p>Account status: {ok ? <Badge>Approved distributor</Badge> : <Badge>Business customer (no wholesale prices)</Badge>}</p>
    {!ok && <p>You can shop published products at their listed retail prices. Wholesale price tiers and distributor-only terms require approval. <Link href="/become-a-distributor">Apply as a distributor</Link>, or <Link href="/dashboard/quotations">request a quotation</Link> for specific items.</p>}
    {d && <dl><dt>Business</dt><dd>{d.businessName}</dd><dt>GSTIN</dt><dd>{d.gstin ?? "—"}</dd></dl>}
    <div className="grid"><Stat label="Orders" value={orders.length === 5 ? "5+" : orders.length} hint="Most recent 20 loaded" /><Stat label="Open quotations" value={quotes.filter((q) => q.status === "REQUESTED" || q.status === "QUOTED" || q.status === "ACCEPTED").length} />
      {used !== null && <Stat label="Credit used / limit" value={`${inr(used)} / ${inr(d?.creditLimit)}`} hint="Unpaid credit-terms orders" />}</div>
    <h2>Recent orders</h2><DataTable caption="Latest orders" head={["Order", "Placed", "Status", "Payment", "Total"]} rows={orders.slice(0, 5).map((o) => [<Link key="o" href={`/dashboard/orders/${o.id}`}>{o.orderNumber}</Link>, when(o.placedAt), o.status, o.paymentStatus, inr(o.grandTotal.toString())])} empty="No orders yet." /></>);
}
