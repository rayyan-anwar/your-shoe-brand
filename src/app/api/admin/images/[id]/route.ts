import { authed } from "@/lib/http";
import { deleteImage, imagePatchSchema, updateImage } from "@/lib/services/media";
export const PATCH = authed("admin:catalogue", {}, async (c) => updateImage(c.user.id, c.params.id, imagePatchSchema.parse(await c.json())));
export const DELETE = authed("admin:catalogue", {}, async (c) => deleteImage(c.user.id, c.params.id));
