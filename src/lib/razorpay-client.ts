"use client";
type Rzp = new (o: Record<string, unknown>) => { open(): void; on(e: string, f: () => void): void };
const post = async (url: string, body?: unknown) => { const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d?.error?.message ?? "Payment could not be started."); return d; };
function loadScript() {
  return new Promise<void>((ok, bad) => { if ((window as unknown as { Razorpay?: Rzp }).Razorpay) return ok(); const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = () => ok(); s.onerror = () => bad(new Error("Could not load the payment window.")); document.head.appendChild(s); });
}
/** The server creates the Razorpay order with the stored amount; the browser only opens the widget and relays the signed result for server verification. */
export async function payWithRazorpay(orderId: string, onDone: (ok: boolean, message?: string) => void) {
  try {
    const o = await post(`/api/orders/${orderId}/pay`); await loadScript();
    const Z = (window as unknown as { Razorpay: Rzp }).Razorpay;
    const rz = new Z({ key: o.keyId, order_id: o.razorpayOrderId, amount: o.amountPaise, currency: o.currency, name: "VAYRO", theme: { color: "#d1b477" }, modal: { ondismiss: () => onDone(false, "Payment window closed before completion.") }, description: `Order ${o.orderNumber}${o.mode === "TEST" ? " (TEST MODE)" : ""}`,
      handler: async (r: Record<string, string>) => { try { await post("/api/payments/razorpay/verify", { razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature }); onDone(true); } catch (e) { onDone(false, (e as Error).message); } } });
    rz.on("payment.failed", () => onDone(false, "The payment failed. You can try again.")); rz.open();
  } catch (e) { onDone(false, (e as Error).message); }
}
