"use client";

import { useRef, type ReactNode } from "react";

export default function BrandCarousel({ children, label }: { children: ReactNode; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const move = (direction: -1 | 1) => {
    const node = track.current;
    if (!node) return;
    const card = node.querySelector<HTMLElement>(".shop-brand-tile");
    const distance = card ? card.offsetWidth + 16 : Math.max(280, node.clientWidth * 0.8);
    node.scrollBy({ left: direction * distance * 2, behavior: "smooth" });
  };

  return (
    <div className="shop-brand-carousel">
      <div className="shop-brand-grid" ref={track} role="list" aria-label={label}>{children}</div>
      <div className="shop-brand-controls" aria-label={label + " controls"}>
        <button type="button" className="shop-brand-nav" aria-label={"Scroll " + label + " left"} onClick={() => move(-1)}>←</button>
        <button type="button" className="shop-brand-nav" aria-label={"Scroll " + label + " right"} onClick={() => move(1)}>→</button>
      </div>
    </div>
  );
}
