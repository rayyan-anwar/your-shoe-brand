import Link from "next/link";
import { requireUser } from "@/lib/auth/guard";
import { userPayments } from "@/lib/services/admin";
import { DataTable } from "@/components/ui";
import { inr, when } from "@/lib/format";
export default async function Page() {
  const u = await requireUser("/dashboard/payments"); const rows = await userPayments(u.id);
  return (<><h1>Payment history</h1><DataTable caption="Payments on your orders" head={["Order", "Method", "Status", "Amount", "Paid on", "Reference"]} rows={rows.map((p) => [<Link key="o" href={`/dashboard/orders/${p.order.id}`}>{p.order.orderNumber}</Link>, `${p.method.replace("_", " ").toLowerCase()}${p.mode === "TEST" ? " (test)" : ""}`, p.status, inr(p.amount.toString()), when(p.paidAt), p.reference ?? ""])} empty="No payments yet." /></>);
}
