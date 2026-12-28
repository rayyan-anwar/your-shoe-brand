import { db, type Tx } from "../db";
import { HttpError } from "../http";
import type { SessionUser } from "../auth/session";
import { D, s2, sum, toPaise } from "../money";
import { verifyCheckoutSignature, verifyWebhookSignature } from "../payments/signature";
import { audit } from "./common";
import { notifyPayment } from "./notify-events";
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";

export function razorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID, keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret, webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? null, mode: keyId.startsWith("rzp_live_") ? ("LIVE" as const) : ("TEST" as const) };
}
/** Recompute an order's payment status from verified (PAID) payment rows only. */
export async function syncPaymentStatus(tx: Tx, orderId: string) {
  const o = await tx.order.findUniqueOrThrow({ where: { id: orderId }, select: { grandTotal: true, paymentStatus: true } });
  const paid = sum((await tx.payment.findMany({ where: { orderId, status: "PAID" }, select: { amount: true } })).map((p) => p.amount.toString()));
  const status = paid.gte(o.grandTotal.toString()) ? "PAID" : paid.gt(0) ? "PENDING" : o.paymentStatus;
  await tx.order.update({ where: { id: orderId }, data: { paymentStatus: status } });
  return { paid: s2(paid), status };
}
/** Starts (or resumes) an online payment. The amount always comes from the stored order, never from the client. */
export async function startRazorpayPayment(user: SessionUser, orderId: string) {
  const cfg = razorpayConfig();
  if (!cfg) throw new HttpError(503, "Online payment is not configured. Please choose bank transfer or contact sales.", "PAYMENTS_NOT_CONFIGURED");
  const o = await db.order.findUnique({ where: { id: orderId }, include: { payments: true } });
  if (!o || o.userId !== user.id) throw new HttpError(404, "Order not found.", "NOT_FOUND");
  if (o.paymentMethod !== "RAZORPAY" || o.status === "CANCELLED" || o.paymentStatus === "PAID") throw new HttpError(409, "This order cannot be paid online.", "NOT_PAYABLE");
  const open = o.payments.find((p) => p.status === "PENDING" && p.providerOrderId);
  const amount = s2(D(o.grandTotal.toString()).minus(sum(o.payments.filter((p) => p.status === "PAID").map((p) => p.amount.toString()))));
  const out = (rzpOrderId: string) => ({ keyId: cfg.keyId, razorpayOrderId: rzpOrderId, amountPaise: toPaise(amount), currency: "INR", mode: cfg.mode, orderNumber: o.orderNumber });
  if (open) return out(open.providerOrderId!);
  const res = await fetch("https://api.razorpay.com/v1/orders", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64") }, body: JSON.stringify({ amount: toPaise(amount), currency: "INR", receipt: o.orderNumber, notes: { orderId: o.id } }) });
  if (!res.ok) { console.error("razorpay order create failed", res.status); throw new HttpError(502, "The payment provider could not start this payment. Please try again.", "PROVIDER_ERROR"); }
  const rz = (await res.json()) as { id?: string };
  if (!rz.id) throw new HttpError(502, "The payment provider returned an unexpected response.", "PROVIDER_ERROR");
  await db.$transaction([
    db.payment.create({ data: { orderId: o.id, method: "RAZORPAY", mode: cfg.mode, status: "PENDING", amount, providerOrderId: rz.id } }),
    db.order.update({ where: { id: o.id }, data: { paymentStatus: "PENDING" } }),
  ]);
  return out(rz.id);
}
/** Marks a payment PAID exactly once. Returns false if it was already settled (duplicate delivery). */
async function settle(tx: Tx, paymentId: string, providerPaymentId: string, amountPaise: number | null, actorId: string | null) {
  const p = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
  if (p.status === "PAID") return false;
  if (amountPaise !== null && amountPaise !== toPaise(p.amount.toString())) { await audit(tx, actorId, "payment.amount_mismatch", "payment", p.id, { expected: toPaise(p.amount.toString()), got: amountPaise }); throw new HttpError(422, "Payment amount does not match the order.", "AMOUNT_MISMATCH"); }
  const claimed = await tx.payment.updateMany({ where: { id: p.id, status: { not: "PAID" } }, data: { status: "PAID", providerPaymentId, signatureVerified: true, paidAt: new Date() } });
  if (claimed.count !== 1) return false;
  await syncPaymentStatus(tx, p.orderId);
  await audit(tx, actorId, "payment.paid", "payment", p.id, { providerPaymentId });
  return true;
}
/** Browser return path: the signature proves Razorpay issued this payment for this Razorpay order. */
export async function confirmRazorpayPayment(user: SessionUser, i: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
  const cfg = razorpayConfig(); if (!cfg) throw new HttpError(503, "Online payment is not configured.", "PAYMENTS_NOT_CONFIGURED");
  if (!verifyCheckoutSignature(i.razorpay_order_id, i.razorpay_payment_id, i.razorpay_signature, cfg.keySecret)) throw new HttpError(400, "Payment verification failed.", "BAD_SIGNATURE");
  const p = await db.payment.findFirst({ where: { providerOrderId: i.razorpay_order_id, order: { userId: user.id } } });
  if (!p) throw new HttpError(404, "Payment not found.", "NOT_FOUND");
  // A valid checkout signature alone is not proof that funds were captured. Confirm the payment directly with Razorpay.
  const provider = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(i.razorpay_payment_id)}`, {
    headers: { Authorization: "Basic " + Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64") },
    cache: "no-store",
  });
  if (!provider.ok) { console.error("razorpay payment lookup failed", provider.status); throw new HttpError(502, "The payment provider could not confirm this payment. Please refresh your order and try again.", "PROVIDER_VERIFY_ERROR"); }
  const detail = await provider.json().catch(() => null) as { id?: string; order_id?: string; amount?: number; currency?: string; status?: string } | null;
  if (!detail || detail.id !== i.razorpay_payment_id || detail.order_id !== i.razorpay_order_id || detail.currency !== "INR" || !Number.isSafeInteger(detail.amount)) {
    throw new HttpError(422, "The payment details do not match this VAYRO order.", "PAYMENT_DETAILS_MISMATCH");
  }
  if (detail.status !== "captured") throw new HttpError(409, "Razorpay has not captured this payment yet. Your order will update after capture is confirmed.", "PAYMENT_NOT_CAPTURED");
  try { const changed = await db.$transaction((tx) => settle(tx, p.id, i.razorpay_payment_id, detail.amount!, user.id)); if (changed) notifyPayment(p.orderId, p.amount.toString()); return { status: "PAID", duplicate: !changed }; }
  catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { status: "PAID", duplicate: true }; throw e; }
}
/** Webhook path. Raw body is verified before anything is parsed; the event row, processing and result commit atomically. */
export async function handleRazorpayWebhook(raw: string, signature: string | null, eventIdHeader: string | null) {
  const cfg = razorpayConfig();
  if (!cfg?.webhookSecret) throw new HttpError(503, "Webhook is not configured.", "NOT_CONFIGURED");
  if (!signature || !verifyWebhookSignature(raw, signature, cfg.webhookSecret)) throw new HttpError(400, "Invalid signature.", "BAD_SIGNATURE");
  let evt: { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number } } } };
  try { evt = JSON.parse(raw); } catch { throw new HttpError(400, "Invalid payload.", "BAD_JSON"); }
  const eventId = eventIdHeader || createHash("sha256").update(raw).digest("hex");
  const st: { pay: { orderId: string; amount: string } | null } = { pay: null };
  try {
    const out = await db.$transaction(async (tx) => {
      await tx.webhookEvent.create({ data: { provider: "razorpay", eventId, payload: JSON.parse(raw) } }); // unique (provider, eventId): replays throw P2002
      const e = evt.payload?.payment?.entity;
      const p = e?.order_id ? await tx.payment.findFirst({ where: { providerOrderId: e.order_id } }) : null;
      if (p && e?.id && (evt.event === "payment.captured" || evt.event === "order.paid")) { if (await settle(tx, p.id, e.id, e.amount ?? null, null)) st.pay = { orderId: p.orderId, amount: p.amount.toString() }; }
      else if (p && evt.event === "payment.failed" && p.status !== "PAID") {
        await tx.payment.update({ where: { id: p.id }, data: { status: "FAILED" } });
        await tx.order.updateMany({ where: { id: p.orderId, paymentStatus: "PENDING" }, data: { paymentStatus: "FAILED" } });
      }
      await tx.webhookEvent.update({ where: { provider_eventId: { provider: "razorpay", eventId } }, data: { processedAt: new Date() } });
      return { received: true, duplicate: false };
    });
    if (st.pay) notifyPayment(st.pay.orderId, st.pay.amount);
    return out;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { received: true, duplicate: true };
    throw e;
  }
}
/** Staff record of money received outside the gateway (bank transfer, cash on delivery, etc.). Never exceeds the amount still due. */
export async function recordOfflinePayment(actorId: string, orderId: string, i: { method: "BANK_TRANSFER" | "MANUAL" | "COD"; amount: string; reference?: string }) {
  const r = await db.$transaction(async (tx) => {
    const o = await tx.order.findUnique({ where: { id: orderId }, select: { id: true, status: true, grandTotal: true } });
    if (!o) throw new HttpError(404, "Order not found.", "NOT_FOUND");
    if (o.status === "CANCELLED") throw new HttpError(409, "Payments cannot be recorded on a cancelled order.", "CANCELLED");
    const paid = sum((await tx.payment.findMany({ where: { orderId, status: "PAID" }, select: { amount: true } })).map((p) => p.amount.toString()));
    const due = D(o.grandTotal.toString()).minus(paid);
    if (D(i.amount).lte(0) || D(i.amount).gt(due)) throw new HttpError(422, `Amount must be between 0.01 and the ₹${s2(due)} still due.`, "BAD_AMOUNT");
    const p = await tx.payment.create({ data: { orderId, method: i.method, mode: "OFFLINE", status: "PAID", amount: i.amount, reference: i.reference, recordedById: actorId, paidAt: new Date() } });
    const s = await syncPaymentStatus(tx, orderId);
    await audit(tx, actorId, "payment.offline_recorded", "payment", p.id, { orderId, ...i });
    return { paymentId: p.id, paymentStatus: s.status, paid: s.paid };
  });
  notifyPayment(orderId, i.amount);
  return r;
}
