import { api, authed, HttpError } from "@/lib/http"; import { adminList } from "@/lib/services/quotations";
const query = (req: Request) => Object.fromEntries(new URL(req.url).searchParams);
export const GET = authed("admin:quotes", {}, async (c) => adminList(query(c.req).status ?? null));
