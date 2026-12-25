import { api, authed, HttpError } from "@/lib/http"; import { savedSchema } from "@/lib/validation"; import { listSaved, toggleSaved } from "@/lib/services/admin";
export const GET = authed(true, {}, async (c) => listSaved(c.user.id));
export const PUT = authed(true, {}, async (c) => { const i = savedSchema.parse(await c.json()); return toggleSaved(c.user.id, i.productId, i.saved); });
