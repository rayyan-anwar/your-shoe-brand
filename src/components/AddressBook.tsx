"use client";
import { useState, type FormEvent } from "react";

type Address = { id: string; label: string; name: string; phone: string | null; line1: string; line2: string | null; city: string; state: string; pin: string; isDefault: boolean };
type Draft = { label: string; name: string; phone: string; line1: string; line2: string; city: string; state: string; pin: string; isDefault: boolean };
const empty: Draft = { label: "Home", name: "", phone: "", line1: "", line2: "", city: "", state: "", pin: "", isDefault: false };
export default function AddressBook({ initialAddresses }: { initialAddresses: Address[] }) {
  const [items, setItems] = useState(initialAddresses);
  const [draft, setDraft] = useState<Draft>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(empty);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const update = (key: keyof Draft, value: string | boolean) => setDraft((v) => ({ ...v, [key]: value }));
  const editUpdate = (key: keyof Draft, value: string | boolean) => setEditDraft((v) => ({ ...v, [key]: value }));
  const refresh = async () => {
    const r = await fetch("/api/addresses", { cache: "no-store" });
    if (r.ok) setItems(await r.json());
  };
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const r = await fetch(editing ? `/api/addresses/${editing}` : "/api/addresses", {
        method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? editDraft : draft),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data?.error?.message ?? "Address could not be saved.");
      setEditing(null); setDraft(empty); setMessage("Address saved."); await refresh();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Please try again."); }
    finally { setBusy(false); }
  }
  async function remove(id: string) {
    if (!window.confirm("Delete this saved address?")) return;
    setBusy(true); setMessage("");
    try {
      const r = await fetch(`/api/addresses/${id}`, { method: "DELETE" });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data?.error?.message ?? "Address could not be deleted.");
      setMessage("Address deleted."); await refresh();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Please try again."); }
    finally { setBusy(false); }
  }
  function startEdit(a: Address) {
    setEditing(a.id);
    setEditDraft({ label:a.label, name:a.name, phone:a.phone ?? "", line1:a.line1, line2:a.line2 ?? "", city:a.city, state:a.state, pin:a.pin, isDefault:a.isDefault });
  }
  const fields = (value: Draft, change: (key: keyof Draft, value: string | boolean) => void) => (
    <div className="form-grid">
      {(["label","name","phone","line1","line2","city","state","pin"] as const).map((key) => <div key={key} className={key === "line1" || key === "line2" ? "wide" : ""}>
        <label htmlFor={`address-${editing ?? "new"}-${key}`}>{({label:"Address label",name:"Full name",phone:"Mobile number",line1:"Address line 1",line2:"Landmark / apartment (optional)",city:"City",state:"State",pin:"PIN code"} as Record<string,string>)[key]}</label>
        <input id={`address-${editing ?? "new"}-${key}`} value={value[key]} required={key !== "phone" && key !== "line2"} maxLength={key === "line1" || key === "line2" ? 200 : 120} onChange={(e) => change(key,e.target.value)} />
      </div>)}
      <div className="check wide"><input id={`address-default-${editing ?? "new"}`} type="checkbox" checked={value.isDefault} onChange={(e)=>change("isDefault",e.target.checked)} /><label htmlFor={`address-default-${editing ?? "new"}`}>Set as default delivery address</label></div>
    </div>
  );
  return <section>
    <div className="card" style={{marginBottom:"1.5rem"}}>
      <h2>{editing ? "Edit address" : "Add a new address"}</h2>
      <form onSubmit={submit}>{fields(editing ? editDraft : draft, editing ? editUpdate : update)}
        <div className="actions"><button disabled={busy} type="submit">{busy ? "Saving…" : editing ? "Save changes" : "Save address"}</button>{editing && <button type="button" className="btn btn-ghost" onClick={()=>setEditing(null)}>Cancel</button>}</div>
      </form>
      <p role="status" aria-live="polite" className="mute">{message}</p>
    </div>
    <h2>Your saved addresses</h2>
    {items.length === 0 ? <p className="mute">No saved addresses yet. Add one above to use it at checkout.</p> : <div className="grid">
      {items.map((a) => <article className="card" key={a.id}>
        <div className="actions" style={{justifyContent:"space-between"}}><strong>{a.label}</strong>{a.isDefault && <span className="pill">Default</span>}</div>
        <p><strong>{a.name}</strong>{a.phone ? ` · ${a.phone}` : ""}<br/>{a.line1}{a.line2 ? <><br/>{a.line2}</> : null}<br/>{a.city}, {a.state} {a.pin}<br/>India</p>
        <div className="actions"><button type="button" className="btn btn-ghost" onClick={()=>startEdit(a)}>Edit</button><button type="button" className="btn btn-ghost" disabled={busy} onClick={()=>remove(a.id)}>Delete</button>{!a.isDefault && <button type="button" className="btn btn-ghost" disabled={busy} onClick={async()=>{setBusy(true);const r=await fetch(`/api/addresses/${a.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({isDefault:true})});if(r.ok){setMessage("Default address updated.");await refresh();}else setMessage("Could not update default address.");setBusy(false);}}>Make default</button>}</div>
      </article>)}
    </div>}
  </section>;
}
