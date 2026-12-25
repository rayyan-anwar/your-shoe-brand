import { or404, requireUser } from "@/lib/auth/guard";
import { getOrder } from "@/lib/services/orders";
import { buyerCanCancel } from "@/lib/order-state";
import { fmtAddress } from "@/lib/services/common";
import JsonForm from "@/components/JsonForm";
import PayButton from "@/components/PayButton";
import { Badge, DataTable } from "@/components/ui";
import { inr, when } from "@/lib/format";
const httpUrl = (u?: string | null) => (u && /^https?:\/\//i.test(u) ? u : null);
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pay?: string }> }) {
  const { id } = await params; const u = await requireUser(`/dashboard/orders/${id}`); const o = await or404(getOrder(u, id)); const { pay } = await searchParams;
  const canPay = o.paymentMethod === "RAZORPAY" && o.status !== "CANCELLED" && o.paymentStatus !== "PAID";
  return (<><h1>Order {o.orderNumber}</h1><p><Badge>{o.status}</Badge> <Badge>Payment: {o.paymentStatus}</Badge> placed {when(o.placedAt)}</p>
    {pay === "failed" && <p className="err" role="alert">Your payment was not completed. Nothing has been charged for this order unless your bank says otherwise; you can try again below.</p>}
    <dl><dt>Ship to</dt><dd>{fmtAddress(o.shippingAddress)}</dd><dt>Payment method</dt><dd>{o.paymentMethod.replace("_", " ").toLowerCase()}</dd><dt>Totals</dt><dd>Subtotal {inr(o.subtotal.toString())} · Discount {inr(o.discountTotal.toString())} · Shipping {inr(o.shippingTotal.toString())} · GST {inr(o.taxTotal.toString())} · <strong>{inr(o.grandTotal.toString())}</strong></dd></dl>
    <DataTable caption="Items" head={["SKU", "Item", "Qty", "Unit price", "Line total"]} rows={o.items.map((i) => [i.sku, `${i.productName} (${i.size}, ${i.color})`, i.qty, inr(i.unitPrice.toString()), inr(i.lineTotal.toString())])} />
    {canPay && <><h2>Pay now</h2><PayButton orderId={id} /></>}
    {o.paymentMethod === "BANK_TRANSFER" && o.paymentStatus !== "PAID" && o.status !== "CANCELLED" && <p>Bank transfer: we will confirm the order and share payment details. The order is marked paid only after our team records the payment.</p>}
    <h2>Shipment tracking</h2><DataTable caption="Shipments" head={["Pickup", "Courier", "AWB / tracking", "Shipment status", "Shipped", "Delivered"]} rows={o.shipments.map((s) => [s.pickupOwnerName ?? "Seller", s.carrier, httpUrl(s.trackingUrl) ? <a key="t" href={httpUrl(s.trackingUrl)!} rel="noopener noreferrer">{s.awbCode ?? s.trackingNumber ?? "Track"}</a> : (s.awbCode ?? s.trackingNumber ?? "—"), s.shipmentStatus ?? "Awaiting dispatch", when(s.shippedAt), when(s.deliveredAt)])} empty="Not shipped yet." />
    <h2>Invoice</h2>{o.invoice ? <p><a href={`/api/orders/${id}/invoice`}>View invoice {o.invoice.invoiceNumber}</a> · <a href={`/api/orders/${id}/invoice?format=pdf`}>Download PDF</a></p> : <p className="mute">The invoice appears once your order is confirmed.</p>}
    <h2>Status history</h2><DataTable caption="Status history" head={["When", "Status", "Note"]} rows={o.history.map((h) => [when(h.createdAt), h.to, h.note ?? ""])} />
    {buyerCanCancel(o.status, o.paymentStatus) && <><h2>Cancel</h2><JsonForm action={`/api/orders/${id}/cancel`} refresh submit="Cancel this order" success="Order cancelled." fields={[]} /></>}</>);
}
