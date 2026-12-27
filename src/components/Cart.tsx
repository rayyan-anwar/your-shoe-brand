"use client";
import Link from "next/link";
import { useState } from "react";
type Item={variantId:string;sku:string;productName:string;size:string;color:string;qty:number;unitPrice:string;lineTotal:string};
type View={items:Item[];issues:{message:string}[];subtotal:string};
const money=(v:string)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(v));
export default function Cart({initial}:{initial:View}) {
 const [cart,setCart]=useState(initial);const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 async function setQty(item:Item,qty:number){
  setBusy(true);setMessage("");
  try{const r=await fetch("/api/cart/items",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({variantId:item.variantId,qty})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d?.error?.message??"Cart could not be updated.");setCart(d);}
  catch(e){setMessage(e instanceof Error?e.message:"Please try again.");}
  finally{setBusy(false);}
 }
 return <section>
  {cart.items.length===0?<div className="card"><h2>Your cart is empty</h2><p className="mute">Browse the VAYRO catalogue and add footwear to your cart.</p><Link className="btn" href="/products">Shop footwear</Link></div>:<>
   <div className="grid">{cart.items.map((item)=><article className="card" key={item.variantId}>
    <h2 style={{fontSize:"1.1rem"}}>{item.productName}</h2><p className="mute">SKU {item.sku} · Size {item.size} · {item.color}</p>
    <p>{money(item.unitPrice)} each</p><span>Quantity</span><div className="actions"><button type="button" className="btn btn-ghost" aria-label="Decrease quantity" disabled={busy||item.qty<=1} onClick={()=>setQty(item,item.qty-1)}>−</button><strong>{item.qty}</strong><button type="button" className="btn btn-ghost" aria-label="Increase quantity" disabled={busy||item.qty>=100000} onClick={()=>setQty(item,item.qty+1)}>+</button></div>
    <p><strong>{money(item.lineTotal)}</strong></p><button className="btn btn-ghost" disabled={busy} type="button" onClick={()=>setQty(item,0)}>Remove</button>
   </article>)}</div>
   {cart.issues.length>0&&<ul className="err">{cart.issues.map((i,n)=><li key={n}>{i.message}</li>)}</ul>}
   <div className="card" style={{marginTop:"1rem"}}><p>Subtotal <strong>{money(cart.subtotal)}</strong></p><p className="mute">Shipping and taxes are calculated at checkout. Stock and final prices are checked again before order placement.</p><Link className="btn" href="/dashboard/checkout">Continue to checkout</Link></div>
  </>}
  <p className="err" role="alert">{message}</p>
 </section>;
}
