import { api, authed, HttpError } from "@/lib/http"; import { changePasswordSchema } from "@/lib/validation"; import { changePassword } from "@/lib/services/admin";
export const POST = authed(true, { limit: { name: "chpw", max: 10, windowMs: 3600_000 } }, async (c) => { const i = changePasswordSchema.parse(await c.json()); return changePassword(c.user, i.current, i.password); });
