import { db } from "../db";
import { render } from "../email-templates";
import { notify, queueTask } from "./notify";
const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? "";
const staff = () => process.env.CONTACT_EMAIL || null;
type Rel = [string, string];
const send = (type: string, tpl: string, to: string | null, d: Record<string, string>, rel?: Rel) => to ? notify({ type, to, ...render(tpl, { site: site(), ...d }), relatedType: rel?.[0], relatedId: rel?.[1] }) : Promise.resolve();
export const notifyApplicationReceived = (email: string, ref: string, name: string, business: string, id: string) => queueTask(async () => { await send("application_received", "application_received", email, { reference: ref }, ["application", id]); await send("application_staff", "application_staff", staff(), { reference: ref, name, business }, ["application", id]); });
export const notifyApplicationDecision = (action: string, email: string, ref: string, id: string, link: string | null, message: string | null) => queueTask(async () => {
  if (action === "approve") await send("application_approved", "application_approved", email, { reference: ref, link: link ?? "" }, ["application", id]);
  else if (action === "reject") await send("application_rejected", "application_rejected", email, { reference: ref, message: message ?? "" }, ["application", id]);
  else if (action === "request_info") await send("application_info", "application_info", email, { reference: ref, message: message ?? "" }, ["application", id]);
});
export const notifyPasswordReset = (email: string, link: string, userId: string) => queueTask(() => send("password_reset", "password_reset", email, { link }, ["user", userId]));
const orderInfo = (id: string) => db.order.findUnique({ where: { id }, select: { orderNumber: true, grandTotal: true, user: { select: { email: true, name: true } }, shipments: { select: { carrier: true, trackingNumber: true } } } });
export const notifyOrderPlaced = (id: string) => queueTask(async () => { const o = await orderInfo(id); if (!o) return; await send("order_placed", "order_placed", o.user.email, { orderNumber: o.orderNumber, total: o.grandTotal.toString() }, ["order", id]); await send("order_staff", "order_staff", staff(), { orderNumber: o.orderNumber, total: o.grandTotal.toString(), buyer: o.user.name }, ["order", id]); });
export const notifyOrderStatus = (id: string, status: string) => queueTask(async () => { if (!["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"].includes(status)) return; const o = await orderInfo(id); if (!o) return; const s = o.shipments[0]; await send("order_status", "order_status", o.user.email, { orderNumber: o.orderNumber, status, tracking: status === "SHIPPED" && s ? `${s.carrier} ${s.trackingNumber ?? ""}` : "" }, ["order", id]); });
export const notifyPayment = (orderId: string, amount: string) => queueTask(async () => { const o = await orderInfo(orderId); if (o) await send("payment_received", "payment_received", o.user.email, { orderNumber: o.orderNumber, amount }, ["order", orderId]); });
const quote = (id: string) => db.quotation.findUnique({ where: { id }, select: { number: true, validUntil: true, user: { select: { email: true, name: true } } } });
export const notifyQuoteRequested = (id: string) => queueTask(async () => { const q = await quote(id); if (q) await send("quotation_staff", "quotation_staff", staff(), { number: q.number, buyer: q.user.name }, ["quotation", id]); });
export const notifyQuoteReady = (id: string) => queueTask(async () => { const q = await quote(id); if (q) await send("quotation_ready", "quotation_ready", q.user.email, { number: q.number, validUntil: q.validUntil?.toISOString().slice(0, 10) ?? "" }, ["quotation", id]); });
export const notifyQuoteAccepted = (id: string) => queueTask(async () => { const q = await quote(id); if (q) await send("quotation_accepted", "quotation_accepted", staff(), { number: q.number, buyer: q.user.name }, ["quotation", id]); });
export const sendEnquiryEmail = async (e: { id: string; reference: string; fullName: string; email: string; phone: string; businessName: string | null; type: string; estQuantity: number | null; subject: string; message: string }) => {
  const to = staff(); if (!to) return "QUEUED" as const;
  return notify({ type: "enquiry_staff", to, ...render("enquiry_staff", { site: site(), reference: e.reference, name: e.fullName, email: e.email, phone: e.phone, business: e.businessName ?? "", type: e.type, qty: String(e.estQuantity ?? ""), subject: e.subject, message: e.message }), relatedType: "enquiry", relatedId: e.id });
};
