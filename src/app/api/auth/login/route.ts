import { api, authed, HttpError } from "@/lib/http"; import { loginSchema } from "@/lib/validation"; import { login } from "@/lib/services/auth";
export const POST = api({ limit: { name: "login", max: 10, windowMs: 15 * 60_000 } }, async (c) => login(loginSchema.parse(await c.json())));
