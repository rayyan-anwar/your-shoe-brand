import { parseCsv } from "./csv";
export type Tier = { minQty: number; maxQty: number | null; unitPrice: string };
/** "12-49@350;50-199@320;200+@290" -> tiers (the same format the CSV export writes). Returns null if malformed. */
export function parseTierSpec(spec: string): Tier[] | null {
  const out: Tier[] = [];
  for (const part of spec.split(";").map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:-(\d+)|(\+))@(\d+(?:\.\d{1,2})?)$/); if (!m) return null;
    out.push({ minQty: Number(m[1]), maxQty: m[3] ? null : Number(m[2]), unitPrice: m[4] });
  }
  return out;
}
export type ImportedProduct = { line: number; categoryName: string; input: Record<string, unknown> };
const REQUIRED = ["product_sku", "name", "category", "description", "moq", "gst_rate", "size", "color"];
/** One row per variant; rows with the same product_sku form one product. Product-level columns are read from the first row and must not conflict. */
export function parseProductCsv(text: string, maxRows = 2000) {
  const errors: { line: number; message: string }[] = []; const data = parseCsv(text);
  if (!data.length) return { products: [], errors: [{ line: 1, message: "The file is empty." }] };
  const head = data[0].map((h) => h.trim().toLowerCase()); const ix = (n: string) => head.indexOf(n);
  const missing = REQUIRED.filter((c) => ix(c) < 0); if (missing.length) return { products: [], errors: [{ line: 1, message: `Missing columns: ${missing.join(", ")}` }] };
  if (data.length - 1 > maxRows) return { products: [], errors: [{ line: 1, message: `A file can have at most ${maxRows} rows.` }] };
  const cell = (r: string[], n: string) => (ix(n) >= 0 ? (r[ix(n)] ?? "").trim() : "");
  const groups = new Map<string, ImportedProduct>(); const seen = new Set<string>();
  data.slice(1).forEach((r, n) => {
    const line = n + 2, sku = cell(r, "product_sku"); if (!sku) return void errors.push({ line, message: "product_sku is required." });
    const size = cell(r, "size"), color = cell(r, "color"); if (!size || !color) return void errors.push({ line, message: "size and color are required." });
    const key = `${sku}|${size.toLowerCase()}|${color.toLowerCase()}`; if (seen.has(key)) return void errors.push({ line, message: `Duplicate variant ${size}/${color} for ${sku}.` }); seen.add(key);
    const onHand = cell(r, "on_hand") === "" ? 0 : Number(cell(r, "on_hand")); if (!Number.isInteger(onHand) || onHand < 0) return void errors.push({ line, message: "on_hand must be a whole number of 0 or more." });
    const variant = { size, color, onHand };
    const g = groups.get(sku);
    if (g) { const first = g.input as { name: string }; if (cell(r, "name") !== first.name) errors.push({ line, message: `name differs from the first row of ${sku}.` }); (g.input.variants as unknown[]).push(variant); return; }
    const tiersRaw = cell(r, "tiers"), tiers = tiersRaw ? parseTierSpec(tiersRaw) : [];
    if (tiers === null) errors.push({ line, message: `tiers "${tiersRaw}" is not in the form 12-49@350;50-199@320;200+@290.` });
    const num = (n: string) => (cell(r, n) === "" ? undefined : Number(cell(r, n)));
    groups.set(sku, { line, categoryName: cell(r, "category"), input: { sku, name: cell(r, "name"), description: cell(r, "description"), moq: Number(cell(r, "moq")), packQty: num("pack_qty") ?? 1, gstRate: cell(r, "gst_rate"), brand: cell(r, "brand"), material: cell(r, "material"), soleMaterial: cell(r, "sole_material"), hsnCode: cell(r, "hsn_code"), status: (cell(r, "status") || "DRAFT").toUpperCase(), variants: [variant], tiers: tiers ?? [] } });
  });
  return { products: [...groups.values()], errors };
}
