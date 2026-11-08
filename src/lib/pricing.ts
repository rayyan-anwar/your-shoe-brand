import type Decimal from "decimal.js";
import { D, r2, s2, sum } from "./money";

export type Tier = { groupId: string | null; minQty: number; maxQty: number | null; unitPrice: string };
export type Issue = { code: "MOQ_NOT_MET" | "PACK_MULTIPLE" | "OUT_OF_STOCK" | "NO_PRICE" | "INVALID_QTY" | "UNAVAILABLE"; message: string; variantId?: string; productId?: string };
export type PriceLineIn = {
  variantId: string; productId: string; sku: string; productName: string; size: string; color: string;
  qty: number; moq: number; packQty: number; gstRate: string; available: number; published: boolean;
  tiers: Tier[]; fixedUnitPrice?: string | null; // fixedUnitPrice = admin-quoted price (quotation orders)
};
export type PricedLine = PriceLineIn & { unitPrice: string; lineTotal: string };

/** Group-specific tiers replace the default tiers for that product; otherwise the default (groupId null) tiers apply. */
export function tiersForGroup(tiers: Tier[], groupId: string | null): Tier[] {
  const own = groupId ? tiers.filter((t) => t.groupId === groupId) : [];
  return [...(own.length ? own : tiers.filter((t) => t.groupId === null))].sort((a, b) => a.minQty - b.minQty);
}

export function tierPrice(tiers: Tier[], qty: number): Decimal | null {
  let best: Tier | null = null;
  for (const t of tiers) if (qty >= t.minQty && (t.maxQty === null || qty <= t.maxQty) && (!best || t.minQty > best.minQty)) best = t;
  return best ? D(best.unitPrice) : null;
}

export function applyDiscount(price: Decimal, pct?: string | null): Decimal {
  return pct && D(pct).gt(0) ? r2(price.times(D(100).minus(pct)).div(100)) : r2(price);
}

/** Returns an error message, or null when a tier set is valid (ascending, non-overlapping, price never rises with quantity). */
export function validateTierSet(tiers: { minQty: number; maxQty: number | null; unitPrice: string }[]): string | null {
  if (!tiers.length) return "At least one price tier is required.";
  const s = [...tiers].sort((a, b) => a.minQty - b.minQty);
  for (let i = 0; i < s.length; i++) {
    const t = s[i];
    if (!Number.isInteger(t.minQty) || t.minQty < 1) return "Minimum quantity must be a whole number of at least 1.";
    if (t.maxQty !== null && t.maxQty < t.minQty) return `Tier starting at ${t.minQty}: max quantity is below min quantity.`;
    if (D(t.unitPrice).lte(0)) return "Unit price must be greater than zero.";
    const n = s[i + 1];
    if (n) {
      if (t.maxQty === null) return "Only the last tier can be open-ended.";
      if (n.minQty <= t.maxQty) return `Tiers overlap at quantity ${n.minQty}.`;
      if (D(n.unitPrice).gt(t.unitPrice)) return "Unit price must not increase as quantity increases.";
    }
  }
  return null;
}

/** Server-side authority for prices. Tier and MOQ rules apply to a product's total quantity across all sizes/colours. */
export function priceLines(lines: PriceLineIn[], ctx: { groupId: string | null; discountPct?: string | null }) {
  const issues: Issue[] = [];
  const byProduct = new Map<string, number>();
  const byVariant = new Map<string, number>();
  for (const l of lines) if (Number.isInteger(l.qty) && l.qty > 0) {
    byProduct.set(l.productId, (byProduct.get(l.productId) ?? 0) + l.qty);
    byVariant.set(l.variantId, (byVariant.get(l.variantId) ?? 0) + l.qty);
  }
  const seen = new Set<string>();
  const flag = (key: string, i: Issue) => { if (!seen.has(key)) { seen.add(key); issues.push(i); } };
  const priced = lines.map((l): PricedLine => {
    const zero = { ...l, unitPrice: "0.00", lineTotal: "0.00" };
    if (!Number.isInteger(l.qty) || l.qty < 1 || l.qty > 100000) { flag(`q${l.variantId}`, { code: "INVALID_QTY", message: `${l.sku}: quantity must be a whole number between 1 and 100000.`, variantId: l.variantId }); return zero; }
    if (!l.published) { flag(`u${l.productId}`, { code: "UNAVAILABLE", message: `${l.productName} is not available.`, productId: l.productId }); return zero; }
    const total = byProduct.get(l.productId) ?? 0;
    let unit = D(0);
    if (l.fixedUnitPrice != null) unit = r2(l.fixedUnitPrice);
    else {
      if (total < l.moq) flag(`m${l.productId}`, { code: "MOQ_NOT_MET", message: `${l.productName}: minimum order is ${l.moq} pairs (you have ${total}).`, productId: l.productId });
      else {
        if (l.packQty > 1 && total % l.packQty !== 0) flag(`p${l.productId}`, { code: "PACK_MULTIPLE", message: `${l.productName}: quantity must be a multiple of ${l.packQty}.`, productId: l.productId });
        const base = tierPrice(tiersForGroup(l.tiers, ctx.groupId), total);
        if (!base) flag(`n${l.productId}`, { code: "NO_PRICE", message: `${l.productName}: no price is configured for ${total} pairs.`, productId: l.productId });
        else unit = applyDiscount(base, ctx.discountPct);
      }
    }
    if ((byVariant.get(l.variantId) ?? 0) > l.available) flag(`s${l.variantId}`, { code: "OUT_OF_STOCK", message: `${l.sku} (${l.size}, ${l.color}): only ${Math.max(l.available, 0)} available.`, variantId: l.variantId });
    return { ...l, unitPrice: s2(unit), lineTotal: s2(unit.times(l.qty)) };
  });
  return { lines: priced, issues, subtotal: s2(sum(priced.map((p) => p.lineTotal))) };
}
