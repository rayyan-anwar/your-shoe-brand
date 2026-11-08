import { api, authed, HttpError } from "@/lib/http"; import { checkoutSchema } from "@/lib/validation"; import { previewOrder } from "@/lib/services/orders";
export const POST = authed("order:place", {}, async (c) => previewOrder(c.user, { kind: "cart" }, checkoutSchema.parse(await c.json())));
