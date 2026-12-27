import { authed } from "@/lib/http";
import { sellerProductSchema } from "@/lib/validation";
import { createSellerProduct } from "@/lib/services/catalogue";

export const POST = authed(true, { limit: { name: "seller-products", max: 20, windowMs: 60_000 } }, async (c) =>
  Response.json(await createSellerProduct(c.user, sellerProductSchema.parse(await c.json())), { status: 201 })
);
