"use client";
import Link from "next/link";
import { useState } from "react";
type Item={variantId:string;sku:string;productName:string;size:string;color:string;qty:number;unitPrice:string;lineTotal:string};
type View={items:Item[];issues:{message:string}[];subtotal:string};
const money=(v:string)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(v));
const total=(items:Item[])=>items.reduce((sum,item)=>sum+Number(item.unitPrice)*item.qty,0).toFixed(2);
export default function Cart({initial}:{initial:View}) {
 const [cart,setCart]=useState(initial);const [pending,setPending]=useState<string[]>([]);const [message,setMessage]=useState("");
 async function setQty(item:Item,qty:number){
  if(pending.includes(item.variantId)) return;
  const before=cart;
  const optimisticItems=qty===0?cart.items.filter(x=>x.variantId!==item.variantId):cart.items.map(x=>x.variantId===item.variantId?{...x,qty,lineTotal:(Number(x.unitPrice)*qty).toFixed(2)}:x);
  setCart({...cart,items:optimisticItems,subtotal:total(optimisticItems)});
  setPending(x=>[...x,item.variantId]);setMessage("");
  try{
   const r=await fetch("/api/cart/items",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({variantId:item.variantId,qty})});
   const d=await r.json().catch(()=>({}));
   if(!r.ok) throw new Error(d?.error?.message??"Cart could not be updated.");
   setCart(d);
  }catch(e){setCart(before);setMessage(e instanceof Error?e.message:"Please try again.");}
  finally{setPending(x=>x.filter(id=>id!==item.variantId));}
 }
 return <section aria-busy={pending.length>0}>
  {cart.items.length===0?<div className="card shop-empty-state"><span className="shop-empty-mark" aria-hidden="true">V</span><h2>Your cart is empty</h2><p className="mute">Your next pair is waiting. Browse approved footwear and add a size to get started.</p><Link className="btn" href="/products">Shop footwear</Link></div>:<>
   <div className="grid cart-items-grid">{cart.items.map((item)=><article className="card cart-line-card" key={item.variantId} aria-busy={pending.includes(item.variantId)}>
    <h2 style={{fontSize:"1.1rem"}}>{item.productName}</h2><p className="mute">SKU {item.sku} · Size {item.size} · {item.color}</p>
    <p>{money(item.unitPrice)} each</p><span>Quantity</span><div className="actions"><button type="button" className="btn btn-ghost" aria-label="Decrease quantity" disabled={pending.includes(item.variantId)||item.qty<=1} onClick={()=>setQty(item,item.qty-1)}>−</button><strong aria-live="polite">{item.qty}</strong><button type="button" className="btn btn-ghost" aria-label="Increase quantity" disabled={pending.includes(item.variantId)||item.qty>=100000} onClick={()=>setQty(item,item.qty+1)}>+</button></div>
    <p><strong>{money(item.lineTotal)}</strong></p><button className="btn btn-ghost" disabled={pending.includes(item.variantId)} type="button" onClick={()=>setQty(item,0)}>Remove</button>
    {pending.includes(item.variantId)&&<small className="optimistic-status" role="status">Saving your change…</small>}
   </article>)}</div>
   {cart.issues.length>0&&<ul className="err">{cart.issues.map((i,n)=><li key={n}>{i.message}</li>)}</ul>}
   <div className="card cart-summary-card" style={{marginTop:"1rem"}}><p>Subtotal <strong>{money(cart.subtotal)}</strong></p><p className="mute">Shipping and taxes are calculated at checkout. Stock and final prices are checked again before order placement.</p><Link className="btn" href="/dashboard/checkout">Continue to checkout</Link></div>
  </>}
  <p className="err" role="alert">{message}</p>
 </section>;
}
