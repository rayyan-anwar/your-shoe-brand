"use client";

import { useMemo, useState, type FormEvent } from "react";

export default function SizeFitAssistant({ sizes }: { sizes: string[] }) {
  const [length, setLength] = useState("");
  const [result, setResult] = useState<{ estimate: number; available: string | null } | null>(null);
  const numericSizes = useMemo(() => sizes.map((size) => ({ size, number: Number(size) })).filter((item) => Number.isFinite(item.number) && item.size.trim() !== ""), [sizes]);

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cm = Number(length);
    if (!Number.isFinite(cm) || cm < 18 || cm > 33) return;
    // Approximate UK/India sizing only. Individual brand lasts and fit vary.
    const estimate = Math.max(1, Math.round((cm / 2.54) * 3 - 23));
    const closest = numericSizes.reduce<{ size: string; distance: number } | null>((best, item) => {
      const distance = Math.abs(item.number - estimate);
      return !best || distance < best.distance ? { size: item.size, distance } : best;
    }, null);
    setResult({ estimate, available: closest && closest.distance <= 1 ? closest.size : null });
  }

  return <section className="vayro-assist-card" aria-labelledby="size-fit-title">
    <div><span className="vayro-assist-eyebrow">SIZE & FIT GUIDE</span><h2 id="size-fit-title">Find a starting size</h2>
      <p>Measure your longer foot from heel to toe while standing. This gives an approximate UK/India size, not a guaranteed fit.</p></div>
    <form onSubmit={calculate} className="vayro-size-form">
      <label htmlFor="vayro-foot-length">Foot length (cm)</label>
      <div className="vayro-price-watch-row"><input id="vayro-foot-length" type="number" min="18" max="33" step="0.1" required value={length} onChange={(e) => setLength(e.target.value)} placeholder="e.g. 25.5"/><button type="submit">Estimate size</button></div>
    </form>
    {result && <p className="vayro-assist-alert" role="status">{result.available ? <>Estimated UK/India size: <strong>{result.estimate}</strong>. Closest size listed for this product: <strong>{result.available}</strong>.</> : <>Estimated UK/India size: <strong>{result.estimate}</strong>. This product does not list a close matching numeric size. Check the brand's size chart before ordering.</>}</p>}
    <small>Fit varies by brand, shoe shape and width. If between sizes, check the seller or brand size chart before purchase.</small>
  </section>;
}
