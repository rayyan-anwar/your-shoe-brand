import { api, authed, HttpError } from "@/lib/http"; import { razorpayVerifySchema } from "@/lib/validation"; import { confirmRazorpayPayment } from "@/lib/services/payments";
export const POST = authed(true, { limit: { name: "payverify", max: 30, windowMs: 60_000 } }, async (c) => confirmRazorpayPayment(c.user, razorpayVerifySchema.parse(await c.json())));
