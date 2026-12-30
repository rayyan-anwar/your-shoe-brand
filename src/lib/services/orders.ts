import type { z } from "zod";
import { Prisma, type OrderStatus } from "@prisma/client";
import { asJson, db, type Tx } from "../db";
import { HttpError } from "../http";
import { isApprovedDistributor, type SessionUser } from "../auth/session";
import { isStaff } from "../rbac";
import { priceLines } from "../pricing";
import { D, s2, sum } from "../money";
import { assembleTotals, couponDiscount, placeOfSupply } from "../tax";
import { buyerCanCancel, canTransition } from "../order-state";
import { fiscalYear, pad } from "../format";
import type { InvoiceSnapshot } from "../invoice-render";
import { renderInvoiceHtml } from "../invoice-render";
import { renderInvoicePdf } from "../invoice-pdf";
import type { checkoutSchema, offlinePaymentSchema, statusChangeSchema } from "../validation";
import { audit, fmtAddress, getSetting, nextSeq, number } from "./common";
import { toLine, variantInclude } from "./lines";
import { razorpayConfig } from "./payments";
import { requireBusiness } from "./settings";
import { notifyOrderPlaced, notifyOrderStatus } from "./notify-events";

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type OrderSource = { kind: "cart" } | { kind: "quotation"; quotationId: string };
export const ORDER_INCLUDE = {
  items: {
    include: {
      variant: {
        include: {
          product: {
            select: {
              sellerId: true,
              seller: { select: { displayName: true } },
            },
          },
        },
      },
    },
  },
  history: { orderBy: { createdAt: "asc" } },
  payments: {
    select: {
      id: true,
      method: true,
      mode: true,
      status: true,
      amount: true,
      reference: true,
      paidAt: true,
    },
  },
  shipments: true,
  invoice: { select: { id: true, invoiceNumber: true, issuedAt: true } },
} satisfies Prisma.OrderInclude;

async function loadLines(tx: Tx, user: SessionUser, src: OrderSource) {
  if (src.kind === "cart") {
    const items = await tx.cartItem.findMany({ where: { cart: { userId: user.id } }, include: { variant: { include: variantInclude } }, orderBy: { id: "asc" } });
    return items.map((i) => (isApprovedDistributor(user) ? toLine(i.variant, i.qty) : { ...toLine(i.variant, i.qty, i.variant.product.srp?.toString() ?? null), tiers: [] }));
  }
  const q = await tx.quotation.findUnique({ where: { id: src.quotationId }, include: { items: { include: { variant: { include: variantInclude } }, orderBy: { id: "asc" } } } });
  if (!q || q.userId !== user.id) throw new HttpError(404, "Quotation not found.", "NOT_FOUND");
  if (q.status !== "ACCEPTED") throw new HttpError(409, "Only an accepted quotation can be converted to an order.", "NOT_ACCEPTED");
  if (!q.validUntil || q.validUntil < new Date()) throw new HttpError(410, "This quotation has expired. Please request a new one.", "QUOTE_EXPIRED");
  return q.items.map((i) => { if (i.quotedPrice == null) throw new HttpError(409, "Quotation has unpriced items.", "UNPRICED"); return toLine(i.variant, i.qty, i.quotedPrice.toString()); });
}
/** Single source of truth for order money: prices, MOQ, stock, coupon, shipping and GST are all computed here, server-side. */
export async function computeOrder(tx: Tx, user: SessionUser, src: OrderSource, i: CheckoutInput) {
  const lines = await loadLines(tx, user, src);
  if (!lines.length) throw new HttpError(422, "Your cart is empty.", "EMPTY_CART");
  const priced = priceLines(lines, src.kind === "cart" ? { groupId: user.distributor?.pricingGroupId ?? null, discountPct: user.distributor?.discountPct } : { groupId: null });
  let coupon: { id: string; discount: string } | null = null;
  if (i.couponCode) {
    const c = await tx.coupon.findUnique({ where: { code: i.couponCode.toUpperCase() } }), now = new Date();
    if (!c || !c.active || (c.startsAt && c.startsAt > now) || (c.endsAt && c.endsAt < now) || (c.maxUses != null && c.usedCount >= c.maxUses)) throw new HttpError(422, "That coupon code is not valid.", "BAD_COUPON");
    if (c.minOrder && D(priced.subtotal).lt(c.minOrder.toString())) throw new HttpError(422, `This coupon needs an order of at least ₹${s2(c.minOrder.toString())}.`, "COUPON_MIN");
    coupon = { id: c.id, discount: couponDiscount(c.type, c.value.toString(), priced.subtotal) };
  }
  // Transaction-scoped queries share one PostgreSQL client and must not overlap.
  const business = await requireBusiness(tx);
  const shipping = await getSetting(tx, "shipping");
  const buyerState = placeOfSupply(i.gstin ?? user.distributor?.gstin, i.shippingAddress.state);
  const totals = assembleTotals({ lines: priced.lines.map((l) => ({ lineTotal: l.lineTotal, gstRate: l.gstRate })), couponDiscount: coupon?.discount ?? "0", shipping, sellerState: business.stateCode, buyerState });
  return { priced, totals, coupon, buyerState };
}
export const previewOrder = async (user: SessionUser, src: OrderSource, i: CheckoutInput) => { const r = await computeOrder(db, user, src, i); const lines = r.priced.lines.map((l, n) => ({ sku: l.sku, productName: l.productName, size: l.size, color: l.color, qty: l.qty, unitPrice: l.unitPrice, lineTotal: l.lineTotal, ...r.totals.lines[n] }));
  const { lines: _l, ...totals } = r.totals; return { lines, issues: r.priced.issues, ...totals, placeOfSupply: r.buyerState }; };

