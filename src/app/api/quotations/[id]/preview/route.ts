import { api, authed, HttpError } from "@/lib/http"; import { checkoutSchema } from "@/lib/validation"; import { previewOrder } from "@/lib/services/orders";
export const POST = authed("quote:request", {}, async (c) => previewOrder(c.user, { kind: "quotation", quotationId: c.params.id }, checkoutSchema.parse(await c.json())));
