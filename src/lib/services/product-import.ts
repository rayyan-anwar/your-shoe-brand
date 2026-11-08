import { z } from "zod";
import { db } from "../db";
import { HttpError } from "../http";
import { parseProductCsv } from "../product-csv";
import { validateTierSet } from "../pricing";
import { productSchema } from "../validation";
import { createProduct } from "./catalogue";
export const importSchema = z.object({ csv: z.string().min(10).max(1_000_000), dryRun: z.boolean().default(true) });
/** New products only: existing SKUs are reported, never overwritten. Everything is validated before anything is created. */
export async function importProducts(actorId: string, csv: string, dryRun: boolean) {
  const { products, errors } = parseProductCsv(csv); const errs = [...errors];
  const cats = new Map((await db.category.findMany({ select: { id: true, name: true } })).map((c) => [c.name.toLowerCase(), c.id]));
  const existing = new Set((await db.product.findMany({ where: { sku: { in: products.map((p) => String(p.input.sku)) } }, select: { sku: true } })).map((p) => p.sku));
  const valid: z.infer<typeof productSchema>[] = [];
  for (const p of products) {
    const sku = String(p.input.sku); if (existing.has(sku)) { errs.push({ line: p.line, message: `${sku} already exists; edit it in the admin instead.` }); continue; }
    const categoryId = cats.get(p.categoryName.toLowerCase()); if (!categoryId) { errs.push({ line: p.line, message: `Unknown category "${p.categoryName}". Create it first.` }); continue; }
    const r = productSchema.safeParse({ ...p.input, categoryId }); if (!r.success) { errs.push({ line: p.line, message: `${sku}: ${r.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}` }); continue; }
    const tm = r.data.tiers.length ? validateTierSet(r.data.tiers) : null; if (tm) { errs.push({ line: p.line, message: `${sku}: ${tm}` }); continue; }
    if (r.data.status === "PUBLISHED" && !r.data.tiers.length) { errs.push({ line: p.line, message: `${sku}: add at least one price tier before publishing.` }); continue; }
    valid.push(r.data);
  }
  if (errs.length) throw new HttpError(422, `${errs.length} problem${errs.length === 1 ? "" : "s"} found, nothing imported. ${errs.slice(0, 5).map((e) => `Line ${e.line}: ${e.message}`).join(" ")}`, "IMPORT_ERRORS", errs);
  const variants = valid.reduce((n, p) => n + p.variants.length, 0);
  if (dryRun) return { dryRun: true, created: 0, wouldCreate: valid.length, variants, message: `Dry run OK: ${valid.length} products and ${variants} variants would be created. Untick "dry run" to import.` };
  let created = 0; for (const p of valid) { await createProduct(actorId, p); created++; }
  return { dryRun: false, created, variants, message: `Imported ${created} products and ${variants} variants.` };
}
