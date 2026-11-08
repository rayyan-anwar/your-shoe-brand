import { api, authed, HttpError } from "@/lib/http"; import { startRazorpayPayment } from "@/lib/services/payments";
export const POST = authed(true, { limit: { name: "pay", max: 20, windowMs: 60_000 } }, async (c) => startRazorpayPayment(c.user, c.params.id));
