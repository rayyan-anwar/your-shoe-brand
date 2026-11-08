import { api, authed, HttpError } from "@/lib/http"; import { applicationStatusSchema } from "@/lib/validation"; import { applicationStatus } from "@/lib/services/applications";
export const POST = api({ limit: { name: "appstatus", max: 20, windowMs: 3600_000 } }, async (c) => { const i = applicationStatusSchema.parse(await c.json()); return applicationStatus(i.reference, i.email); });
