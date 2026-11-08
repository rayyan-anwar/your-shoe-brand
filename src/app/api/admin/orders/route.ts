import { api, authed, HttpError } from "@/lib/http"; import { adminListOrders } from "@/lib/services/orders";
const query = (req: Request) => Object.fromEntries(new URL(req.url).searchParams);
export const GET = authed("admin:orders", {}, async (c) => { const q = query(c.req); return adminListOrders((q.status as never) ?? null, Math.max(1, Number(q.page) || 1)); });
