import { authed } from "@/lib/http";
import { sellerReviewSchema } from "@/lib/validation";
import { reviewSeller } from "@/lib/services/seller-review";

export const POST = authed("admin:applications", {}, async (c) => reviewSeller(c.user, c.params.id, sellerReviewSchema.parse(await c.json())));
