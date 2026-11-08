import { api, authed, HttpError } from "@/lib/http"; import { importCart } from "@/lib/services/cart";
export const POST = authed("order:place", { limit: { name: "csv", max: 20, windowMs: 60_000 } }, async (c) => {
  const text = (c.req.headers.get("content-type") ?? "").includes("text/csv") ? await c.req.text() : String(((await c.json()) as { csv?: unknown }).csv ?? "");
  return importCart(c.user, text);
});
