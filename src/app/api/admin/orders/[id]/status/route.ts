import { api, authed, HttpError } from "@/lib/http"; import { statusChangeSchema } from "@/lib/validation"; import { changeOrderStatus } from "@/lib/services/orders";
export const POST = authed("admin:orders", {}, async (c) => changeOrderStatus(c.user.id, c.params.id, statusChangeSchema.parse(await c.json())));
