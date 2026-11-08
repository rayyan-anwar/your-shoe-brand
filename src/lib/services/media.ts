import { createHash } from "node:crypto";
import { z } from "zod";
import { db } from "../db";
import { HttpError } from "../http";
import { processProductImage } from "../images";
import { storage } from "../storage";
import { safeFilename, sniffDoc } from "../uploads";
import { audit, safeRevalidate } from "./common";
export const altSchema = z.string().trim().min(3, "Describe the image in a few words").max(200);
export const imagePatchSchema = z.object({ alt: altSchema.optional(), sortOrder: z.number().int().min(0).max(99).optional() }).refine((v) => v.alt !== undefined || v.sortOrder !== undefined, "Nothing to change");
export async function readFile(form: FormData, field: string) {
  const f = form.get(field); if (!(f instanceof File) || f.size === 0) throw new HttpError(422, "Choose a file to upload.", "NO_FILE");
  return f;
}
export async function addProductImage(actorId: string, productId: string, file: File, alt: string) {
  const a = altSchema.safeParse(alt); if (!a.success) throw new HttpError(422, a.error.issues[0].message, "BAD_ALT", { fields: { alt: a.error.issues[0].message } });
  const product = await db.product.findUnique({ where: { id: productId }, select: { id: true, slug: true } }); if (!product) throw new HttpError(404, "Product not found.", "NOT_FOUND");
  if (file.size > 8 * 1024 * 1024 + 1024) throw new HttpError(413, "Image is too large (limit 8 MB).", "TOO_LARGE");
  const out = await processProductImage(Buffer.from(await file.arrayBuffer()));
  const baseKey = `products/${productId}/${out.hash}`;
  if (await db.productImage.count({ where: { productId, baseKey } })) throw new HttpError(409, "This image is already on the product.", "DUPLICATE_IMAGE");
  const keys = [...out.files.map((f) => `${baseKey}-${f.name}`), `private/originals/${productId}/${out.hash}-${out.original.name}`];
  try {
    await Promise.all([...out.files.map((f) => storage.put(`${baseKey}-${f.name}`, f.data)), storage.put(keys[keys.length - 1], out.original.data)]);
    const n = await db.productImage.count({ where: { productId } });
    const row = await db.productImage.create({ data: { productId, url: `/media/${baseKey}-fb.jpg`, alt: a.data, baseKey, widths: out.widths, width: out.width, height: out.height, sortOrder: n } });
    await audit(db, actorId, "image.add", "product", productId, { imageId: row.id }); safeRevalidate(`/products/${product.slug}`);
    return { id: row.id, url: row.url, widths: out.widths, width: out.width, height: out.height };
  } catch (e) { await Promise.all(keys.map((k) => storage.remove(k).catch(() => undefined))); throw e; }
}
export async function updateImage(actorId: string, id: string, p: z.infer<typeof imagePatchSchema>) {
  const r = await db.productImage.update({ where: { id }, data: p, include: { product: { select: { slug: true } } } }); await audit(db, actorId, "image.update", "image", id, p); safeRevalidate(`/products/${r.product.slug}`); return { id: r.id, alt: r.alt, sortOrder: r.sortOrder };
}
export async function deleteImage(actorId: string, id: string) {
  const r = await db.productImage.findUnique({ where: { id }, include: { product: { select: { slug: true } } } }); if (!r) throw new HttpError(404, "Image not found.", "NOT_FOUND");
  await db.productImage.delete({ where: { id } });
  const hash = r.baseKey.split("/").pop()!; const names = [...r.widths.flatMap((w) => [`${w}.webp`, `${w}.avif`]), "fb.jpg"];
  await Promise.all([...names.map((n) => storage.remove(`${r.baseKey}-${n}`)), ...["jpg", "png", "webp"].map((x) => storage.remove(`private/originals/${r.productId}/${hash}-orig.${x}`))]);
  await audit(db, actorId, "image.delete", "image", id); safeRevalidate(`/products/${r.product.slug}`); return { ok: true };
}
const OPEN = ["PENDING", "UNDER_REVIEW", "INFO_REQUIRED"] as const;
/** Optional supporting documents. The applicant proves ownership with reference + email. Files are private: only staff can download them. No virus scanning is performed. */
export async function addApplicationDocument(reference: string, email: string, file: File) {
  const app = await db.distributorApplication.findFirst({ where: { reference, email: email.toLowerCase(), status: { in: [...OPEN] } }, select: { id: true } });
  if (!app) throw new HttpError(404, "No open application matches that reference and email.", "NOT_FOUND");
  if (file.size > 5 * 1024 * 1024) throw new HttpError(413, "Each file must be 5 MB or smaller.", "TOO_LARGE");
  if ((await db.applicationDocument.count({ where: { applicationId: app.id } })) >= 5) throw new HttpError(422, "You can attach at most 5 documents.", "TOO_MANY");
  const buf = Buffer.from(await file.arrayBuffer()); const kind = sniffDoc(buf); if (!kind) throw new HttpError(415, "Only PDF, JPEG or PNG files are accepted.", "BAD_TYPE");
  const key = `private/applications/${app.id}/${createHash("sha256").update(buf).digest("hex").slice(0, 20)}.${kind}`;
  await storage.put(key, buf);
  const row = await db.applicationDocument.create({ data: { applicationId: app.id, storageKey: key, filename: safeFilename(file.name), mime: kind === "pdf" ? "application/pdf" : kind === "png" ? "image/png" : "image/jpeg", sizeBytes: buf.length } });
  return { id: row.id, filename: row.filename };
}
export async function getApplicationDocument(applicationId: string, docId: string) {
  const d = await db.applicationDocument.findFirst({ where: { id: docId, applicationId } }); if (!d) throw new HttpError(404, "Document not found.", "NOT_FOUND");
  const data = await storage.get(d.storageKey); if (!data) throw new HttpError(404, "Document not found.", "NOT_FOUND"); return { data, mime: d.mime, filename: d.filename };
}
