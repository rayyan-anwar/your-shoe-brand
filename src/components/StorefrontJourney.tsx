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
        <div className="vayro-tile-eyebrow"><span>VAYRO / FEATURED FOOTWEAR</span><span>01</span></div>
        <div className="vayro-tile-feature-image">{children}</div>
        <div className="vayro-tile-feature-caption">
          <span>THE DAILY ROTATION</span>
          <div><strong>Find your<br/>next favourite.</strong><small>Shop all footwear <b>↗</b></small></div>
        </div>
      </Link>

      <Link href="/products?category=sneakers" className="vayro-tile vayro-tile-sneakers">
        <span className="vayro-tile-index">02 / SNEAKERS</span>
        <div className="vayro-tile-photo">{sneakerImage}</div>
        <div className="vayro-tile-card-copy"><strong>Everyday<br/>sneakers.</strong><small>Shop sneakers <b>↗</b></small></div>
      </Link>

      <Link href="/products" className="vayro-tile vayro-tile-market">
        <span className="vayro-tile-index">03 / BRAND COLLECTION</span>
        <div className="vayro-tile-photo">{brandsImage}</div>
        <div className="vayro-tile-card-copy"><strong>Explore the<br/>brand line-up.</strong><small>Discover brands <b>↗</b></small></div>
      </Link>

      <Link href="/become-a-distributor" className="vayro-tile vayro-tile-business">
        <span className="vayro-tile-index">04 / SELL ON VAYRO</span>
        <div className="vayro-tile-photo">{sellerImage}</div>
        <div className="vayro-tile-card-copy"><strong>Bring your<br/>footwear brand.</strong><small>Become a seller <b>↗</b></small></div>
      </Link>
    </div>
  );
}
