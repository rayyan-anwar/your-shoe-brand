"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TRANSFORMS } from "@/lib/form-transforms";
import { track as ga } from "@/lib/analytics";
type Opt = string | { value: string; label: string };
export type Field = { name: string; label: string; type?: "text" | "email" | "password" | "tel" | "number" | "int" | "textarea" | "select" | "csv" | "checkbox" | "date" | "honeypot"; wide?: boolean; options?: Opt[]; required?: boolean; autoComplete?: string; hint?: string; empty?: "null" | "omit"; rows?: number };
type Val = string | boolean | undefined;
/** Sends JSON to an API route and shows the server's validation messages. Validation is never trusted to the browser. */
export default function JsonForm({ action, method = "POST", onSuccess, fields, submit, success, redirect, hidden, defaults, transform, refresh, keepForm, compact, track, columns }: {
  action: string; method?: "POST" | "PUT" | "PATCH" | "DELETE"; onSuccess?: (data: Record<string, unknown>, body: Record<string, unknown>) => void; fields: Field[]; submit: string; success?: string; redirect?: string; hidden?: Record<string, unknown>;
  defaults?: Record<string, Val>; transform?: keyof typeof TRANSFORMS; refresh?: boolean; keepForm?: boolean; compact?: boolean; track?: string; columns?: 2;
}) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({}); const [msg, setMsg] = useState(""); const [done, setDone] = useState(""); const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; setBusy(true); setErrors({}); setMsg(""); setDone("");
    const fd = new FormData(form); let body: Record<string, unknown> = { ...hidden };
    for (const f of fields) {
      if (f.type === "checkbox") { body[f.name] = fd.get(f.name) === "on"; continue; }
      const raw = String(fd.get(f.name) ?? ""), v = f.type === "password" ? raw : raw.trim();
      if (v === "" && (f.empty === "null" || f.empty === "omit" || f.type === "int")) { if (f.empty === "null") body[f.name] = null; continue; }
      body[f.name] = f.type === "csv" ? v.split(",").map((s) => s.trim()).filter(Boolean) : f.type === "int" ? Number(v) : v;
    }
    if (transform) body = TRANSFORMS[transform](body);
    try {
      const res = await fetch(action, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setErrors(data?.error?.fields ?? {}); setMsg(data?.error?.fields?._ ?? data?.error?.message ?? "Request failed."); form.classList.remove("form-shake"); void form.offsetWidth; form.classList.add("form-shake"); window.setTimeout(() => form.classList.remove("form-shake"), 520); }
      else if (redirect) { if (track) ga(track, { form: action }); window.location.assign(redirect); }
      else { setDone((success ?? "Saved.").replace(/\{(\w+)\}/g, (_, k) => String(data?.[k] ?? ""))); if (track) ga(track, { form: action }); onSuccess?.(data, body); if (refresh) router.refresh(); }
    } catch { setMsg("Network error. Please try again."); } finally { setBusy(false); }
  }
  if (done && !keepForm) return <p className="ok" role="status">{done}</p>;
  const err = (n: string) => errors[n] ?? Object.entries(errors).find(([k]) => k.startsWith(n + "."))?.[1];
  return (<form onSubmit={onSubmit} noValidate className={compact ? "inline" : columns ? "form-grid" : undefined}>
    {fields.map((f) => { const id = `f-${action}-${f.name}`.replace(/[^\w-]/g, "_"), er = err(f.name), d = defaults?.[f.name];
      const c = { id, name: f.name, required: f.required, "aria-invalid": !!er, "aria-describedby": er ? `${id}-e` : undefined, autoComplete: f.autoComplete };
      if (f.type === "honeypot") return (<div key={f.name} aria-hidden="true" style={{ position: "absolute", left: "-9999px" }}><label htmlFor={id}>{f.label}</label><input id={id} name={f.name} tabIndex={-1} autoComplete="off" /></div>);
      return (<div key={f.name} className={[f.type === "checkbox" ? "check" : "", f.wide ? "wide" : ""].filter(Boolean).join(" ") || undefined}>
        {f.type === "checkbox" ? <><input type="checkbox" {...c} defaultChecked={d === true} /><label htmlFor={id}>{f.label}</label></> : <>
          <label htmlFor={id}>{f.label}{f.required || compact ? "" : " (optional)"}</label>
          {f.type === "textarea" ? <textarea rows={f.rows ?? 4} {...c} defaultValue={String(d ?? "")} /> : f.type === "select" ? <select {...c} defaultValue={String(d ?? "")}>{f.options!.map((o) => { const v = typeof o === "string" ? o : o.value; return <option key={v} value={v}>{typeof o === "string" ? o : o.label}</option>; })}</select>
            : <input type={f.type === "csv" ? "text" : f.type === "int" ? "number" : (f.type ?? "text")} {...c} defaultValue={String(d ?? "")} />}</>}
        {f.hint && <small className="mute">{f.hint}</small>}{er && <div id={`${id}-e`} className="err">{er}</div>}</div>); })}
    <div className="err" role="alert" aria-live="assertive">{msg}</div>
    {done && <p className="ok" role="status">{done}</p>}
    <button type="submit" className="send-to-sent" aria-busy={busy} disabled={busy}><span className="send-button-label">{busy ? "Sending…" : done ? "Sent ✓" : submit}</span><span className="send-button-plane" aria-hidden="true">➤</span></button></form>);
}
