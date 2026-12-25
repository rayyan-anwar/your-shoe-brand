import { can } from "@/lib/rbac";
import { or404, requirePerm } from "@/lib/auth/guard";
import { getOrder } from "@/lib/services/orders";
import { orderBuyer } from "@/lib/services/admin";
import { nextStatuses } from "@/lib/order-state";
import { D, s2, sum } from "@/lib/money";
import JsonForm from "@/components/JsonForm";
import { Badge, DataTable } from "@/components/ui";
import { fmtAddress } from "@/lib/services/common";
import { inr, when } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const u = await requirePerm("admin:orders", `/admin/orders/${id}`);
  const o = await or404(getOrder(u, id)); const buyer = await orderBuyer(o.userId);
  const paid = sum(o.payments.filter((p) => p.status === "PAID").map((p) => p.amount.toString())), due = s2(D(o.grandTotal.toString()).minus(paid)); const next = nextStatuses(o.status);
  const pickupGroups = Array.from(new Map(o.items.map((i) => { const key = i.variant?.product.sellerId ?? "VAYRO"; return [key, key === "VAYRO" ? "VAYRO warehouse" : (i.variant?.product.seller?.displayName ?? "Third-party seller")] as const; })).entries());
  return (<><h1>Order {o.orderNumber}</h1><p><Badge>{o.status}</Badge> <Badge>Payment: {o.paymentStatus}</Badge> placed {when(o.placedAt)}</p>
    <dl><dt>Buyer</dt><dd>{buyer?.name} · {buyer?.email} {buyer?.phone ?? ""}</dd><dt>Ship to</dt><dd>{fmtAddress(o.shippingAddress)}</dd><dt>Bill to</dt><dd>{fmtAddress(o.billingAddress)} {o.gstin ? `· GSTIN ${o.gstin}` : ""}</dd><dt>Method</dt><dd>{o.paymentMethod}</dd><dt>Totals</dt><dd>Subtotal {inr(o.subtotal.toString())} · Discount {inr(o.discountTotal.toString())} · Shipping {inr(o.shippingTotal.toString())} · GST {inr(o.taxTotal.toString())} · <strong>{inr(o.grandTotal.toString())}</strong></dd><dt>Paid / due</dt><dd>{inr(paid.toString())} / {inr(due)}</dd></dl>
    <DataTable caption="Items (snapshot at purchase)" head={["SKU", "Item", "Qty", "Unit", "GST %", "Line total"]} rows={o.items.map((i) => [i.sku, `${i.productName} (${i.size}, ${i.color})`, i.qty, inr(i.unitPrice.toString()), i.taxRate.toString(), inr(i.lineTotal.toString())])} />
    <h2>Update status</h2>{next.length ? <JsonForm action={`/api/admin/orders/${id}/status`} refresh submit="Update status" transform="statusChange" fields={[{ name: "to", label: "New status", type: "select", options: next }, { name: "note", label: "Note", empty: "omit" }, { name: "carrier", label: "Carrier (required to mark shipped)", empty: "omit" }, { name: "trackingNumber", label: "Tracking number", empty: "omit" }, { name: "trackingUrl", label: "Tracking URL", empty: "omit" }]} /> : <p className="mute">No further status changes.</p>}
    {can(u.role, "admin:payments") && o.status !== "CANCELLED" && o.paymentStatus !== "PAID" && <><h2>Record an offline payment</h2><p className="mute">Only for money actually received (bank transfer, cash on delivery). Cannot exceed the amount due.</p><JsonForm action={`/api/admin/orders/${id}/payments`} refresh submit="Record payment" fields={[{ name: "method", label: "Method", type: "select", options: ["BANK_TRANSFER", "MANUAL", "COD"] }, { name: "amount", label: "Amount (₹)", required: true }, { name: "reference", label: "Reference (UTR, receipt no.)" }]} defaults={{ amount: due }} /></>}
    <h2>Invoice</h2>{o.invoice ? <p><a href={`/api/orders/${id}/invoice`}>View {o.invoice.invoiceNumber}</a> · <a href={`/api/orders/${id}/invoice?format=pdf`}>PDF</a></p> : can(u.role, "admin:invoices") && o.status !== "PENDING" && o.status !== "CANCELLED" ? <JsonForm action={`/api/admin/orders/${id}/invoice`} refresh submit="Generate invoice" success="Invoice generated: {invoiceNumber}" fields={[]} /> : <p className="mute">Available after the order is confirmed.</p>}
    <h2>History</h2><DataTable caption="Status history" head={["When", "From", "To", "Note"]} rows={o.history.map((h) => [when(h.createdAt), h.from ?? "—", h.to, h.note ?? ""])} />
    <h2>Courier booking and pickup</h2>
    {o.status === "PACKED" && <><p className="mute">Book one courier pickup for each seller/warehouse group. Shiprocket selects the lowest quoted serviceable courier, assigns an AWB and schedules pickup. The order is marked shipped only after pickup is confirmed.</p>
      {pickupGroups.map(([key, label]) => <section key={key}><h3>{label}</h3><JsonForm action={`/api/admin/orders/${id}/shipments`} refresh submit={`Book courier pickup: ${label}`} success="Courier booked. AWB: {shipment.trackingNumber}" hidden={{ pickupGroupKey: key }} fields={[{ name: "weight", label: "Packed weight (kg)", type: "number", required: true }, { name: "length", label: "Length (cm)", type: "number", required: true }, { name: "breadth", label: "Breadth (cm)", type: "number", required: true }, { name: "height", label: "Height (cm)", type: "number", required: true }]} defaults={{ weight: "0.5", length: "25", breadth: "18", height: "10" }} /></section>)}
    </>}
    {o.shipments.length > 0 && <DataTable caption="Booked courier pickups" head={["Pickup from", "Courier", "AWB", "Provider status", "Courier cost", "Label"]} rows={o.shipments.map(s => [s.pickupOwnerName ?? s.pickupGroupKey, s.carrier, s.awbCode ?? s.trackingNumber ?? "Pending", s.shipmentStatus ?? "—", s.shippingCharge ? inr(s.shippingCharge.toString()) : "—", s.labelUrl ? <a key={s.id} href={s.labelUrl} rel="noopener noreferrer">Print label</a> : "—"])} />}
    <h2>Payments and shipments</h2><DataTable caption="Payments" head={["Method", "Mode", "Status", "Amount", "Reference"]} rows={o.payments.map((p) => [p.method, p.mode, p.status, inr(p.amount.toString()), p.reference ?? ""])} empty="No payments." />
    <DataTable caption="Shipments" head={["Carrier", "Tracking", "Shipped", "Delivered"]} rows={o.shipments.map((s) => [s.carrier, s.trackingNumber ?? "—", when(s.shippedAt), when(s.deliveredAt)])} empty="Not shipped." /></>);
}
