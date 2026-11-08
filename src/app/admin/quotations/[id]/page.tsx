import { or404, requirePerm } from "@/lib/auth/guard";
import { getQuotation } from "@/lib/services/quotations";
import JsonForm from "@/components/JsonForm";
import { Badge, DataTable } from "@/components/ui";
import { when } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const u = await requirePerm("admin:quotes", `/admin/quotations/${id}`); const q = await or404(getQuotation(u, id));
  const editable = q.status === "REQUESTED" || q.status === "QUOTED" || q.status === "EXPIRED";
  return (<><h1>Quotation {q.number}</h1><p><Badge>{q.status}</Badge> {q.validUntil ? `valid until ${when(q.validUntil)}` : ""}</p>{q.buyerNote && <p>Buyer note: {q.buyerNote}</p>}
    <DataTable caption="Requested items" head={["SKU", "Item", "Qty", "Quoted unit price"]} rows={q.items.map((i) => [i.variant.sku, `${i.variant.product.name} (${i.variant.size.label}, ${i.variant.color.name})`, i.qty, i.quotedPrice ? `₹${i.quotedPrice.toString()}` : "—"])} />
    {editable ? <><h2>Set prices</h2><p className="mute">A price is required for every line. The buyer can accept until the expiry date; an accepted quote converts to an order at exactly these prices.</p>
      <JsonForm action={`/api/admin/quotations/${id}/quote`} refresh keepForm submit="Send quotation" transform="quote" success="Quotation saved." fields={[...q.items.map((i) => ({ name: `price_${i.id}`, label: `Unit price for ${i.variant.sku} (₹)`, required: true })), { name: "validUntil", label: "Valid until", type: "date" as const, required: true }, { name: "adminNote", label: "Note to buyer", type: "textarea" as const }]}
        defaults={Object.fromEntries(q.items.map((i) => [`price_${i.id}`, i.quotedPrice?.toString() ?? ""]))} /></> : <p className="mute">This quotation can no longer be edited.</p>}</>);
}
