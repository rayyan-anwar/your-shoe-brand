import { api, authed, HttpError } from "@/lib/http"; import { cartItemSchema } from "@/lib/validation"; import { setCartItem } from "@/lib/services/cart";
export const PUT = authed("order:place", {}, async (c) => { const i = cartItemSchema.parse(await c.json()); return setCartItem(c.user, { variantId: i.variantId, variantSku: i.variantSku }, i.qty); });
