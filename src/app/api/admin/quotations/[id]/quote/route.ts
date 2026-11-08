import { api, authed, HttpError } from "@/lib/http"; import { quoteSetSchema } from "@/lib/validation"; import { setQuote } from "@/lib/services/quotations";
export const POST = authed("admin:quotes", {}, async (c) => setQuote(c.user.id, c.params.id, quoteSetSchema.parse(await c.json())));