export async function placeOrder(user: SessionUser, src: OrderSource, input: CheckoutInput, key: string) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(key)) throw new HttpError(400, "An Idempotency-Key header of 16–64 characters is required.", "IDEMPOTENCY_KEY");
  const find = () => db.order.findUnique({ where: { idempotencyKey: key }, include: ORDER_INCLUDE });
  const replay = async () => { const o = await find(); if (!o) return null; if (o.userId !== user.id) throw new HttpError(409, "That idempotency key is already in use.", "KEY_IN_USE"); return { order: o, replayed: true }; };
  const prior = await replay(); if (prior) return prior;
  const payments = await getSetting(db, "payments");
  const allowed = { RAZORPAY: payments.razorpay && !!razorpayConfig(), BANK_TRANSFER: payments.bankTransfer, COD: payments.cod, CREDIT_TERMS: payments.creditTerms && !!user.distributor?.creditEnabled }[input.paymentMethod];
  if (!allowed) throw new HttpError(422, "That payment method is not available for this order.", "PAYMENT_METHOD_UNAVAILABLE");
  try {
    const order = await db.$transaction(async (tx) => {
      const { priced, totals, coupon, buyerState } = await computeOrder(tx, user, src, input);
      if (priced.issues.length) throw new HttpError(422, "Some items need attention before you can order.", "ORDER_ISSUES", priced.issues);
      if (input.paymentMethod === "CREDIT_TERMS") {
        const limit = user.distributor?.creditLimit;
        if (!limit) throw new HttpError(403, "Credit terms are not enabled for your account.", "NO_CREDIT");
        const out = await tx.order.aggregate({ _sum: { grandTotal: true }, where: { userId: user.id, paymentMethod: "CREDIT_TERMS", paymentStatus: { not: "PAID" }, status: { not: "CANCELLED" } } });
        if (D(out._sum.grandTotal?.toString() ?? 0).plus(totals.grandTotal).gt(limit)) throw new HttpError(422, "This order would exceed your approved credit limit.", "CREDIT_LIMIT");
      }
      const qty = new Map<string, number>();
      for (const l of priced.lines) qty.set(l.variantId, (qty.get(l.variantId) ?? 0) + l.qty);
      for (const [variantId, q] of [...qty].sort((a, b) => a[0].localeCompare(b[0]))) { // fixed lock order avoids deadlocks
        const n = await tx.$executeRaw`UPDATE "ProductVariant" SET "reserved" = "reserved" + ${q} WHERE "id" = ${variantId} AND "onHand" - "reserved" >= ${q}`;
        if (n !== 1) throw new HttpError(409, "Stock changed while you were checking out. Please review your cart.", "OUT_OF_STOCK");
      }
      if (coupon) {
        const n = await tx.$executeRaw`UPDATE "Coupon" SET "usedCount" = "usedCount" + 1 WHERE "id" = ${coupon.id} AND ("maxUses" IS NULL OR "usedCount" < "maxUses")`;
        if (n !== 1) throw new HttpError(422, "That coupon has been fully used.", "COUPON_EXHAUSTED");
      }
      const year = new Date().getUTCFullYear();
      const o = await tx.order.create({
        data: {
          orderNumber: number("ORD", year, await nextSeq(tx, `order:${year}`)), idempotencyKey: key, userId: user.id, couponId: coupon?.id, quotationId: src.kind === "quotation" ? src.quotationId : undefined,
          paymentMethod: input.paymentMethod, subtotal: totals.subtotal, discountTotal: totals.discountTotal, shippingTotal: totals.shippingTotal, shippingTax: totals.shippingTax, taxTotal: totals.taxTotal, grandTotal: totals.grandTotal,
          gstin: input.gstin ?? user.distributor?.gstin, placeOfSupply: buyerState, billingAddress: asJson(input.billingAddress ?? input.shippingAddress), shippingAddress: asJson(input.shippingAddress), notes: input.notes,
          items: { create: priced.lines.map((l, n) => ({ variantId: l.variantId, sku: l.sku, productName: l.productName, size: l.size, color: l.color, qty: l.qty, unitPrice: l.unitPrice, taxRate: l.gstRate, discount: totals.lines[n].discount, taxAmount: totals.lines[n].tax, cgst: totals.lines[n].cgst, sgst: totals.lines[n].sgst, igst: totals.lines[n].igst, lineTotal: l.lineTotal })) },
          history: { create: { from: null, to: "PENDING", actorId: user.id, note: "Order placed" } },
        }, include: ORDER_INCLUDE,
      });
      // For RESERVE/RELEASE rows `delta` is the change in reserved quantity; for receipts, sales and adjustments it is the change in on-hand stock.
      await tx.inventoryMovement.createMany({ data: [...qty].map(([variantId, q]) => ({ variantId, delta: q, reason: "RESERVE" as const, orderId: o.id, actorId: user.id })) });
      if (src.kind === "quotation") { const n = await tx.quotation.updateMany({ where: { id: src.quotationId, status: "ACCEPTED" }, data: { status: "CONVERTED" } }); if (n.count !== 1) throw new HttpError(409, "Quotation was already converted.", "ALREADY_CONVERTED"); }
      else await tx.cartItem.deleteMany({ where: { cart: { userId: user.id } } });
      await audit(tx, user.id, "order.placed", "order", o.id, { orderNumber: o.orderNumber, total: totals.grandTotal });
      return o;
    });
    notifyOrderPlaced(order.id);
    return { order, replayed: false };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") { const again = await replay(); if (again) return again; } // concurrent double-submit with the same key
    throw e;
  }
}

