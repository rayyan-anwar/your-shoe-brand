import { api, authed, HttpError } from "@/lib/http"; import { getOrder } from "@/lib/services/orders";
export const GET = authed(true, {}, async (c) => getOrder(c.user, c.params.id));
