import { api, authed, HttpError } from "@/lib/http"; import { savedSchema } from "@/lib/validation"; import { listSaved, toggleSaved } from "@/lib/services/admin";
export const GET = authed("wholesale:view", {}, async (c) => listSaved(c.user.id));
export const PUT = authed("wholesale:view", {}, async (c) => { const i = savedSchema.parse(await c.json()); return toggleSaved(c.user.id, i.productId, i.saved); });
