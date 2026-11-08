import { api, authed, HttpError } from "@/lib/http"; import { tiersBody } from "@/lib/validation"; import { setTiers } from "@/lib/services/catalogue";
export const PUT = authed("admin:catalogue", {}, async (c) => { const i = tiersBody.parse(await c.json()); return setTiers(c.user.id, c.params.id, i.groupId, i.tiers); });