// ---------- reading ----------
export async function getOrder(user: SessionUser, id: string) {
  const o = await db.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
  if (!o || (o.userId !== user.id && !isStaff(user.role))) throw new HttpError(404, "Order not found.", "NOT_FOUND");
  return o;
}
export const listOwnOrders = (user: SessionUser, page: number) => db.order.findMany({ where: { userId: user.id }, orderBy: { placedAt: "desc" }, skip: (page - 1) * 20, take: 20, select: { id: true, orderNumber: true, status: true, paymentStatus: true, grandTotal: true, placedAt: true } });
export const adminListOrders = (status: OrderStatus | null, page: number) => db.order.findMany({ where: status ? { status } : {}, orderBy: { placedAt: "desc" }, skip: (page - 1) * 25, take: 25, include: { user: { select: { name: true, email: true } } } });

// ---------- status changes ----------
async function transition(tx: Tx, orderId: string, to: OrderStatus, actorId: string, p: { note?: string; shipment?: z.infer<typeof statusChangeSchema>["shipment"] }) {
  const o = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!o) throw new HttpError(404, "Order not found.", "NOT_FOUND");
  if (!canTransition(o.status, to)) throw new HttpError(409, `An order that is ${o.status.toLowerCase()} cannot be marked ${to.toLowerCase()}.`, "INVALID_TRANSITION");
  const alreadyBooked = to === "SHIPPED" ? await tx.shipment.count({ where: { orderId } }) : 0;
  if (to === "SHIPPED" && !p.shipment && alreadyBooked === 0) throw new HttpError(422, "Book a courier pickup or add manual shipment details before marking the order as shipped.", "SHIPMENT_REQUIRED");
  const cas = await tx.order.updateMany({ where: { id: o.id, status: o.status }, data: { status: to } }); // compare-and-swap: concurrent changes lose
  if (cas.count !== 1) throw new HttpError(409, "The order changed while you were updating it. Reload and try again.", "STALE");
  const qty = new Map<string, number>();
  for (const it of o.items) if (it.variantId) qty.set(it.variantId, (qty.get(it.variantId) ?? 0) + it.qty);
  const ids = [...qty].sort((a, b) => a[0].localeCompare(b[0]));
  if (to === "SHIPPED") {
    const bookedShipments = await tx.shipment.findMany({ where: { orderId } });
    if (bookedShipments.length) await tx.shipment.updateMany({ where: { orderId }, data: { shippedAt: new Date(), shipmentStatus: "IN_TRANSIT" } });
    else await tx.shipment.create({ data: { orderId, pickupGroupKey: "VAYRO", carrier: p.shipment!.carrier, trackingNumber: p.shipment!.trackingNumber, trackingUrl: p.shipment!.trackingUrl, shippedAt: new Date(), shipmentStatus: "IN_TRANSIT" } });
    for (const [id, q] of ids) {
      const n = await tx.$executeRaw`UPDATE "ProductVariant" SET "onHand" = "onHand" - ${q}, "reserved" = "reserved" - ${q} WHERE "id" = ${id} AND "reserved" >= ${q} AND "onHand" >= ${q}`;
      if (n !== 1) throw new HttpError(409, "Stock records do not match this order. Check inventory before shipping.", "INVENTORY_MISMATCH");
      await tx.inventoryMovement.create({ data: { variantId: id, delta: -q, reason: "SALE", orderId, actorId } });
    }
  } else if (to === "DELIVERED") await tx.shipment.updateMany({ where: { orderId, deliveredAt: null }, data: { deliveredAt: new Date(), shipmentStatus: "DELIVERED" } });
  else if (to === "CANCELLED") {
    for (const [id, q] of ids) {
      await tx.$executeRaw`UPDATE "ProductVariant" SET "reserved" = "reserved" - ${q} WHERE "id" = ${id} AND "reserved" >= ${q}`;
      await tx.inventoryMovement.create({ data: { variantId: id, delta: -q, reason: "RELEASE", orderId, actorId } });
    }
    if (o.couponId) await tx.$executeRaw`UPDATE "Coupon" SET "usedCount" = GREATEST("usedCount" - 1, 0) WHERE "id" = ${o.couponId}`;
  }
  await tx.orderStatusHistory.create({ data: { orderId, from: o.status, to, actorId, note: p.note } });
  await audit(tx, actorId, `order.${to.toLowerCase()}`, "order", orderId, { from: o.status });
  return { status: to, refundRequired: to === "CANCELLED" && o.paymentStatus === "PAID" };
}
export async function changeOrderStatus(actorId: string, id: string, i: z.infer<typeof statusChangeSchema>) { const r = await db.$transaction((tx) => transition(tx, id, i.to, actorId, i)); notifyOrderStatus(id, i.to); return r; }
export async function cancelOwnOrder(user: SessionUser, id: string) {
  const r = await db.$transaction(async (tx) => {
    const o = await tx.order.findUnique({ where: { id }, select: { userId: true, status: true, paymentStatus: true } });
    if (!o || o.userId !== user.id) throw new HttpError(404, "Order not found.", "NOT_FOUND");
    if (!buyerCanCancel(o.status, o.paymentStatus)) throw new HttpError(409, "This order can no longer be cancelled online. Please contact sales.", "NOT_CANCELLABLE");
    return transition(tx, id, "CANCELLED", user.id, { note: "Cancelled by buyer" });
  });
  notifyOrderStatus(id, "CANCELLED");
  return r;
}

