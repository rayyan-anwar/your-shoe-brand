"use client";
import { useState, type FormEvent } from "react";
export default function DocUpload({ reference, email }: { reference: string; email: string }) {
  const [files, setFiles] = useState<string[]>([]); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg(""); const form = e.currentTarget; const fd = new FormData(form); fd.set("reference", reference); fd.set("email", email);
    const r = await fetch("/api/applications/documents", { method: "POST", body: fd }); const d = await r.json().catch(() => ({}));
    if (!r.ok) setMsg(d?.error?.message ?? "Upload failed."); else { setFiles((f) => [...f, d.filename]); form.reset(); } setBusy(false);
  }
  return (<section aria-labelledby="doc-h" className="card" style={{ marginTop: "1.5rem" }}><h2 id="doc-h" style={{ fontSize: "1.3rem" }}>Add supporting documents (optional)</h2><p className="mute">For example a GST certificate or shop licence. PDF, JPEG or PNG, up to 5 MB each, at most 5 files. Only our review team can open them.</p>
    <form onSubmit={submit}><label htmlFor="doc-file">Document</label><input id="doc-file" name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required /><div className="err" role="alert">{msg}</div><button type="submit" disabled={busy}>{busy ? "Uploading…" : "Upload document"}</button></form>
    {files.length > 0 && <ul aria-label="Uploaded documents">{files.map((f, i) => <li key={i}>{f} uploaded</li>)}</ul>}</section>);
}
