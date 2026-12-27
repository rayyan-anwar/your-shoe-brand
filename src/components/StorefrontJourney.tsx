"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import ProductPicture, { type Pic } from "@/components/ProductPicture";
import ShoePlaceholder from "@/components/ShoePlaceholder";

type Shoe = {
  brand: string;
  title: string;
  href: string;
  price: string | null;
  image: Pic | null;
};

type Props = { items: Shoe[] };

function BrandWordmark({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`vayro-brand-wordmark ${className}`}>{children}</span>;
}

export default function StorefrontJourney({ items }: Props) {
  const [start, setStart] = useState(0);
  useEffect(() => {
    if (items.length <= 4) return;
    const timer = window.setInterval(() => {
      setStart((current) => (current + 4) % items.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [items.length]);

  const visible = Array.from({ length: Math.min(4, items.length) }, (_, slot) =>
    items.length ? items[(start + slot) % items.length] : null
  );

  const tileClasses = ["vayro-tile-feature", "vayro-tile-sneakers", "vayro-tile-market", "vayro-tile-business"];
  return (
    <div className="shop-hero-visual vayro-tile-board" aria-label="Live rotating footwear collection">
      {visible.map((item, slot) => item ? (
        <Link
          href={item.href}
          className={`vayro-tile ${tileClasses[slot]}`}
          key={item.href + "-" + slot}
          aria-label={`View ${item.title} by ${item.brand}`}
        >
          <div className={slot === 0 ? "vayro-tile-feature-image" : "vayro-tile-photo"}>
            {item.image
              ? <ProductPicture img={item.image} sizes="(min-width: 900px) 45vw, 90vw" priority={slot === 0} />
              : <ShoePlaceholder label={item.title + " product image"} />}
          </div>
          <div className={`vayro-tile-brand-lockup ${slot === 0 ? "vayro-lockup-vayro" : ""}`}>
            {slot === 0 && <span className="vayro-mark" aria-hidden="true">⌁</span>}
            <BrandWordmark>{item.brand || "VAYRO"}</BrandWordmark>
          </div>
          <div className={slot === 0 ? "vayro-tile-feature-caption" : "vayro-tile-card-copy"}>
            <strong>{item.title}</strong>
            <small>{item.price ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(item.price)) : "View product"} <b>↗</b></small>
          </div>
        </Link>
      ) : null)}
      {items.length > 4 && (
        <span className="vayro-tile-rotation-status" aria-live="polite">
          {Math.min(start + 4, items.length)} / {items.length} footwear products
        </span>
      )}
    </div>
  );
}
