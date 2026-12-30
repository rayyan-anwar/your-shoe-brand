"use client";

import { useEffect, useState, type FormEvent } from "react";

type WatchMap = Record<string, number>;
const KEY = "vayro-price-watch-v1";

export default function PriceWatch({ slug, currentPrice }: { slug: string; currentPrice: number | null }) {
  const [target, setTarget] = useState("");
  const [saved, setSaved] = useState(false);
  const [reached, setReached] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as WatchMap;
      const value = raw[slug];
      if (typeof value === "number" && Number.isFinite(value)) {
        setTarget(String(value));
        setSaved(true);
        setReached(currentPrice !== null && currentPrice <= value);
      }
    } catch { /* Ignore invalid browser storage. */ }
    setReady(true);
  }, [slug, currentPrice]);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(target);
    if (!Number.isFinite(value) || value <= 0) return;
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as WatchMap;
      raw[slug] = value;
      localStorage.setItem(KEY, JSON.stringify(raw));
      setSaved(true);
      setReached(currentPrice !== null && currentPrice <= value);
    } catch { setSaved(false); }
  }

  function remove() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as WatchMap;
      delete raw[slug];
      localStorage.setItem(KEY, JSON.stringify(raw));
    } catch { /* Ignore unavailable storage. */ }
    setSaved(false);
    setReached(false);
    setTarget("");
  }

  return <section className="vayro-assist-card" aria-labelledby="price-watch-title">
    <div><span className="vayro-assist-eyebrow">PRICE WATCH</span><h2 id="price-watch-title">Set your target price</h2>
      <p>Save a price target on this device. VAYRO will show a reminder when you revisit this product and its listed price meets your target.</p></div>
    {currentPrice === null ? <p className="vayro-assist-note">A public retail price has not been provided for this listing, so a price target cannot be set yet.</p> :
      <form onSubmit={save} className="vayro-price-watch-form">
        <label htmlFor="vayro-price-target">Notify me when price is at or below (₹)</label>
        <div className="vayro-price-watch-row"><input id="vayro-price-target" type="number" min="1" step="1" required value={target} onChange={(e) => setTarget(e.target.value)} placeholder={String(Math.round(currentPrice * .9))}/><button type="submit" disabled={!ready}>Save target</button></div>
        {saved && <div className={reached ? "vayro-assist-alert" : "vayro-assist-note"} role="status">{reached ? "Your target is met at the currently listed price." : "Price target saved on this device."} <button type="button" className="vayro-text-button" onClick={remove}>Remove</button></div>}
      </form>}
    <small>Device-only reminder. This does not send push notifications or email, and price availability can change.</small>
  </section>;
}
