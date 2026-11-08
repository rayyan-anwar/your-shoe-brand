import { api, authed, HttpError } from "@/lib/http"; import { quoteRequestSchema } from "@/lib/validation"; import { listOwn, requestQuotation } from "@/lib/services/quotations";
export const GET = authed("quote:request", {}, async (c) => listOwn(c.user));
export const POST = authed("quote:request", { limit: { name: "quote", max: 10, windowMs: 3600_000 } }, async (c) => Response.json(await requestQuotation(c.user, quoteRequestSchema.parse(await c.json())), { status: 201 }));
