import Link from "next/link";
import { or404, requirePerm } from "@/lib/auth/guard";
import { getQuotation } from "@/lib/services/quotations";
import JsonForm from "@/components/JsonForm";
import { Badge, DataTable } from "@/components/ui";
import { inr, when } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const u = await requirePerm("quote:request", `/dashboard/quotations/${id}`); const q = await or404(getQuotation(u, id));
  return (<><h1>Quotation {q.number}</h1><p><Badge>{q.status}</Badge> {q.validUntil ? `valid until ${when(q.validUntil)}` : ""}</p>{q.adminNote && <p>Note from our team: {q.adminNote}</p>}
    <DataTable caption="Items" head={["SKU", "Item", "Qty", "Quoted unit price", "Line total"]} rows={q.items.map((i) => [i.variant.sku, `${i.variant.product.name} (${i.variant.size.label}, ${i.variant.color.name})`, i.qty, i.quotedPrice ? inr(i.quotedPrice.toString()) : "Awaiting price", i.quotedPrice ? inr(Number(i.quotedPrice.toString()) * i.qty) : "—"])} />
    <p className="mute">Totals shown here exclude GST and shipping; the order summary at checkout shows the final amount.</p>
    {q.status === "QUOTED" && <><h2>Your decision</h2><div className="inline"><JsonForm action={`/api/quotations/${id}/accept`} refresh submit="Accept quotation" fields={[]} /><JsonForm action={`/api/quotations/${id}/reject`} refresh submit="Decline" fields={[]} /></div></>}
    {q.status === "ACCEPTED" && <p><Link className="btn" href={`/dashboard/checkout?quotation=${id}`}>Place order from this quotation</Link></p>}</>);
}
