import { api, authed, HttpError } from "@/lib/http"; import { handleRazorpayWebhook } from "@/lib/services/payments";
// Server-to-server: no cookies/Origin, so CSRF is off; authenticity comes from the HMAC signature over the raw body.
export const POST = api({ csrf: false }, async (c) => handleRazorpayWebhook(await c.req.text(), c.req.headers.get("x-razorpay-signature"), c.req.headers.get("x-razorpay-event-id")));
