import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "../db";
import { HttpError } from "../http";
import { slugify } from "../format";
import { applyDiscount, tiersForGroup, validateTierSet } from "../pricing";
import { D, s2 } from "../money";
import type { SessionUser } from "../auth/session";
import type { categorySchema, productPatchSchema, productSchema, sellerProductSchema, stockSchema, tierSchema } from "../validation";
import { audit, safeRevalidate } from "./common";
import { cached, invalidateCatalogueCache } from "../cache/redis";

export const listQuery = z.object({
  q: z.string().trim().max(80).optional(), category: z.string().max(80).optional(), size: z.string().max(10).optional(), color: z.string().max(40).optional(),
  brand: z.string().trim().max(80).optional(), sellerId: z.string().trim().max(80).optional(), material: z.string().trim().max(80).optional(), productType: z.string().trim().max(80).optional(),
  inStock: z.enum(["1"]).optional(), priceMin: z.preprocess((v) => v === "" || v === undefined ? undefined : Number(v), z.number().min(0).optional()), priceMax: z.preprocess((v) => v === "" || v === undefined ? undefined : Number(v), z.number().min(0).optional()), sort: z.enum(["newest", "name", "price-asc", "price-desc"]).default("newest"),
  page: z.coerce.number().int().min(1).max(500).default(1), pageSize: z.coerce.number().int().min(1).max(48).default(24),
});
type Q = z.infer<typeof listQuery>;
const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });
// Public catalogue visibility is default-deny for third-party inventory:
// first-party legacy products (sellerId = null) remain visible, while seller-owned
// products require an approved seller even when the caller does not filter by seller.
const approvedSellerOrFirstParty: Prisma.ProductWhereInput = {
  OR: [{ sellerId: null }, { seller: { is: { status: "APPROVED" } } }],
};
const where = (p: Q): Prisma.ProductWhereInput => ({
  status: "PUBLISHED",
  AND: [approvedSellerOrFirstParty],
  ...(p.q ? { OR: [{ name: contains(p.q) }, { sku: contains(p.q) }, { description: contains(p.q) }] } : {}),
  ...(p.brand ? { brand: contains(p.brand) } : {}),
  ...(p.sellerId ? { sellerId: p.sellerId, seller: { is: { status: "APPROVED" } } } : {}),
  ...(p.material ? { material: contains(p.material) } : {}),
  ...(p.productType ? { productType: contains(p.productType) } : {}),
  ...(p.category ? { category: { slug: p.category } } : {}),
  ...(p.priceMin !== undefined || p.priceMax !== undefined ? { srp: { ...(p.priceMin !== undefined ? { gte: p.priceMin } : {}), ...(p.priceMax !== undefined ? { lte: p.priceMax } : {}) } } : {}),
  ...(p.size || p.color || p.inStock ? { variants: { some: { ...(p.size ? { size: { label: p.size } } : {}), ...(p.color ? { color: { name: p.color } } : {}), ...(p.inStock ? { onHand: { gt: 0 } } : {}) } } } : {}),
});
const card = { id: true, slug: true, name: true, sku: true, brand: true, srp: true, material: true, productType: true, moq: true, category: { select: { name: true, slug: true } }, seller: { select: { code: true, displayName: true, status: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true, width: true, height: true, baseKey: true, widths: true } }, variants: { select: { onHand: true, reserved: true } } } satisfies Prisma.ProductSelect;

