import { api, authed, HttpError } from "@/lib/http"; import { registerSchema } from "@/lib/validation"; import { registerUser } from "@/lib/services/auth";
export const POST = api({ limit: { name: "register", max: 10, windowMs: 3600_000 } }, async (c) => registerUser(registerSchema.parse(await c.json())));
