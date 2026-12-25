import { authed } from "@/lib/http";
import { sellerApplicationSchema } from "@/lib/validation";
import { applyAsSeller } from "@/lib/services/sellers";

export const POST = authed(true, {}, async (c) => applyAsSeller(c.user, sellerApplicationSchema.parse(await c.json())));
