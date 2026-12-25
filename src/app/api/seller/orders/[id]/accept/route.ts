import { authed } from "@/lib/http";
import { acceptSellerOrder } from "@/lib/services/seller-orders";

export const POST = authed(true, {}, async (c) => acceptSellerOrder(c.user, c.params.id));
