import { api, authed, HttpError } from "@/lib/http"; import { stockSchema } from "@/lib/validation"; import { adjustStock } from "@/lib/services/catalogue";
export const POST = authed("admin:stock", {}, async (c) => adjustStock(c.user.id, c.params.id, stockSchema.parse(await c.json())));
