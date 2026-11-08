"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { payWithRazorpay } from "@/lib/razorpay-client";
export default function PayButton({ orderId }: { orderId: string }) {
  const router = useRouter(); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  return (<div><button type="button" disabled={busy} onClick={() => { setBusy(true); setMsg(""); payWithRazorpay(orderId, (ok, m) => { setBusy(false); setMsg(ok ? "Payment received. Verifying…" : m ?? ""); if (ok) router.refresh(); }); }}>Pay online</button><p role="alert" className="err">{msg}</p></div>);
}
