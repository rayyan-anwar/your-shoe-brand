import { api, authed, HttpError } from "@/lib/http"; import { cartView } from "@/lib/services/cart";
export const GET = authed("order:place", {}, async (c) => cartView(c.user));
