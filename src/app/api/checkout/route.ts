import { api, authed, HttpError } from "@/lib/http"; import { checkoutSchema } from "@/lib/validation"; import { placeOrder } from "@/lib/services/orders";
export const POST = authed("order:place", { limit: { name: "checkout", max: 20, windowMs: 60_000 } }, async (c) => {
  const r = await placeOrder(c.user, { kind: "cart" }, checkoutSchema.parse(await c.json()), c.req.headers.get("idempotency-key") ?? "");
  return Response.json(r, { status: r.replayed ? 200 : 201 });
});
