import { api, authed, HttpError } from "@/lib/http"; import { listApplications } from "@/lib/services/applications";
const query = (req: Request) => Object.fromEntries(new URL(req.url).searchParams);
export const GET = authed("admin:applications", {}, async (c) => { const q = query(c.req); return listApplications(q.status ?? null, Math.max(1, Number(q.page) || 1)); });
