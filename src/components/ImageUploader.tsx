"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
export default function ImageUploader({ productId, uploadEndpoint }: { productId: string; uploadEndpoint?: string }) {
  const router = useRouter(); const fileId = `img-file-${productId}`, altId = `img-alt-${productId}`; const [msg, setMsg] = useState(""); const [err, setErr] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg(""); setErr({}); const form = e.currentTarget;
    const r = await fetch(uploadEndpoint ?? `/api/admin/products/${productId}/images`, { method: "POST", body: new FormData(form) }); const d = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(d?.error?.fields ?? d?.error?.details?.fields ?? {}); setMsg(d?.error?.message ?? "Upload failed."); } else { setMsg("Image added."); form.reset(); router.refresh(); } setBusy(false);
  }
  return (<form onSubmit={submit} noValidate><label htmlFor={fileId}>Photo (JPEG, PNG or WebP, up to 8 MB, at least 300×300)</label><input id={fileId} name="file" type="file" accept="image/jpeg,image/png,image/webp" required />
    <label htmlFor={altId}>Alt text: describe what is in the photo</label><input id={altId} name="alt" required aria-invalid={!!err.alt} placeholder="e.g. Men's black casual lace-up shoe, side view" />{err.alt && <div className="err">{err.alt}</div>}
    <div className="err" role="alert">{msg && msg !== "Image added." ? msg : ""}</div>{msg === "Image added." && <p className="ok" role="status">{msg}</p>}<button type="submit" disabled={busy}>{busy ? "Uploading and optimising…" : "Upload photo"}</button></form>);
}
