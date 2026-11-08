import { api, authed, HttpError } from "@/lib/http"; import { cancelOwnOrder } from "@/lib/services/orders";
export const POST = authed(true, {}, async (c) => cancelOwnOrder(c.user, c.params.id));
