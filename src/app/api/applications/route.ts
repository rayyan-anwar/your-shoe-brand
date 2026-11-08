import { api, authed, HttpError } from "@/lib/http"; import { applicationSchema } from "@/lib/validation"; import { submitApplication } from "@/lib/services/applications";
export const POST = api({ limit: { name: "apply", max: 5, windowMs: 3600_000 } }, async (c) => Response.json(await submitApplication(applicationSchema.parse(await c.json())), { status: 201 }));