/** Public retail listing: exposes the seller-entered SRP, never private wholesale tiers or stock counts. */
export async function publicProducts(p: Q) {
  return cached(`products:${JSON.stringify(p)}`, 60, async () => {
    const w = where(p);
    // These are independent read-only queries. Let the pool schedule them separately
    // instead of binding concurrent statements to one transaction client.
    const [total, rows] = await Promise.all([
      db.product.count({ where: w }),
      db.product.findMany({ where: w, select: card, orderBy: p.sort === "name" ? { name: "asc" } : p.sort === "price-asc" ? { srp: "asc" } : p.sort === "price-desc" ? { srp: "desc" } : { createdAt: "desc" }, skip: (p.page - 1) * p.pageSize, take: p.pageSize }),
    ]);
    return { page: p.page, pageSize: p.pageSize, total, items: rows.map(({ images, variants, ...r }) => ({ ...r, srp: r.srp?.toString() ?? null, image: images[0] ?? null, inStock: variants.some((v) => v.onHand - v.reserved > 0) })) };
  });
}
export async function publicProduct(slug: string) {
  return cached(`product:${slug}`, 180, async () => {
  const r = await db.product.findFirst({ where: { slug, status: "PUBLISHED", AND: [approvedSellerOrFirstParty] }, include: { category: { select: { name: true, slug: true } }, seller: { select: { code: true, displayName: true, status: true } }, images: { orderBy: { sortOrder: "asc" } }, variants: { include: { size: true, color: true } } } });
  if (!r) throw new HttpError(404, "Product not found.", "NOT_FOUND");
  const { variants, tiers: _t, ...rest } = r as typeof r & { tiers?: unknown };
  return { id: rest.id, slug: rest.slug, sku: rest.sku, name: rest.name, description: rest.description, brand: rest.brand, srp: rest.srp?.toString() ?? null, material: rest.material, soleMaterial: rest.soleMaterial, productType: rest.productType, countryOfOrigin: rest.countryOfOrigin, moq: rest.moq, packQty: rest.packQty, dispatchDays: rest.dispatchDays, specs: rest.specs, seoTitle: rest.seoTitle, seoDescription: rest.seoDescription, category: rest.category, seller: rest.seller?.status === "APPROVED" ? { code: rest.seller.code, displayName: rest.seller.displayName } : null, images: rest.images.map(({ url, alt, width, height, baseKey, widths }) => ({ url, alt, width, height, baseKey, widths })),
    sizes: [...new Map(variants.map((v) => [v.size.label, v.size.sortOrder])).entries()].sort((a, b) => a[1] - b[1]).map((e) => e[0]), colors: [...new Set(variants.map((v) => v.color.name))],
    availability: variants.map((v) => ({ id: v.id, sku: v.sku, size: v.size.label, color: v.color.name, available: Math.max(v.onHand - v.reserved, 0), inStock: v.onHand - v.reserved > 0 })) };
  });
}
export const categories = () => cached("categories", 300, () => db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, slug: true, name: true, parentId: true, description: true } }));

const effective = (user: SessionUser, tiers: { groupId: string | null; minQty: number; maxQty: number | null; unitPrice: Prisma.Decimal }[]) =>
  tiersForGroup(tiers.map((t) => ({ groupId: t.groupId, minQty: t.minQty, maxQty: t.maxQty, unitPrice: t.unitPrice.toString() })), user.distributor?.pricingGroupId ?? null)
    .map((t) => ({ minQty: t.minQty, maxQty: t.maxQty, unitPrice: s2(applyDiscount(D(t.unitPrice), user.distributor?.discountPct)) }));
const wholesaleSelect = { ...card, variants: { select: { id: true, sku: true, onHand: true, reserved: true, size: { select: { label: true } }, color: { select: { name: true } } } }, tiers: true, packQty: true } satisfies Prisma.ProductSelect;
/** Wholesale view (callers must hold wholesale:view). Prices are the caller's own group tiers with their discount applied. */
export async function wholesaleProducts(user: SessionUser, p: Q) {
  const w = where(p);
  // Read-only count and list can use separate pooled connections safely.
  const [total, rows] = await Promise.all([
    db.product.count({ where: w }),
    db.product.findMany({ where: w, select: wholesaleSelect, orderBy: p.sort === "name" ? { name: "asc" } : { createdAt: "desc" }, skip: (p.page - 1) * p.pageSize, take: p.pageSize }),
  ]);
  return { page: p.page, pageSize: p.pageSize, total, items: rows.map(({ images, variants, tiers, ...r }) => ({ ...r, image: images[0] ?? null, tiers: effective(user, tiers), variants: variants.map((v) => ({ id: v.id, sku: v.sku, size: v.size.label, color: v.color.name, available: Math.max(v.onHand - v.reserved, 0) })) })) };
}

