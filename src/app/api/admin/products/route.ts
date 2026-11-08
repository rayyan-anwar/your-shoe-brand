import { api, authed, HttpError } from "@/lib/http"; import { productSchema } from "@/lib/validation"; import { adminProducts, createProduct } from "@/lib/services/catalogue";
const query = (req: Request) => Object.fromEntries(new URL(req.url).searchParams);
export const GET = authed("admin:catalogue", {}, async (c) => { const q = query(c.req); return adminProducts(q.q, Math.max(1, Number(q.page) || 1)); });
export const POST = authed("admin:catalogue", {}, async (c) => Response.json(await createProduct(c.user.id, productSchema.parse(await c.json())), { status: 201 }));
