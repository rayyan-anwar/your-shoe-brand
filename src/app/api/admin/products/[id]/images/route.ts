import { HttpError, authed } from "@/lib/http";
import { addProductImage, readFile } from "@/lib/services/media";
import { storageAvailable } from "@/lib/storage";
export const POST = authed("admin:catalogue", { limit: { name: "img", max: 30, windowMs: 60_000 } }, async (c) => {
  if (!storageAvailable()) throw new HttpError(503, "Product photo storage is not configured. Please configure Cloudflare R2 before uploading images.", "STORAGE_NOT_CONFIGURED");
  if (Number(c.req.headers.get("content-length") ?? 0) > 9 * 1024 * 1024) throw new HttpError(413, "Image is too large (limit 8 MB).", "TOO_LARGE");
  const form = await c.req.formData().catch(() => { throw new HttpError(400, "Upload must be multipart form data.", "BAD_FORM"); });
  return Response.json(await addProductImage(c.user.id, c.params.id, await readFile(form, "file"), String(form.get("alt") ?? "")), { status: 201 });
});
