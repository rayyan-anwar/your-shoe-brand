import { api, authed, HttpError } from "@/lib/http"; import { distributorUpdateSchema } from "@/lib/validation"; import { updateDistributor } from "@/lib/services/applications";
export const PATCH = authed("admin:distributors", {}, async (c) => updateDistributor(c.user.id, c.params.id, distributorUpdateSchema.parse(await c.json())));
