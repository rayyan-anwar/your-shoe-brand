import Link from "next/link";
import { requireUser } from "@/lib/auth/guard";
import { listOwnOrders } from "@/lib/services/orders";
import { Badge, DataTable, Pager, pageNum } from "@/components/ui";
import { inr, when } from "@/lib/format";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireUser("/dashboard/orders"); const page = pageNum((await searchParams).page); const rows = await listOwnOrders(u, page);
  return (<><h1>Order history</h1>{rows.length ? <><DataTable caption="Your orders" head={["Order", "Placed", "Status", "Payment", "Total"]} rows={rows.map((o) => [<Link key="o" href={`/dashboard/orders/${o.id}`}>{o.orderNumber}</Link>, when(o.placedAt), <Badge key="s">{o.status}</Badge>, o.paymentStatus, inr(o.grandTotal.toString())])} empty="You have not placed any orders." /><Pager base="/dashboard/orders" page={page} hasMore={rows.length === 20} /></> : <section className="card shop-empty-state"><span className="shop-empty-mark" aria-hidden="true">V</span><h2>No orders yet</h2><p className="mute">Your confirmed purchases will appear here, along with payment and delivery updates.</p><Link className="btn" href="/products">Browse footwear</Link></section>}</>);
}