// ---------- invoices ----------
export async function generateInvoice(actorId: string, orderId: string) {
  return db.$transaction(async (tx) => {
    const existing = await tx.invoice.findUnique({ where: { orderId } });
    if (existing) return { invoiceNumber: existing.invoiceNumber, created: false };
    const o = await tx.order.findUnique({ where: { id: orderId }, include: { items: true, user: { select: { name: true } } } });
    if (!o) throw new HttpError(404, "Order not found.", "NOT_FOUND");
    if (o.status === "PENDING" || o.status === "CANCELLED") throw new HttpError(409, "Confirm the order before generating an invoice.", "NOT_INVOICEABLE");
    const b = await requireBusiness(tx);
    const now = new Date(), fy = fiscalYear(now);
    const invoiceNumber = `INV/${fy}/${pad(await nextSeq(tx, `invoice:${fy}`))}`;
    const buyerName = (o.billingAddress as { name?: string }).name ?? o.user.name;
    const snap: InvoiceSnapshot = {
      invoiceNumber, issuedAt: now.toISOString(), orderNumber: o.orderNumber, draft: b.invoiceDraft, placeOfSupply: o.placeOfSupply,
      seller: { legalName: b.legalName, gstin: b.gstin, address: b.address, stateCode: b.stateCode, email: b.email, phone: b.phone },
      buyer: { name: buyerName, businessName: buyerName, gstin: o.gstin, billingAddress: fmtAddress(o.billingAddress), shippingAddress: fmtAddress(o.shippingAddress) },
      lines: o.items.map((l) => ({ sku: l.sku, name: l.productName, size: l.size, color: l.color, qty: l.qty, unitPrice: s2(l.unitPrice.toString()), discount: s2(l.discount.toString()), taxable: s2(D(l.lineTotal.toString()).minus(l.discount.toString())), taxRate: l.taxRate.toString(), cgst: s2(l.cgst.toString()), sgst: s2(l.sgst.toString()), igst: s2(l.igst.toString()), total: s2(D(l.lineTotal.toString()).minus(l.discount.toString()).plus(l.taxAmount.toString())) })),
      totals: { subtotal: s2(o.subtotal.toString()), discount: s2(o.discountTotal.toString()), shipping: s2(o.shippingTotal.toString()), shippingTax: s2(o.shippingTax.toString()), tax: s2(o.taxTotal.toString()), grand: s2(o.grandTotal.toString()) },
    };
    await tx.invoice.create({ data: { invoiceNumber, orderId, subtotal: o.subtotal, taxTotal: o.taxTotal, total: o.grandTotal, snapshot: asJson(snap), issuedAt: now } });
    await audit(tx, actorId, "invoice.generate", "order", orderId, { invoiceNumber });
    return { invoiceNumber, created: true };
  });
}
async function loadInvoice(user: SessionUser, orderId: string) {
  const inv = await db.invoice.findUnique({ where: { orderId }, include: { order: { select: { userId: true } } } });
  if (!inv || (inv.order.userId !== user.id && !isStaff(user.role))) throw new HttpError(404, "Invoice not found.", "NOT_FOUND");
  return inv;
}
export async function invoiceHtml(user: SessionUser, orderId: string) { return renderInvoiceHtml((await loadInvoice(user, orderId)).snapshot as unknown as InvoiceSnapshot); }
export async function invoicePdf(user: SessionUser, orderId: string) { const inv = await loadInvoice(user, orderId); return { data: await renderInvoicePdf(inv.snapshot as unknown as InvoiceSnapshot), name: `${inv.invoiceNumber.replace(/[^\w-]+/g, "-")}.pdf` }; }
export type OfflinePaymentInput = z.infer<typeof offlinePaymentSchema>;
void sum;
