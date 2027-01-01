"use client";
import { useState } from "react";
export default function SaveButton({ productId, initial }: { productId: string; initial: boolean }) {
  const [saved,setSaved]=useState(initial);const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
  async function toggle(){
    if(busy)return;
    const previous=saved,next=!saved;
    setSaved(next);setBusy(true);setMessage("");
    try{
      const r=await fetch("/api/saved",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({productId,saved:next})});
      const data=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(data?.error?.message??"Could not update saved products.");
      if(typeof data.saved==="boolean")setSaved(data.saved);
    }catch(e){setSaved(previous);setMessage(e instanceof Error?e.message:"Please try again.");}
    finally{setBusy(false);}
  }
  return <span className="save-control"><button type="button" className={`save-heart${saved?" is-saved":""}`} aria-label={saved?"Remove from saved products":"Save this product"} aria-pressed={saved} aria-busy={busy} onClick={toggle}><span className="save-heart-icon" aria-hidden="true">♥</span><span>{saved?"Saved":"Save for later"}</span></button>{message&&<small className="err" role="status">{message}</small>}</span>;
}
