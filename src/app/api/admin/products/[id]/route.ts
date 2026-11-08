import { api, authed, HttpError } from "@/lib/http"; import { productPatchSchema } from "@/lib/validation"; import { updateProduct } from "@/lib/services/catalogue";
export const PATCH = authed("admin:catalogue", {}, async (c) => updateProduct(c.user.id, c.params.id, productPatchSchema.parse(await c.json())));