async function createVariantsBatch(
  tx: Prisma.TransactionClient,
  productId: string,
  variants: { size: string; color: string; onHand: number }[],
  skuPrefix: string,
  actorId: string,
  note: string,
) {
  const sizeLabels = [...new Set(variants.map((v) => v.size))];
  const colorNames = [...new Set(variants.map((v) => v.color))];
  // Interactive Prisma transactions use one PostgreSQL client; keep queries sequential.
  await tx.size.createMany({ data: sizeLabels.map((label) => ({ label, sortOrder: Number(label) || 0 })), skipDuplicates: true });
  await tx.color.createMany({ data: colorNames.map((name) => ({ name })), skipDuplicates: true });
  const sizes = await tx.size.findMany({ where: { label: { in: sizeLabels } }, select: { id: true, label: true } });
  const colors = await tx.color.findMany({ where: { name: { in: colorNames } }, select: { id: true, name: true } });
  const sizeIds = new Map(sizes.map((s) => [s.label, s.id]));
  const colorIds = new Map(colors.map((v) => [v.name, v.id]));
  const rows = variants.map((v) => ({
    productId,
    sizeId: sizeIds.get(v.size)!,
    colorId: colorIds.get(v.color)!,
    sku: `${skuPrefix}-${v.size}-${v.color.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase()}`.replace(/\s/g, ""),
    onHand: v.onHand,
  }));
  await tx.productVariant.createMany({ data: rows });
  const inserted = await tx.productVariant.findMany({
    where: { productId, sku: { in: rows.map((v) => v.sku) } },
    select: { id: true, onHand: true },
  });
  const movements = inserted.filter((v) => v.onHand > 0).map((v) => ({
    variantId: v.id, delta: v.onHand, reason: "RECEIPT" as const, actorId, note,
  }));
  if (movements.length) await tx.inventoryMovement.createMany({ data: movements });
}

// ---------- admin ----------
export async function createCategory(actorId: string, i: z.infer<typeof categorySchema>) {
  const c = await db.category.create({ data: { name: i.name, slug: slugify(i.slug ?? i.name), description: i.description, parentId: i.parentId, seoTitle: i.seoTitle, seoDescription: i.seoDescription } });
  await audit(db, actorId, "category.create", "category", c.id); await invalidateCatalogueCache(); return c;
}
export async function createProduct(actorId: string, i: z.infer<typeof productSchema>) {
  const keys = i.variants.map((v) => `${v.size.toLowerCase()}|${v.color.toLowerCase()}`);
  if (new Set(keys).size !== keys.length) throw new HttpError(422, "Each size and colour combination can appear only once.", "DUPLICATE_VARIANT");
  if (i.tiers.length) { const m = validateTierSet(i.tiers); if (m) throw new HttpError(422, m, "BAD_TIERS"); }
  if (i.status === "PUBLISHED" && !i.tiers.length) throw new HttpError(422, "Add at least one wholesale price tier before publishing.", "NEEDS_TIERS");
  return db.$transaction(async (tx) => {
    const { variants, tiers, ...base } = i;
    const p = await tx.product.create({ data: { ...base, slug: slugify(`${i.name} ${i.sku}`), gstRate: i.gstRate, specs: i.specs, publishedAt: i.status === "PUBLISHED" ? new Date() : null } });
    await createVariantsBatch(tx, p.id, variants, i.sku, actorId, "Opening stock");
    if (tiers.length) await tx.priceTier.createMany({ data: tiers.map((t) => ({ productId: p.id, groupId: null, ...t })) });
    await audit(tx, actorId, "product.create", "product", p.id, { sku: i.sku });
    return { id: p.id, slug: p.slug };
  }).then(async (r) => { await invalidateCatalogueCache(); safeRevalidate("/products", "/sitemap.xml"); return r; });
}
export async function updateProduct(actorId: string, id: string, patch: z.infer<typeof productPatchSchema>) {
  return db.$transaction(async (tx) => {
    if (patch.status === "PUBLISHED" && !(await tx.priceTier.count({ where: { productId: id, groupId: null } }))) throw new HttpError(422, "Add at least one default wholesale price tier before publishing.", "NEEDS_TIERS");
    const p = await tx.product.update({ where: { id }, data: { ...patch, ...(patch.status === "PUBLISHED" ? { publishedAt: new Date() } : {}) } }); // slug and SKU never change here
    await audit(tx, actorId, "product.update", "product", id, patch);
    return { id: p.id, slug: p.slug, status: p.status };
  }).then(async (r) => { await invalidateCatalogueCache(); safeRevalidate("/products", `/products/${r.slug}`, "/sitemap.xml"); return r; });
}
export async function setTiers(actorId: string, productId: string, groupId: string | null, tiers: z.infer<typeof tierSchema>[]) {
  const m = validateTierSet(tiers); if (m) throw new HttpError(422, m, "BAD_TIERS");
  return db.$transaction(async (tx) => {
    await tx.priceTier.deleteMany({ where: { productId, groupId } });
    await tx.priceTier.createMany({ data: tiers.map((t) => ({ productId, groupId, ...t })) });
    await audit(tx, actorId, "pricing.set_tiers", "product", productId, { groupId, tiers });
    return { ok: true, count: tiers.length };
  });
}
export async function adjustStock(actorId: string, variantId: string, i: z.infer<typeof stockSchema>) {
  const result = await db.$transaction(async (tx) => {
    const n = await tx.$executeRaw`UPDATE "ProductVariant" SET "onHand" = "onHand" + ${i.delta} WHERE "id" = ${variantId} AND "onHand" + ${i.delta} >= "reserved"`;
    if (n !== 1) throw new HttpError(409, "Stock cannot drop below the quantity already reserved for orders (or the variant does not exist).", "STOCK_CONFLICT");
    await tx.inventoryMovement.create({ data: { variantId, delta: i.delta, reason: i.reason, actorId, note: i.note } });
    await audit(tx, actorId, "stock.adjust", "variant", variantId, i);
    const v = await tx.productVariant.findUniqueOrThrow({ where: { id: variantId }, select: { onHand: true, reserved: true } });
    return { onHand: v.onHand, reserved: v.reserved };
  });
  await invalidateCatalogueCache();
  return result;
}
export const adminProducts = (q: string | undefined, page: number) => db.product.findMany({ where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}, include: { category: { select: { name: true } }, seller: { select: { code: true, displayName: true, status: true } }, variants: { select: { id: true, sku: true, onHand: true, reserved: true } }, tiers: true }, orderBy: { updatedAt: "desc" }, skip: (page - 1) * 25, take: 25 });

