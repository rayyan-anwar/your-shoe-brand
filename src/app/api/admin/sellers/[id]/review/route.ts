import { authed } from "@/lib/http";
import { sellerReviewSchema } from "@/lib/validation";
import { reviewSeller } from "@/lib/services/seller-review";

export const POST = authed("admin:applications", {}, async (c, ctx) => {
  const { id } = await ctx.params;
  return reviewSeller(c.user, id, sellerReviewSchema.parse(await c.json()));
});
