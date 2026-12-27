"use client";

import { type ReactNode } from "react";
import Link from "next/link";

export default function StorefrontJourney({ children }: { children: ReactNode }) {
  return (
    <div className="shop-hero-visual vayro-tile-board" aria-label="VAYRO footwear collection tiles">
      <Link href="/products" className="vayro-tile vayro-tile-feature">
        <div className="vayro-tile-eyebrow"><span>01 / THE COLLECTION</span><span>EXPLORE ↗</span></div>
        <div className="vayro-tile-feature-image">{children}</div>
        <div className="vayro-tile-feature-caption"><span>THE EVERYDAY EDIT</span><strong>Find your next<br/>favourite pair.</strong></div>
      </Link>
      <Link href="/categories/sneakers" className="vayro-tile vayro-tile-sneakers">
        <span className="vayro-tile-index">02 / STYLE</span>
        <strong>Sneakers<br/><i>with character.</i></strong>
        <span className="vayro-tile-arrow">↗</span>
        <div className="vayro-tile-orbit" aria-hidden="true"/>
      </Link>
      <Link href="/products" className="vayro-tile vayro-tile-market">
        <span className="vayro-tile-index">03 / DISCOVER</span>
        <strong>Many brands.<br/>One destination.</strong>
        <span className="vayro-tile-copy">Explore Indian labels and global footwear names.</span>
        <span className="vayro-tile-arrow">↗</span>
        <div className="vayro-tile-brand-marks" aria-hidden="true"><b>V.</b><b>NIKE</b><b>adidas</b></div>
      </Link>
      <Link href="/become-a-distributor" className="vayro-tile vayro-tile-business">
        <span className="vayro-tile-index">04 / BUSINESS</span>
        <strong>Make room<br/>for your brand.</strong>
        <span className="vayro-tile-copy">Sell and grow with VAYRO.</span>
        <span className="vayro-tile-arrow">↗</span>
      </Link>
    </div>
  );
}
