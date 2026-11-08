import Link from "next/link";
import { requirePerm } from "@/lib/auth/guard";
import { adminListOrders } from "@/lib/services/orders";
import { Badge, DataTable, Pager, pageNum } from "@/components/ui";
import { inr, when } from "@/lib/format";
const ST = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePerm("admin:orders", "/admin/orders"); const sp = await searchParams, page = pageNum(sp.page); const status = ST.find((s) => s === sp.status) ?? null; const rows = await adminListOrders(status, page);
  return (<><h1>Orders</h1><nav aria-label="Filter by status"><Link href="/admin/orders">All</Link> {ST.map((s) => <Link key={s} href={`/admin/orders?status=${s}`} style={{ marginLeft: 12 }}>{s.toLowerCase()}</Link>)}</nav>
    <DataTable caption="Orders, newest first" head={["Order", "Buyer", "Placed", "Status", "Payment", "Total", ""]} rows={rows.map((o) => [o.orderNumber, `${o.user.name} · ${o.user.email}`, when(o.placedAt), <Badge key="s">{o.status}</Badge>, o.paymentStatus, inr(o.grandTotal.toString()), <Link key="l" href={`/admin/orders/${o.id}`}>Open</Link>])} empty="No orders match." />
    <Pager base={`/admin/orders${status ? `?status=${status}` : ""}`} page={page} hasMore={rows.length === 25} /></>);
}
