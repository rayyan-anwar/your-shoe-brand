"use client";

import { type ReactNode } from "react";
import Link from "next/link";

type Props = {
  children: ReactNode;
  sneakerImage: ReactNode;
  brandsImage: ReactNode;
  sellerImage: ReactNode;
};

function BrandWordmark({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`vayro-brand-wordmark ${className}`}>{children}</span>;
}

export default function StorefrontJourney({ children, sneakerImage, brandsImage, sellerImage }: Props) {
  return (
    <div className="shop-hero-visual vayro-tile-board" aria-label="Shop footwear brands">
      <Link href="/products" className="vayro-tile vayro-tile-feature">
        <div className="vayro-tile-feature-image">{children}</div>
        <div className="vayro-tile-brand-lockup vayro-lockup-vayro">
          <span className="vayro-mark" aria-hidden="true">⌁</span>
          <BrandWordmark>VAYRO</BrandWordmark>
        </div>
        <div className="vayro-tile-feature-caption">
          <strong>Footwear for<br/>every step.</strong>
          <small>Shop collection <b>↗</b></small>
        </div>
      </Link>

      <Link href="/products?brand=adidas" className="vayro-tile vayro-tile-sneakers">
        <div className="vayro-tile-photo">{sneakerImage}</div>
        <div className="vayro-tile-brand-lockup"><BrandWordmark className="vayro-wordmark-adidas">adidas</BrandWordmark></div>
        <div className="vayro-tile-card-copy"><strong>Originals &<br/>everyday sneakers.</strong><small>Shop adidas <b>↗</b></small></div>
      </Link>

      <Link href="/products?brand=nike" className="vayro-tile vayro-tile-market">
        <div className="vayro-tile-photo">{brandsImage}</div>
        <div className="vayro-tile-brand-lockup"><BrandWordmark className="vayro-wordmark-nike">NIKE</BrandWordmark></div>
        <div className="vayro-tile-card-copy"><strong>Sport-inspired<br/>street style.</strong><small>Shop Nike <b>↗</b></small></div>
      </Link>

      <Link href="/products?brand=woodland" className="vayro-tile vayro-tile-business">
        <div className="vayro-tile-photo">{sellerImage}</div>
        <div className="vayro-tile-brand-lockup"><BrandWordmark className="vayro-wordmark-woodland">WOODLAND</BrandWordmark></div>
        <div className="vayro-tile-card-copy"><strong>Made for the<br/>outdoors.</strong><small>Shop Woodland <b>↗</b></small></div>
      </Link>
    </div>
  );
}
