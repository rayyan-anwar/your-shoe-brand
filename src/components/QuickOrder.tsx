"use client";
import Link from "next/link";
import { useState } from "react";
type Item = { variantId: string; sku: string; productName: string; size: string; color: string; qty: number; unitPrice: string; lineTotal: string };
type Cart = { items: Item[]; issues: { message: string }[]; subtotal: string };
const inr = (v: string) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(v));
/** Display only: every price and total shown here is returned by the server, and is recomputed again at checkout. */
export default function QuickOrder({ initial, skus }: { initial: Cart; skus: { sku: string; label: string }[] }) {
  const [cart, setCart] = useState<Cart>(initial); const [msg, setMsg] = useState(""); const [csvErr, setCsvErr] = useState<string[]>([]);
  async function call(url: string, init: RequestInit) { setMsg(""); const r = await fetch(url, init); const d = await r.json().catch(() => ({})); if (!r.ok) { setMsg(d?.error?.fields?.variantSku ?? d?.error?.message ?? "Request failed."); return null; } return d; }
  const put = async (ref: Record<string, string>, qty: number) => { const d = await call("/api/cart/items", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...ref, qty }) }); if (d) { setCart(d); return true; } return false; };
  return (<div>
    <form onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); const added = await put({ variantSku: String(f.get("sku")).trim() }, Number(f.get("qty"))); if (added) { form.querySelector<HTMLButtonElement>("[data-basket-add]")?.dispatchEvent(new CustomEvent("vayro:basket-added", { bubbles: true })); form.reset(); } }} className="inline">
      <div><label htmlFor="q-sku">SKU</label><input id="q-sku" name="sku" list="sku-list" required autoComplete="off" /><datalist id="sku-list">{skus.map((s) => <option key={s.sku} value={s.sku}>{s.label}</option>)}</datalist></div>
      <div><label htmlFor="q-qty">Quantity (pairs)</label><input id="q-qty" name="qty" type="number" min={1} required /></div><button type="submit" data-basket-add>Add to order</button></form>
    <p className="err" role="alert">{msg}</p>
    <h2>Bulk CSV order</h2><p className="mute">Columns: <code>variant_sku,qty</code> or <code>sku,size,color,qty</code>. If any row is invalid, nothing is added.</p>
    <input type="file" accept=".csv,text/csv" aria-label="Upload CSV" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; setCsvErr([]); const r = await fetch("/api/cart/import", { method: "POST", headers: { "Content-Type": "text/csv" }, body: await file.text() }); const d = await r.json().catch(() => ({})); if (!r.ok) setCsvErr([d?.error?.message ?? "Import failed."]); else if (d.errors?.length) setCsvErr(d.errors.map((x: { line: number; message: string }) => `Line ${x.line}: ${x.message}`)); else if (d.cart) setCart(d.cart); e.target.value = ""; }} />
    <ul className="err" role="alert">{csvErr.map((x) => <li key={x}>{x}</li>)}</ul>
    <h2 data-basket-target>Your order</h2>
    {cart.items.length === 0 ? <p className="mute">No items yet.</p> : <div className="scroll"><table><caption>Quick order lines</caption><thead><tr><th scope="col">SKU</th><th scope="col">Product</th><th scope="col">Size</th><th scope="col">Colour</th><th scope="col">Qty</th><th scope="col">Unit price</th><th scope="col">Line total</th><th scope="col"><span className="sr">Remove</span></th></tr></thead>
      <tbody>{cart.items.map((i) => (<tr key={i.variantId}><th scope="row">{i.sku}</th><td>{i.productName}</td><td>{i.size}</td><td>{i.color}</td>
        <td><input aria-label={`Quantity for ${i.sku}`} type="number" min={1} defaultValue={i.qty} style={{ width: "6rem" }} onBlur={(e) => { const q = Number(e.target.value); if (q !== i.qty && q >= 1) put({ variantId: i.variantId }, q); }} /></td>
        <td>{inr(i.unitPrice)}</td><td>{inr(i.lineTotal)}</td><td><button type="button" onClick={() => put({ variantId: i.variantId }, 0)}>Remove</button></td></tr>))}</tbody></table></div>}
    {cart.issues.length > 0 && <ul className="err" role="alert">{cart.issues.map((x) => <li key={x.message}>{x.message}</li>)}</ul>}
    <p><strong>Subtotal (before GST and shipping): {inr(cart.subtotal)}</strong></p>
    {cart.items.length > 0 && cart.issues.length === 0 && <Link className="btn" href="/dashboard/checkout">Continue to checkout</Link>}</div>);
}
