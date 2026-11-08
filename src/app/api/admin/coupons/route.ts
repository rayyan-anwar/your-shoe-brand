import { api, authed, HttpError } from "@/lib/http"; import { couponSchema, createCoupon, listCoupons } from "@/lib/services/settings";
export const GET = authed("admin:settings", {}, async () => listCoupons());
export const POST = authed("admin:settings", {}, async (c) => Response.json(await createCoupon(c.user.id, couponSchema.parse(await c.json())), { status: 201 }));
