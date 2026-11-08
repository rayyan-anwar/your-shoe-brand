import { db } from "../db";
import { HttpError } from "../http";
import { isApprovedDistributor, type SessionUser } from "../auth/session";
import { priceLines } from "../pricing";
import { parseBulkOrderCsv } from "../csv";
import { toLine, variantInclude } from "./lines";

const need = (u: SessionUser) => { if (!isApprovedDistributor(u)) throw new HttpError(403, "Only approved distributors can order at wholesale prices. You can request a quotation instead.", "NOT_DISTRIBUTOR"); };
export async function cartView(user: SessionUser) {
  const items = await db.cartItem.findMany({ where: { cart: { userId: user.id } }, include: { variant: { include: variantInclude } }, orderBy: { id: "asc" } });
  const r = priceLines(items.map((i) => toLine(i.variant, i.qty)), { groupId: user.distributor?.pricingGroupId ?? null, discountPct: user.distributor?.discountPct });
  return { items: r.lines.map((l) => ({ variantId: l.variantId, sku: l.sku, productName: l.productName, size: l.size, color: l.color, qty: l.qty, unitPrice: l.unitPrice, lineTotal: l.lineTotal })), issues: r.issues, subtotal: r.subtotal };
}
export async function setCartItem(user: SessionUser, ref: { variantId?: string; variantSku?: string }, qty: number) {
  need(user);
  const v = await db.productVariant.findFirst({ where: ref.variantId ? { id: ref.variantId } : { sku: ref.variantSku ?? "" }, select: { id: true, product: { select: { status: true } } } });
  if (!v || v.product.status !== "PUBLISHED") throw new HttpError(404, "That item is not available.", "NOT_FOUND");
  const variantId = v.id;
  if (qty === 0) await db.cartItem.deleteMany({ where: { cart: { userId: user.id }, variantId } });
  else {
    const cart = await db.cart.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {} });
    if ((await db.cartItem.count({ where: { cartId: cart.id } })) >= 200) throw new HttpError(422, "A cart can hold at most 200 lines.", "CART_FULL");
    await db.cartItem.upsert({ where: { cartId_variantId: { cartId: cart.id, variantId } }, create: { cartId: cart.id, variantId, qty }, update: { qty } });
  }
  return cartView(user);
}
/** Bulk CSV import is all-or-nothing: any bad row means nothing is added. */
export async function importCart(user: SessionUser, text: string) {
  need(user);
  if (text.length > 200_000) throw new HttpError(413, "File is too large (limit 200 KB).", "TOO_LARGE");
  const { rows, errors } = parseBulkOrderCsv(text);
  if (errors.length) return { imported: 0, errors };
  const bySku = rows.filter((r) => r.variantSku), byCombo = rows.filter((r) => !r.variantSku);
  const found = await db.productVariant.findMany({
    where: { product: { status: "PUBLISHED" }, OR: [...(bySku.length ? [{ sku: { in: bySku.map((r) => r.variantSku!) } }] : []), ...byCombo.map((r) => ({ product: { sku: r.sku! }, size: { label: r.size! }, color: { name: { equals: r.color!, mode: "insensitive" as const } } }))] },
    select: { id: true, sku: true, size: { select: { label: true } }, color: { select: { name: true } }, product: { select: { sku: true } } },
  });
  const bySkuMap = new Map(found.map((v) => [v.sku, v.id])), byComboMap = new Map(found.map((v) => [`${v.product.sku}|${v.size.label}|${v.color.name.toLowerCase()}`, v.id]));
  const need2 = new Map<string, number>(); const errs: { line: number; message: string }[] = [];
  for (const r of rows) {
    const id = r.variantSku ? bySkuMap.get(r.variantSku) : byComboMap.get(`${r.sku}|${r.size}|${r.color!.toLowerCase()}`);
    if (!id) errs.push({ line: r.line, message: "No available product matches this row." }); else need2.set(id, (need2.get(id) ?? 0) + r.qty);
  }
  if (errs.length) return { imported: 0, errors: errs };
  await db.$transaction(async (tx) => {
    const cart = await tx.cart.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {} });
    for (const [variantId, qty] of need2) await tx.cartItem.upsert({ where: { cartId_variantId: { cartId: cart.id, variantId } }, create: { cartId: cart.id, variantId, qty }, update: { qty: { increment: qty } } });
  });
  return { imported: need2.size, errors: [], cart: await cartView(user) };
}
