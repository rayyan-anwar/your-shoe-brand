import { db } from "../db";
import { HttpError } from "../http";
import { hashPassword, verifyPassword } from "../auth/password";
import { createSession, type SessionUser } from "../auth/session";
import { csvCell } from "../format";
import { s2 } from "../money";
import { audit } from "./common";

const money = (v: unknown) => s2(String(v ?? 0));
const OPEN_APPS = ["PENDING", "UNDER_REVIEW", "INFO_REQUIRED"] as const;

/** Every figure is computed from the database; nothing is placeholder data. "Booked" = non-cancelled orders; "received" = verified payments. */
export async function adminOverview(lowAt = 10) {
  const [orders, pending, booked, received, distributors, apps, low, due, best, recent] = await Promise.all([
    db.order.count(), db.order.count({ where: { status: "PENDING" } }),
    db.order.aggregate({ _sum: { grandTotal: true }, where: { status: { not: "CANCELLED" } } }),
    db.payment.aggregate({ _sum: { amount: true }, where: { status: "PAID" } }),
    db.distributorProfile.count({ where: { approvedAt: { not: null }, user: { status: "ACTIVE" } } }),
    db.distributorApplication.count({ where: { status: { in: [...OPEN_APPS] } } }),
    db.$queryRaw<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM "ProductVariant" v JOIN "Product" p ON p."id" = v."productId" WHERE p."status" = 'PUBLISHED' AND v."onHand" - v."reserved" <= ${lowAt}`,
    db.$queryRaw<{ due: unknown }[]>`SELECT COALESCE(SUM(o."grandTotal" - COALESCE(p.paid, 0)), 0) AS due FROM "Order" o LEFT JOIN (SELECT "orderId", SUM("amount") AS paid FROM "Payment" WHERE "status" = 'PAID' GROUP BY "orderId") p ON p."orderId" = o."id" WHERE o."status" <> 'CANCELLED'`,
    db.$queryRaw<{ sku: string; productName: string; qty: number; revenue: unknown }[]>`SELECT oi."sku", oi."productName", SUM(oi."qty")::int AS qty, SUM(oi."lineTotal") AS revenue FROM "OrderItem" oi JOIN "Order" o ON o."id" = oi."orderId" WHERE o."status" <> 'CANCELLED' GROUP BY oi."sku", oi."productName" ORDER BY qty DESC LIMIT 5`,
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { actor: { select: { email: true } } } }),
  ]);
  return { orders, pending, booked: money(booked._sum.grandTotal), received: money(received._sum.amount), distributors, pendingApplications: apps, lowStock: low[0]?.n ?? 0, lowAt, outstanding: money(due[0]?.due), best: best.map((b) => ({ ...b, revenue: money(b.revenue) })), recent };
}
export async function salesByDay(from: Date, to: Date) {
  const rows = await db.$queryRaw<{ day: Date; orders: number; total: unknown }[]>`SELECT date_trunc('day', "placedAt" AT TIME ZONE 'Asia/Kolkata') AS day, COUNT(*)::int AS orders, SUM("grandTotal") AS total FROM "Order" WHERE "status" <> 'CANCELLED' AND "placedAt" >= ${from} AND "placedAt" < ${to} GROUP BY 1 ORDER BY 1`;
  return rows.map((r) => ({ day: new Date(r.day).toISOString().slice(0, 10), orders: r.orders, total: money(r.total) }));
}
export const listDistributors = (page: number) => db.distributorProfile.findMany({ include: { user: { select: { id: true, name: true, email: true, status: true } }, pricingGroup: { select: { name: true } } }, orderBy: { approvedAt: "desc" }, skip: (page - 1) * 25, take: 25 });
export async function getDistributorDetail(userId: string) {
  const profile = await db.distributorProfile.findUnique({ where: { userId }, include: { user: { select: { id: true, name: true, email: true, phone: true, status: true } }, pricingGroup: true } });
  if (!profile) throw new HttpError(404, "Distributor not found.", "NOT_FOUND");
  const [orders, totals] = await Promise.all([
    db.order.findMany({ where: { userId }, orderBy: { placedAt: "desc" }, take: 20, select: { id: true, orderNumber: true, status: true, paymentStatus: true, grandTotal: true, placedAt: true } }),
    db.order.aggregate({ _sum: { grandTotal: true }, _count: true, where: { userId, status: { not: "CANCELLED" } } }),
  ]);
  return { profile, orders, count: totals._count, total: money(totals._sum.grandTotal) };
}
export async function getApplication(id: string) {
  const a = await db.distributorApplication.findUnique({ where: { id }, include: { documents: true } });
  if (!a) throw new HttpError(404, "Application not found.", "NOT_FOUND");
  return a;
}
export const inventoryList = (page: number) => db.$queryRaw<{ id: string; sku: string; name: string; size: string; color: string; onHand: number; reserved: number }[]>`SELECT v."id", v."sku", p."name", s."label" AS size, c."name" AS color, v."onHand", v."reserved" FROM "ProductVariant" v JOIN "Product" p ON p."id" = v."productId" JOIN "Size" s ON s."id" = v."sizeId" JOIN "Color" c ON c."id" = v."colorId" WHERE p."status" <> 'ARCHIVED' ORDER BY (v."onHand" - v."reserved") ASC, v."sku" ASC LIMIT 50 OFFSET ${(page - 1) * 50}`;
export const auditList = (page: number) => db.auditLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * 50, take: 50, include: { actor: { select: { email: true } } } });
export const userPayments = (userId: string) => db.payment.findMany({ where: { order: { userId } }, orderBy: { createdAt: "desc" }, take: 100, include: { order: { select: { id: true, orderNumber: true } } } });
export async function creditUsed(userId: string) {
  const r = await db.order.aggregate({ _sum: { grandTotal: true }, where: { userId, paymentMethod: "CREDIT_TERMS", paymentStatus: { not: "PAID" }, status: { not: "CANCELLED" } } });
  return money(r._sum.grandTotal);
}
export async function toggleSaved(userId: string, productId: string, saved: boolean) {
  if (saved) await db.savedProduct.upsert({ where: { userId_productId: { userId, productId } }, create: { userId, productId }, update: {} });
  else await db.savedProduct.deleteMany({ where: { userId, productId } });
  return { productId, saved };
}
export const listSaved = (userId: string) => db.savedProduct.findMany({ where: { userId, product: { status: "PUBLISHED" } }, include: { product: { select: { id: true, slug: true, name: true, sku: true } } } });
export async function changePassword(user: SessionUser, current: string, next: string) {
  const u = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await verifyPassword(u.passwordHash, current))) throw new HttpError(403, "Your current password is incorrect.", "BAD_PASSWORD");
  const hash = await hashPassword(next);
  await db.$transaction(async (tx) => { await tx.user.update({ where: { id: user.id }, data: { passwordHash: hash } }); await tx.session.deleteMany({ where: { userId: user.id } }); await audit(tx, user.id, "auth.password_change", "user", user.id); });
  await createSession(user.id); // other devices are signed out; this one gets a fresh session
  return { ok: true };
}
export async function exportProductsCsv() {
  const vs = await db.productVariant.findMany({ take: 20000, orderBy: { sku: "asc" }, include: { size: true, color: true, product: { include: { category: { select: { name: true } }, tiers: { where: { groupId: null }, orderBy: { minQty: "asc" } } } } } });
  const head = ["product_sku", "variant_sku", "name", "category", "status", "size", "color", "on_hand", "reserved", "moq", "gst_rate", "default_tiers"];
  const rows = vs.map((v) => [v.product.sku, v.sku, v.product.name, v.product.category.name, v.product.status, v.size.label, v.color.name, v.onHand, v.reserved, v.product.moq, v.product.gstRate.toString(), v.product.tiers.map((t) => `${t.minQty}${t.maxQty ? "-" + t.maxQty : "+"}@${t.unitPrice.toString()}`).join(";")]);
  return [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
export const getAdminProduct = (id: string) => db.product.findUnique({ where: { id }, include: { category: { select: { name: true } }, images: { orderBy: { sortOrder: "asc" } }, variants: { include: { size: true, color: true }, orderBy: { sku: "asc" } }, tiers: { include: { group: { select: { name: true } } }, orderBy: [{ groupId: "asc" }, { minQty: "asc" }] } } });
export const orderBuyer = (userId: string) => db.user.findUnique({ where: { id: userId }, select: { name: true, email: true, phone: true } });
