import { api, authed, HttpError } from "@/lib/http"; import { z } from "zod"; import { createPricingGroup, listPricingGroups } from "@/lib/services/applications";
export const GET = authed("admin:distributors", {}, async () => listPricingGroups());
export const POST = authed("admin:distributors", {}, async (c) => { const i = z.object({ name: z.string().trim().min(2).max(80), description: z.string().max(300).optional() }).parse(await c.json()); return createPricingGroup(c.user.id, i.name, i.description); });
