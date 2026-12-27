"use client";

import { type ReactNode } from "react";
import Link from "next/link";

type Props = {
  children: ReactNode;
  sneakerImage: ReactNode;
  brandsImage: ReactNode;
  sellerImage: ReactNode;
};

export default function StorefrontJourney({ children, sneakerImage, brandsImage, sellerImage }: Props) {
  return (
    <div className="shop-hero-visual vayro-tile-board" aria-label="Explore VAYRO footwear">
      <Link href="/products" className="vayro-tile vayro-tile-feature">
        <div className="vayro-tile-eyebrow"><span>VAYRO / EDIT 001</span><span>01 — FEATURED</span></div>
        <div className="vayro-tile-feature-image">{children}</div>
        <div className="vayro-tile-glass-note"><span>THE DAILY ROTATION</span><b>CURATED FOOTWEAR</b></div>
        <div className="vayro-tile-feature-caption">
          <span>THE VAYRO COLLECTION</span>
          <div><strong>Find your<br/>next favourite.</strong><small>Explore the collection <b>↗</b></small></div>
        </div>
      </Link>

      <Link href="/products?category=sneakers" className="vayro-tile vayro-tile-sneakers">
        <span className="vayro-tile-index">02 / SNEAKER EDIT</span>
        <div className="vayro-tile-photo">{sneakerImage}</div>
        <div className="vayro-tile-glass-note"><span>EVERYDAY COMFORT</span><b>01 / 03</b></div>
        <div className="vayro-tile-card-copy"><strong>Move in<br/>your own style.</strong><small>Shop sneakers <b>↗</b></small></div>
      </Link>

      <Link href="/products" className="vayro-tile vayro-tile-market">
        <span className="vayro-tile-index">03 / BRAND DIRECTORY</span>
        <div className="vayro-tile-photo">{brandsImage}</div>
        <div className="vayro-tile-glass-note"><span>INDIAN & GLOBAL LABELS</span><b>DISCOVER</b></div>
        <div className="vayro-tile-card-copy"><strong>Names worth<br/>knowing.</strong><small>Explore brands <b>↗</b></small></div>
      </Link>

      <Link href="/become-a-distributor" className="vayro-tile vayro-tile-business">
        <span className="vayro-tile-index">04 / PARTNER WITH US</span>
        <div className="vayro-tile-photo">{sellerImage}</div>
        <div className="vayro-tile-glass-note"><span>FOR BRANDS & SELLERS</span><b>VAYRO PARTNERS</b></div>
        <div className="vayro-tile-card-copy"><strong>Put your brand<br/>in the spotlight.</strong><small>Start selling <b>↗</b></small></div>
      </Link>
    </div>
  );
}
