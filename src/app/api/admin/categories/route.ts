import { api, authed, HttpError } from "@/lib/http"; import { categorySchema } from "@/lib/validation"; import { createCategory } from "@/lib/services/catalogue";
export const POST = authed("admin:catalogue", {}, async (c) => Response.json(await createCategory(c.user.id, categorySchema.parse(await c.json())), { status: 201 }));
