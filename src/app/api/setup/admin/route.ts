import { api, authed, HttpError } from "@/lib/http"; import { setupAdminSchema } from "@/lib/validation"; import { setupFirstAdmin } from "@/lib/services/auth";
export const POST = api({ limit: { name: "setup", max: 5, windowMs: 3600_000 } }, async (c) => setupFirstAdmin(setupAdminSchema.parse(await c.json())));
