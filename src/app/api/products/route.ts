import { api, authed, HttpError } from "@/lib/http"; import { listQuery, publicProducts } from "@/lib/services/catalogue";
const query = (req: Request) => Object.fromEntries(new URL(req.url).searchParams);
export const GET = api({ limit: { name: "products", max: 120, windowMs: 60_000 } }, async (c) => publicProducts(listQuery.parse(query(c.req))));
