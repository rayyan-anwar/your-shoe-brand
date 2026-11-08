import { api, authed, HttpError } from "@/lib/http"; import { resetSchema } from "@/lib/validation"; import { resetPassword } from "@/lib/services/auth";
export const POST = api({ limit: { name: "reset", max: 10, windowMs: 3600_000 } }, async (c) => { await resetPassword(resetSchema.parse(await c.json())); return { ok: true }; });
