import type { z } from "zod";
import { db } from "../db";
import { HttpError } from "../http";
import type { SessionUser } from "../auth/session";
import { isStaff } from "../rbac";
import type { quoteRequestSchema, quoteSetSchema } from "../validation";
import { audit, nextSeq, number } from "./common";
import { notifyQuoteAccepted, notifyQuoteReady, notifyQuoteRequested } from "./notify-events";

const INC = { items: { include: { variant: { select: { sku: true, size: { select: { label: true } }, color: { select: { name: true } }, product: { select: { name: true } } } } }, orderBy: { id: "asc" as const } } };
const withExpiry = <T extends { status: string; validUntil: Date | null }>(q: T): T => ((q.status === "QUOTED" || q.status === "ACCEPTED") && q.validUntil && q.validUntil < new Date() ? { ...q, status: "EXPIRED" } : q);

export async function requestQuotation(user: SessionUser, i: z.infer<typeof quoteRequestSchema>) {
  const found = await db.productVariant.findMany({ where: { product: { status: "PUBLISHED" }, OR: [{ id: { in: i.items.flatMap((x) => (x.variantId ? [x.variantId] : [])) } }, { sku: { in: i.items.flatMap((x) => (x.variantSku ? [x.variantSku] : [])) } }] }, select: { id: true, sku: true } });
  const byId = new Set(found.map((v) => v.id)), bySku = new Map(found.map((v) => [v.sku, v.id]));
  const qty = new Map<string, number>();
  for (const it of i.items) {
    const id = it.variantId ? (byId.has(it.variantId) ? it.variantId : undefined) : bySku.get(it.variantSku ?? "");
    if (!id) throw new HttpError(422, `Unknown or unavailable item: ${it.variantSku ?? it.variantId}`, "UNAVAILABLE");
    qty.set(id, (qty.get(id) ?? 0) + it.qty);
  }
  const created = await db.$transaction(async (tx) => {
    const y = new Date().getUTCFullYear();
    const q = await tx.quotation.create({ data: { number: number("QUO", y, await nextSeq(tx, `quotation:${y}`)), userId: user.id, buyerNote: i.note, items: { create: [...qty].map(([variantId, q]) => ({ variantId, qty: q })) } }, include: INC });
    await audit(tx, user.id, "quotation.request", "quotation", q.id);
    return q;
  });
  notifyQuoteRequested(created.id);
  return created;
}
export const listOwn = async (user: SessionUser) => (await db.quotation.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 })).map(withExpiry);
export const adminList = async (status: string | null) => (await db.quotation.findMany({ where: status ? { status: status as never } : {}, orderBy: { createdAt: "desc" }, take: 50, include: { user: { select: { name: true, email: true } } } })).map(withExpiry);
export async function getQuotation(user: SessionUser, id: string) {
  const q = await db.quotation.findUnique({ where: { id }, include: INC });
  if (!q || (q.userId !== user.id && !isStaff(user.role))) throw new HttpError(404, "Quotation not found.", "NOT_FOUND");
  return withExpiry(q);
}
export async function setQuote(actorId: string, id: string, i: z.infer<typeof quoteSetSchema>) {
  if (i.validUntil <= new Date()) throw new HttpError(422, "The expiry date must be in the future.", "BAD_EXPIRY");
  const r = await db.$transaction(async (tx) => {
    const q = await tx.quotation.findUnique({ where: { id }, include: { items: true } });
    if (!q) throw new HttpError(404, "Quotation not found.", "NOT_FOUND");
    if (q.status !== "REQUESTED" && q.status !== "QUOTED") throw new HttpError(409, "This quotation can no longer be edited.", "LOCKED");
    const ids = new Set(q.items.map((x) => x.id));
    if (i.items.length !== ids.size || !i.items.every((x) => ids.has(x.itemId))) throw new HttpError(422, "Provide a price for every item exactly once.", "BAD_ITEMS");
    for (const it of i.items) await tx.quotationItem.update({ where: { id: it.itemId }, data: { quotedPrice: it.quotedPrice } });
    await tx.quotation.update({ where: { id }, data: { status: "QUOTED", validUntil: i.validUntil, adminNote: i.adminNote } });
    await audit(tx, actorId, "quotation.quote", "quotation", id, i);
    return { id, status: "QUOTED" };
  });
  notifyQuoteReady(id);
  return r;
}
async function buyerDecision(user: SessionUser, id: string, to: "ACCEPTED" | "REJECTED") {
  const q = await db.quotation.findUnique({ where: { id }, select: { userId: true, status: true, validUntil: true } });
  if (!q || q.userId !== user.id) throw new HttpError(404, "Quotation not found.", "NOT_FOUND");
  if (q.status !== "QUOTED") throw new HttpError(409, "Only a quoted quotation can be accepted or declined.", "BAD_STATE");
  if (!q.validUntil || q.validUntil < new Date()) { await db.quotation.update({ where: { id }, data: { status: "EXPIRED" } }); throw new HttpError(410, "This quotation has expired.", "QUOTE_EXPIRED"); }
  const n = await db.quotation.updateMany({ where: { id, status: "QUOTED" }, data: { status: to } });
  if (n.count !== 1) throw new HttpError(409, "The quotation changed. Reload and try again.", "STALE");
  await audit(db, user.id, `quotation.${to.toLowerCase()}`, "quotation", id);
  if (to === "ACCEPTED") notifyQuoteAccepted(id);
  return { id, status: to };
}
export const acceptQuotation = (u: SessionUser, id: string) => buyerDecision(u, id, "ACCEPTED");
export const rejectQuotation = (u: SessionUser, id: string) => buyerDecision(u, id, "REJECTED");
