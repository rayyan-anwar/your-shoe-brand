import type { Prisma } from "@prisma/client";
import type { PriceLineIn } from "../pricing";
export const variantInclude = { size: true, color: true, product: { include: { tiers: true } } } satisfies Prisma.ProductVariantInclude;
export type VariantFull = Prisma.ProductVariantGetPayload<{ include: typeof variantInclude }>;
export const toLine = (v: VariantFull, qty: number, fixed?: string | null): PriceLineIn => ({
  variantId: v.id, productId: v.productId, sku: v.sku, productName: v.product.name, size: v.size.label, color: v.color.name, qty,
  moq: v.product.moq, packQty: v.product.packQty, gstRate: v.product.gstRate.toString(), available: v.onHand - v.reserved,
  published: v.product.status === "PUBLISHED",
  tiers: v.product.tiers.map((t) => ({ groupId: t.groupId, minQty: t.minQty, maxQty: t.maxQty, unitPrice: t.unitPrice.toString() })),
  fixedUnitPrice: fixed ?? null,
});
