import { createHmac, timingSafeEqual } from "node:crypto";
export const hmacHex = (secret: string, data: string) => createHmac("sha256", secret).update(data).digest("hex");
export function safeEqualHex(a: string, b: string) {
  const x = Buffer.from(a, "utf8"), y = Buffer.from(b, "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}
/** Razorpay Checkout: HMAC_SHA256(order_id|payment_id, key_secret). */
export const verifyCheckoutSignature = (orderId: string, paymentId: string, sig: string, keySecret: string) => safeEqualHex(hmacHex(keySecret, `${orderId}|${paymentId}`), sig);
/** Webhook: HMAC_SHA256(raw request body, webhook_secret). Must be computed on the unparsed body. */
export const verifyWebhookSignature = (rawBody: string, sig: string, secret: string) => safeEqualHex(hmacHex(secret, rawBody), sig);
