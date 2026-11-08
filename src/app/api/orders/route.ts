import { api, authed, HttpError } from "@/lib/http"; import { listOwnOrders } from "@/lib/services/orders";
const query = (req: Request) => Object.fromEntries(new URL(req.url).searchParams);
export const GET = authed(true, {}, async (c) => listOwnOrders(c.user, Math.max(1, Number(query(c.req).page) || 1)));
