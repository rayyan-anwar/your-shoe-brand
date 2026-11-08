import Link from "next/link";
import { requirePerm } from "@/lib/auth/guard";
import { adminList } from "@/lib/services/quotations";
import { Badge, DataTable } from "@/components/ui";
import { when } from "@/lib/format";
export default async function Page() {
  await requirePerm("admin:quotes", "/admin/quotations"); const rows = await adminList(null);
  return (<><h1>Quotation requests</h1><DataTable caption="Latest 50" head={["Number", "Buyer", "Requested", "Status", "Valid until", ""]} rows={rows.map((q) => [q.number, `${q.user.name} · ${q.user.email}`, when(q.createdAt), <Badge key="b">{q.status}</Badge>, when(q.validUntil), <Link key="l" href={`/admin/quotations/${q.id}`}>Open</Link>])} empty="No quotation requests." /></>);
}
