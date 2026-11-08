import Link from "next/link";
import { requirePerm } from "@/lib/auth/guard";
import { listOwn } from "@/lib/services/quotations";
import JsonForm from "@/components/JsonForm";
import { Badge, DataTable } from "@/components/ui";
import { when } from "@/lib/format";
export default async function Page() {
  const u = await requirePerm("quote:request", "/dashboard/quotations"); const rows = await listOwn(u);
  return (<><h1>Quotations</h1><DataTable caption="Your quotation requests" head={["Number", "Requested", "Status", "Valid until", ""]} rows={rows.map((q) => [q.number, when(q.createdAt), <Badge key="b">{q.status}</Badge>, when(q.validUntil), <Link key="l" href={`/dashboard/quotations/${q.id}`}>Open</Link>])} empty="No quotations yet." />
    <h2>Request bulk pricing</h2><p className="mute">List the SKUs and quantities you want priced. Our team replies with a price and an expiry date.</p>
    <JsonForm action="/api/quotations" refresh submit="Request quotation" success="Quotation requested." transform="quoteRequest" fields={[{ name: "items", label: "One item per line as SKU,quantity", type: "textarea", required: true, rows: 6, hint: "e.g. MCS-101-8-BLK,60" }, { name: "note", label: "Note", type: "textarea", rows: 2 }]} /></>);
}