export async function categoryPage(slug: string, page: number) {
  const c = await db.category.findUnique({ where: { slug }, select: { name: true, slug: true, description: true, seoTitle: true, seoDescription: true } });
  if (!c) throw new HttpError(404, "Category not found.", "NOT_FOUND");
  return { category: c, products: await publicProducts(listQuery.parse({ category: slug, page })) };
}
export async function relatedProducts(categorySlug: string, excludeSlug: string) {
  const r = await publicProducts(listQuery.parse({ category: categorySlug, pageSize: 5 })); return r.items.filter((i) => i.slug !== excludeSlug).slice(0, 4);
}


/** Seller-submitted products are always private drafts until an R-Alpha administrator publishes them. */
export async function createSellerProduct(user: SessionUser, i: z.infer<typeof sellerProductSchema>) {
  const seller = await db.seller.findUnique({ where: { ownerUserId: user.id }, select: { id: true, status: true, code: true } });
  if (!seller || seller.status !== "APPROVED") throw new HttpError(403, "Only an approved VAYRO seller can submit products.", "SELLER_NOT_APPROVED");
  const keys = i.variants.map((v) => `${v.size.toLowerCase()}|${v.color.toLowerCase()}`);
  if (new Set(keys).size !== keys.length) throw new HttpError(422, "Each size and colour combination can appear only once.", "DUPLICATE_VARIANT");
  if (i.tiers.length) { const m = validateTierSet(i.tiers); if (m) throw new HttpError(422, m, "BAD_TIERS"); }
  return db.$transaction(async (tx) => {
    const { variants, tiers, ...base } = i;
    const p = await tx.product.create({ data: { ...base, slug: slugify(`${i.name} ${i.sku}`), sellerId: seller.id, status: "DRAFT", publishedAt: null } });
    await createVariantsBatch(tx, p.id, variants, i.sku, user.id, "Seller-submitted opening stock; pending R-Alpha review");
    if (tiers.length) await tx.priceTier.createMany({ data: tiers.map((t) => ({ productId: p.id, groupId: null, ...t })) });
    await audit(tx, user.id, "seller.product_submitted", "product", p.id, { sellerId: seller.id, sellerCode: seller.code });
    return { id: p.id, slug: p.slug, status: p.status };
  }).then((r) => { safeRevalidate("/products", "/seller", "/seller/products"); return r; });
}
