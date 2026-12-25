"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Entry = { slug: string; name: string; brand: string | null };
export default function RecentlyViewed({ current }: { current: Entry }) {
  const [items, setItems] = useState<Entry[]>([]);
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("vayro-recently-viewed-v1") ?? "[]");
      const previous = Array.isArray(raw) ? raw.filter((x): x is Entry => x && typeof x.slug === "string" && typeof x.name === "string" && x.slug !== current.slug).slice(0, 5) : [];
      setItems(previous);
      localStorage.setItem("vayro-recently-viewed-v1", JSON.stringify([current, ...previous].slice(0, 6)));
    } catch { setItems([]); }
  }, [current.slug, current.name, current.brand]);
  if (!items.length) return null;
  return <section className="section" aria-labelledby="recently-viewed-heading"><h2 id="recently-viewed-heading">Recently viewed</h2><ul className="grid">{items.map((item) => <li className="card" key={item.slug}><p className="mute">{item.brand ?? "VAYRO marketplace"}</p><Link href={"/products/" + encodeURIComponent(item.slug)}>{item.name}</Link></li>)}</ul></section>;
}
