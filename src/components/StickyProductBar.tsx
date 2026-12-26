"use client";

import { useEffect, useState } from "react";

type Props = { name: string; sku: string; price: string | null; contactHref: string };

export default function StickyProductBar({ name, sku, price, contactHref }: Props) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const update = () => setVisible(window.scrollY > 420);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <aside className={`sticky-product-bar${visible ? " is-visible" : ""}`} aria-label="Quick product actions" aria-hidden={!visible}>
      <div className="sticky-product-copy"><strong>{name}</strong><span>SKU {sku}{price ? ` · ${price}` : " · Price on request"}</span></div>
      <a className="btn btn-sm" href={contactHref} tabIndex={visible ? 0 : -1}>Request pricing <span aria-hidden="true">↗</span></a>
    </aside>
  );
}
