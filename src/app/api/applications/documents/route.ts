import { HttpError, api } from "@/lib/http";
import { docUploadSchema } from "@/lib/validation";
import { addApplicationDocument, readFile } from "@/lib/services/media";
export const POST = api({ limit: { name: "appdoc", max: 15, windowMs: 3600_000 } }, async (c) => {
  if (Number(c.req.headers.get("content-length") ?? 0) > 6 * 1024 * 1024) throw new HttpError(413, "Each file must be 5 MB or smaller.", "TOO_LARGE");
  const form = await c.req.formData().catch(() => { throw new HttpError(400, "Upload must be multipart form data.", "BAD_FORM"); });
  const i = docUploadSchema.parse({ reference: form.get("reference"), email: form.get("email") });
  return Response.json(await addApplicationDocument(i.reference, i.email, await readFile(form, "file")), { status: 201 });
});
