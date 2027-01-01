"use client";
import { useRef, useState } from "react";
import { payWithRazorpay } from "@/lib/razorpay-client";
type Addr = { name: string; line1: string; line2: string; city: string; state: string; pin: string; phone: string };
type SavedAddress = Addr & { id: string; label: string; isDefault: boolean };
const blank: Addr = { name: "", line1: "", line2: "", city: "", state: "", pin: "", phone: "" };
const inr = (v: string) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(v));
type Preview = { lines: { sku: string; qty: number; unitPrice: string; lineTotal: string; tax: string }[]; issues: { message: string }[]; subtotal: string; discountTotal: string; shippingTotal: string; taxTotal: string; grandTotal: string; placeOfSupply: string | null };
export default function Checkout({ quotationId, methods, gstin, addresses = [] }: { quotationId?: string; methods: { value: string; label: string }[]; gstin: string; addresses?: SavedAddress[] }) {
  const preferred = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [ship, setShip] = useState<Addr>(preferred ? { name:preferred.name,line1:preferred.line1,line2:preferred.line2,city:preferred.city,state:preferred.state,pin:preferred.pin,phone:preferred.phone } : blank);
  const [selectedAddressId, setSelectedAddressId] = useState(preferred?.id ?? "");
  const [saveAddress, setSaveAddress] = useState(false);
  const [bill, setBill] = useState<Addr>(blank), [same, setSame] = useState(true);
  const [method, setMethod] = useState(methods[0]?.value ?? ""), [coupon, setCoupon] = useState(""), [gst, setGst] = useState(gstin), [notes, setNotes] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null), [errors, setErrors] = useState<Record<string, string>>({}), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [paymentPending, setPaymentPending] = useState(false);
  const keyRef = useRef<string>("");
  const clean = (a: Addr) => Object.fromEntries(Object.entries(a).filter(([, v]) => v.trim() !== ""));
  const body = () => ({ paymentMethod: method, shippingAddress: clean(ship), ...(same ? {} : { billingAddress: clean(bill) }), ...(gst ? { gstin: gst } : {}), ...(coupon ? { couponCode: coupon } : {}), ...(notes ? { notes } : {}) });
  async function send(url: string, extra?: HeadersInit) { setErrors({}); setMsg(""); const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...extra }, body: JSON.stringify(body()) }); const d = await r.json().catch(() => ({})); if (!r.ok) { setErrors(d?.error?.fields ?? {}); setMsg(d?.error?.details?.map?.((x: { message: string }) => x.message).join(" ") ?? d?.error?.message ?? "Request failed."); return null; } return d; }
  const base = quotationId ? `/api/quotations/${quotationId}` : "/api/checkout";
  async function doPreview() { setBusy(true); try { const d = await send(quotationId ? `${base}/preview` : "/api/checkout/preview"); if (d) setPreview(d); } catch { setMsg("Could not calculate the latest totals. Check your connection and try again."); } finally { setBusy(false); } }
  async function place() {
    setBusy(true); setMsg("");
    try {
      if (saveAddress && !selectedAddressId) {
        const saved = await fetch("/api/addresses", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ ...ship, label:"Home", isDefault:addresses.length===0 }) });
        const result = await saved.json().catch(()=>({}));
        if (!saved.ok) { setMsg(result?.error?.message ?? "Could not save your address. Please try again."); setBusy(false); return; }
      }
      keyRef.current ||= crypto.randomUUID().replaceAll("-", "");
      const d = await send(quotationId ? `${base}/convert` : "/api/checkout", { "Idempotency-Key": keyRef.current });
      if (!d) { setBusy(false); return; }
      const go = (q = "") => window.location.assign(`/dashboard/orders/${d.order.id}${q}`);
      if (method === "RAZORPAY") {
        setPaymentPending(true);
        payWithRazorpay(d.order.id, (ok, message) => {
          setPaymentPending(false);
          if (ok) go();
          else { setMsg(message ?? "Payment was not confirmed. The order remains unpaid."); window.location.assign(`/dashboard/orders/${d.order.id}?pay=failed`); }
        });
      } else go();
    } catch {
      setMsg("We could not place the order. No payment has been confirmed. Please retry.");
      setBusy(false);
    }
  }
  const addr = (a: Addr, set: (a: Addr) => void, p: string) => (<fieldset><legend>{p === "s" ? "Shipping address" : "Billing address"}</legend>{(["name", "line1", "line2", "city", "state", "pin", "phone"] as const).map((k) => { const id = `${p}-${k}`; const er = errors[`${p === "s" ? "shippingAddress" : "billingAddress"}.${k}`]; return (<div key={k}><label htmlFor={id}>{{ name: "Name", line1: "Address line 1", line2: "Address line 2 (optional)", city: "City", state: "State", pin: "PIN code", phone: "Phone (optional)" }[k]}</label><input id={id} value={a[k]} aria-invalid={!!er} onChange={(e) => { set({ ...a, [k]: e.target.value }); if (p === "s") setSelectedAddressId(""); }} />{er && <div className="err">{er}</div>}</div>); })}</fieldset>);
  return (<div>
    {addresses.length > 0 && <div><label htmlFor="saved-address">Choose a saved delivery address</label><select id="saved-address" value={selectedAddressId} onChange={(e) => { const id=e.target.value; setSelectedAddressId(id); const a=addresses.find((x)=>x.id===id); setShip(a ? {name:a.name,line1:a.line1,line2:a.line2,city:a.city,state:a.state,pin:a.pin,phone:a.phone} : blank); setPreview(null); }}><option value="">Enter a new address</option>{addresses.map((a)=><option key={a.id} value={a.id}>{a.label} · {a.name}, {a.city}</option>)}</select></div>}
    {addr(ship, setShip, "s")}
    <div className="check"><input id="save-address" type="checkbox" checked={saveAddress} onChange={(e)=>setSaveAddress(e.target.checked)} /><label htmlFor="save-address">Save this delivery address to my account</label></div>
    <div className="check"><input id="same" type="checkbox" checked={same} onChange={(e) => setSame(e.target.checked)} /><label htmlFor="same">Billing address is the same</label></div>{!same && addr(bill, setBill, "b")}
    <label htmlFor="gst">GSTIN (optional)</label><input id="gst" value={gst} onChange={(e) => setGst(e.target.value)} />{errors.gstin && <div className="err">{errors.gstin}</div>}
    {!quotationId && <><label htmlFor="cp">Coupon code (optional)</label><input id="cp" value={coupon} onChange={(e) => setCoupon(e.target.value)} /></>}
    <label htmlFor="pm">Payment method</label><select id="pm" value={method} onChange={(e) => setMethod(e.target.value)}>{methods.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select>
    <label htmlFor="nt">Notes (optional)</label><textarea id="nt" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
    <p className="err" role="alert">{msg}</p><button type="button" aria-busy={busy} disabled={busy} onClick={doPreview}>{busy ? "Checking latest totals…" : "Review totals"}</button>
    {preview && <section aria-live="polite"><h2>Order summary</h2>{preview.issues.length > 0 && <ul className="err">{preview.issues.map((x) => <li key={x.message}>{x.message}</li>)}</ul>}
      <p>Subtotal {inr(preview.subtotal)} · Discount {inr(preview.discountTotal)} · Shipping {inr(preview.shippingTotal)} · GST {inr(preview.taxTotal)}</p><p><strong>Total {inr(preview.grandTotal)}</strong></p>
      <p className="mute">Delivery charge is paid by you at checkout. VAYRO books the courier and arranges pickup from the seller or VAYRO warehouse. Final prices, stock and tax are re-checked by the server when you place the order.</p>
      <button type="button" aria-busy={busy || paymentPending} disabled={busy || paymentPending || preview.issues.length > 0} onClick={place}>{paymentPending ? "Waiting for payment confirmation…" : busy ? "Placing order…" : "Place order"}</button>{paymentPending && <p className="optimistic-status" role="status">Keep this page open. VAYRO will mark the order paid only after Razorpay verifies the payment with the server.</p>}</section>}</div>);
}
