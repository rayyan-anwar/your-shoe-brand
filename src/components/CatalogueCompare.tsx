"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Product = {
  id: string; slug: string; name: string; sku: string; brand: string | null;
  material: string | null; productType: string | null; moq: number;
  category: { name: string }; inStock: boolean;
};

export default function CatalogueCompare({ products }: { products: Product[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const available = useMemo(() => new Set(products.map((p) => p.id)), [products]);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem("shoe-compare-v1") ?? "[]");
      if (Array.isArray(saved)) setSelected(saved.filter((id): id is string => typeof id === "string" && available.has(id)).slice(0, 3));
    } catch { /* ignore invalid or unavailable browser storage */ }
    setHydrated(true);
  }, [available]);
  useEffect(() => {
    if (hydrated) window.localStorage.setItem("shoe-compare-v1", JSON.stringify(selected));
  }, [hydrated, selected]);
  const chosen = useMemo(() => products.filter((p) => selected.includes(p.id)), [products, selected]);
  function toggle(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((v) => v !== id) : current.length < 3 ? [...current, id] : current);
  }
  return <section className="section" aria-labelledby="compare-heading">
    <div className="card">
      <h2 id="compare-heading">Compare footwear</h2>
      <p className="mute">Select up to three styles to compare their specifications side by side. Wholesale prices remain private to approved distributors.</p>
      <div className="grid">
        {products.map((p) => <label key={p.id} className="check" style={{ alignItems: "flex-start", padding: ".35rem 0" }}>
          <input type="checkbox" checked={selected.includes(p.id)} disabled={!selected.includes(p.id) && selected.length >= 3} onChange={() => toggle(p.id)} />
          <span><strong>{p.name}</strong><br /><span className="mute">SKU {p.sku}</span></span>
        </label>)}
      </div>
      <p className="mute" aria-live="polite">{selected.length}/3 styles selected</p>
      {chosen.length > 0 && <div style={{ overflowX: "auto" }}>
        <table>
          <caption className="sr">Selected footwear comparison</caption>
          <thead><tr><th>Specification</th>{chosen.map((p) => <th key={p.id}><Link href={`/products/${p.slug}`}>{p.name}</Link></th>)}</tr></thead>
          <tbody>
            <tr><th>SKU</th>{chosen.map((p) => <td key={p.id}>{p.sku}</td>)}</tr>
            <tr><th>Category</th>{chosen.map((p) => <td key={p.id}>{p.category.name}</td>)}</tr>
            <tr><th>Brand</th>{chosen.map((p) => <td key={p.id}>{p.brand || "Not specified"}</td>)}</tr>
            <tr><th>Type</th>{chosen.map((p) => <td key={p.id}>{p.productType || "Not specified"}</td>)}</tr>
            <tr><th>Material</th>{chosen.map((p) => <td key={p.id}>{p.material || "Not specified"}</td>)}</tr>
            <tr><th>Minimum order</th>{chosen.map((p) => <td key={p.id}>{p.moq} pairs</td>)}</tr>
            <tr><th>Availability</th>{chosen.map((p) => <td key={p.id}>{p.inStock ? "In stock" : "Currently unavailable"}</td>)}</tr>
          </tbody>
        </table>
      </div>}
    </div>
  </section>;
}
