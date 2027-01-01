"use client";
import { useState } from "react";
type Variant = { id:string; sku:string; size:string; color:string; available:number };
export default function AddToCart({ variants, productName }: { variants:Variant[]; productName:string }) {
  const available=variants.filter((v)=>v.available>0);
  const [variantId,setVariantId]=useState(available[0]?.id ?? "");
  const [qty,setQty]=useState(1);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [added,setAdded]=useState(false);
  async function add() {
    if(!variantId||busy)return;
    setBusy(true);setAdded(false);setMessage("");
    try {
      const r=await fetch("/api/cart/items",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({variantId,qty})});
      const d=await r.json().catch(()=>({}));
      if(r.status===401){window.location.assign(`/login?next=${encodeURIComponent("/dashboard/cart")}`);return;}
      if(!r.ok) throw new Error(d?.error?.message??"Could not add this item.");
      setAdded(true);
      window.location.assign("/dashboard/cart");
    } catch(e){setMessage(e instanceof Error?e.message:"Please try again.");setBusy(false);}
  }
  if(!variants.length) return <div className="shop-empty-inline"><p className="mute">No sizes or colours are currently available.</p><a href="/contact">Ask us about availability</a></div>;
  return <section className="card add-to-cart-panel" aria-label={`Add ${productName} to cart`}>
    <h2 style={{fontSize:"1.2rem"}}>Choose size and colour</h2>
    <label htmlFor="product-variant">Available options</label>
    <select id="product-variant" value={variantId} onChange={(e)=>setVariantId(e.target.value)}>
      {available.map((v)=><option key={v.id} value={v.id}>{v.size} · {v.color} · {v.available} in stock</option>)}
    </select>
    {available.length===0&&<p className="mute">Currently out of stock.</p>}
    <label htmlFor="product-qty">Quantity</label><input id="product-qty" type="number" min="1" max="100000" value={qty} onChange={(e)=>setQty(Math.max(1,Math.min(100000,Number(e.target.value)||1)))}/>
    <button type="button" aria-busy={busy} disabled={busy||!variantId||available.length===0} onClick={add}>{busy?"Adding to your cart…":added?"Added":"Add to cart"}</button>
    {busy&&<p className="optimistic-status" role="status">Adding {qty} × {productName}. Confirming availability with VAYRO…</p>}
    <p className="err" role="alert">{message}</p>
  </section>;
}
