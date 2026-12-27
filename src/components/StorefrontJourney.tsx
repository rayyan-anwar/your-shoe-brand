"use client";

import { type ReactNode } from "react";
import Link from "next/link";

export default function StorefrontJourney({ children }: { children: ReactNode }) {
  return (
    <div className="shop-hero-visual vayro-tile-board" aria-label="Explore VAYRO footwear">
      <Link href="/products" className="vayro-tile vayro-tile-feature">
        <div className="vayro-tile-eyebrow"><span>VAYRO / FOOTWEAR EDIT</span><span>01 — 04</span></div>
        <div className="vayro-tile-feature-image">{children}</div>
        <div className="vayro-tile-feature-caption">
          <span>THE DAILY ROTATION</span>
          <div><strong>Good shoes.<br/>Great days.</strong><small>Explore the collection <b>↗</b></small></div>
        </div>
      </Link>
      <Link href="/products?category=sneakers" className="vayro-tile vayro-tile-sneakers">
        <span className="vayro-tile-index">02 / SNEAKERS</span>
        <div className="vayro-tile-art sneaker-art" aria-hidden="true"><span/></div>
        <div className="vayro-tile-card-copy"><strong>Move<br/>your way.</strong><small>Everyday sneakers <b>↗</b></small></div>
      </Link>
      <Link href="/products" className="vayro-tile vayro-tile-market">
        <span className="vayro-tile-index">03 / THE LINE-UP</span>
        <div className="vayro-tile-art collection-art" aria-hidden="true"><span/><span/><span/></div>
        <div className="vayro-tile-card-copy"><strong>Brands worth<br/>knowing.</strong><small>Explore the line-up <b>↗</b></small></div>
      </Link>
      <Link href="/become-a-distributor" className="vayro-tile vayro-tile-business">
        <span className="vayro-tile-index">04 / SELL WITH US</span>
        <div className="vayro-tile-business-mark" aria-hidden="true">V.</div>
        <div className="vayro-tile-card-copy"><strong>Your brand<br/>belongs here.</strong><small>Become a seller <b>↗</b></small></div>
      </Link>
    </div>
  );
}
