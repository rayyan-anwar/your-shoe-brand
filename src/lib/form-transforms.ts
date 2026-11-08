// Pure helpers that turn plain form text into the JSON the API expects. The server re-validates everything.
type Body = Record<string, unknown>;
const lines = (v: unknown) => String(v ?? "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const parts = (l: string) => l.split(",").map((s) => s.trim());
export const parseTiers = (t: unknown) => lines(t).map((l) => { const [min, max, price] = parts(l); return { minQty: Number(min), maxQty: max ? Number(max) : null, unitPrice: price ?? "" }; });
export const parseVariants = (t: unknown) => lines(t).map((l) => { const [size, color, onHand] = parts(l); return { size: size ?? "", color: color ?? "", onHand: onHand ? Number(onHand) : 0 }; });
export const TRANSFORMS: Record<string, (b: Body) => Body> = {
  product: (b) => ({ ...b, variants: parseVariants(b.variants), tiers: parseTiers(b.tiers) }),
  tiers: (b) => ({ groupId: b.groupId ?? null, tiers: parseTiers(b.tiers) }),
  statusChange: ({ carrier, trackingNumber, trackingUrl, ...rest }) => (carrier ? { ...rest, shipment: { carrier, ...(trackingNumber ? { trackingNumber } : {}), ...(trackingUrl ? { trackingUrl } : {}) } } : rest),
  quoteRequest: (b) => ({ note: b.note, items: lines(b.items).map((l) => { const [sku, qty] = parts(l); return { variantSku: sku, qty: Number(qty) }; }) }),
  quote: (b) => ({ validUntil: b.validUntil ? `${b.validUntil}T23:59:59+05:30` : "", adminNote: b.adminNote, items: Object.entries(b).filter(([k]) => k.startsWith("price_")).map(([k, v]) => ({ itemId: k.slice(6), quotedPrice: String(v) })) }),
};
