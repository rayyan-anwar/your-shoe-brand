"use client";

import { useEffect, useRef, type ReactNode } from "react";
import "./BrandCarousel.css";

export default function BrandCarousel({ children, label }: { children: ReactNode; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = track.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (node.matches(":hover") || node.contains(document.activeElement)) return;
      const card = node.querySelector<HTMLElement>(".shop-brand-tile");
      const step = card ? card.offsetWidth + 16 : node.clientWidth * 0.82;
      const atEnd = node.scrollLeft + node.clientWidth >= node.scrollWidth - 8;
      node.scrollTo({ left: atEnd ? 0 : node.scrollLeft + step, behavior: "smooth" });
    }, 3600);
    return () => clearInterval(timer);
  }, []);

  const move = (direction: -1 | 1) => {
    const node = track.current;
    if (!node) return;
    const card = node.querySelector<HTMLElement>(".shop-brand-tile");
    const distance = card ? card.offsetWidth + 16 : Math.max(280, node.clientWidth * 0.82);
    node.scrollBy({ left: direction * distance, behavior: "smooth" });
  };

  return (
    <div className="shop-brand-carousel shop-shoe-deck">
      <div className="shop-brand-grid shop-shoe-deck-track" ref={track} role="list" aria-label={label} tabIndex={0}>{children}</div>
      <div className="shop-brand-controls" aria-label={label + " controls"}>
        <button type="button" className="shop-brand-nav" aria-label={"Previous " + label} onClick={() => move(-1)}>←</button>
        <button type="button" className="shop-brand-nav" aria-label={"Next " + label} onClick={() => move(1)}>→</button>
      </div>
    </div>
  );
}
