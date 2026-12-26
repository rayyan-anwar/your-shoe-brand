"use client";
import { useState } from "react";
export default function SaveButton({ productId, initial }: { productId: string; initial: boolean }) {
  const [saved, setSaved] = useState(initial); const [busy, setBusy] = useState(false);
  return <button type="button" className={`save-heart${saved ? " is-saved" : ""}`} aria-label={saved ? "Remove from saved products" : "Save this product"} aria-pressed={saved} aria-busy={busy} disabled={busy} onClick={async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/saved", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, saved: !saved }) });
      if (r.ok) setSaved(!saved);
    } finally { setBusy(false); }
  }}><span className="save-heart-icon" aria-hidden="true">♥</span><span>{saved ? "Saved" : "Save for later"}</span></button>;
}
