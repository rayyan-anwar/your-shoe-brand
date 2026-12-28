import { HttpError, authed } from "@/lib/http";
import { db } from "@/lib/db";
import { addProductImage, readFile } from "@/lib/services/media";
import { storageAvailable } from "@/lib/storage";

export const POST = authed(true, { limit: { name: "seller-img", max: 20, windowMs: 60_000 } }, async (c) => {
  if (!storageAvailable()) throw new HttpError(503, "Product photo storage is not configured. Please configure Cloudflare R2 before uploading images.", "STORAGE_NOT_CONFIGURED");
  const seller = await db.seller.findUnique({ where: { ownerUserId: c.user.id }, select: { id: true, status: true } });
  if (!seller || seller.status !== "APPROVED") throw new HttpError(403, "Only approved sellers can upload product photos.", "SELLER_NOT_APPROVED");
  const product = await db.product.findFirst({ where: { id: c.params.id, sellerId: seller.id, status: "DRAFT" }, select: { id: true } });
  if (!product) throw new HttpError(404, "Draft product not found for this seller.", "PRODUCT_NOT_FOUND");
  if (Number(c.req.headers.get("content-length") ?? 0) > 9 * 1024 * 1024) throw new HttpError(413, "Image is too large (limit 8 MB).", "TOO_LARGE");
  const form = await c.req.formData().catch(() => { throw new HttpError(400, "Upload must be multipart form data.", "BAD_FORM"); });
  return Response.json(await addProductImage(c.user.id, product.id, await readFile(form, "file"), String(form.get("alt") ?? "")), { status: 201 });
});
