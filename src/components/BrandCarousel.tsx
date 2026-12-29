"use client";

import type { ReactNode } from "react";
import "./BrandCarousel.css";

export default function BrandCarousel({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="shop-brand-carousel shop-shoe-deck" aria-label={label}>
      <div className="shop-brand-grid shop-shoe-deck-track" role="list" aria-label={label}>
        {children}
      </div>
    </div>
  );
}
