"use client";
import { useState } from "react";
export default function SaveButton({ productId, initial }: { productId: string; initial: boolean }) {
  const [saved, setSaved] = useState(initial); const [busy, setBusy] = useState(false);
  return <button type="button" aria-pressed={saved} disabled={busy} onClick={async () => { setBusy(true); const r = await fetch("/api/saved", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, saved: !saved }) }); if (r.ok) setSaved(!saved); setBusy(false); }}>{saved ? "Saved ✓" : "Save for later"}</button>;
}
