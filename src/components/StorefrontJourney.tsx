"use client";

import { useMemo, type ReactNode } from "react";
import ProductPicture, { type Pic } from "@/components/ProductPicture";
import ShoePlaceholder from "@/components/ShoePlaceholder";
import BrandProductImage from "@/components/BrandProductImage";
import { officialBrandSlides, officialBrandStores, officialBrandProductPages } from "@/lib/brand-slides";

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

const money = (value: string) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
}).format(Number(value));

export default function StorefrontJourney({ items }: Props) {
  const slides = useMemo(() => {
    const live = items.map((item) => ({
      ...item, photo: null as string | null, destination: item.href, live: true,
    }));
    const liveBrands = new Set(live.map((item) => item.brand.trim().toLowerCase()));
    const discovery = officialBrandSlides
      .filter((item) => !liveBrands.has(item.brand.toLowerCase()))
      .map((item) => ({
        brand: item.brand, title: item.title,
        href: officialBrandProductPages[item.brand] ?? officialBrandStores[item.brand] ?? "https://www.google.com/search?q=" + encodeURIComponent(item.brand + " official store"),
        destination: officialBrandProductPages[item.brand] ?? officialBrandStores[item.brand] ?? "https://www.google.com/search?q=" + encodeURIComponent(item.brand + " official store"),
        price: null, image: null, photo: item.image, live: false,
      }));
    return [...live, ...discovery];
  }, [items]);

  const visible = Array.from({ length: Math.min(4, slides.length) }, (_, slot) =>
    slides.length ? slides[slot] : null
  );
  const tileClasses = ["vayro-tile-feature", "vayro-tile-sneakers", "vayro-tile-market", "vayro-tile-business"];

  return (
    <div className="shop-hero-visual vayro-tile-board" aria-label="Featured footwear brands and products">
      {visible.map((item, slot) => item ? (
        <a
          href={item.destination}
          target={item.live ? undefined : "_blank"}
          rel={item.live ? undefined : "noopener noreferrer"}
          className={`vayro-tile ${tileClasses[slot]}`}
          key={item.brand + "-" + item.title + "-" + slot}
          aria-label={item.live
            ? `View ${item.title} by ${item.brand} on VAYRO`
            : `Open ${item.brand} official online store`}
        >
          <div className={slot === 0 ? "vayro-tile-feature-image" : "vayro-tile-photo"}>
            {item.image ? <ProductPicture img={item.image} sizes="(min-width: 900px) 45vw, 90vw" priority={slot === 0} /> :
              item.photo ? <BrandProductImage src={item.photo} alt={item.brand + " " + item.title + " footwear"} /> :
              <ShoePlaceholder label={item.title + " product image"} />}
          </div>
          <div className={`vayro-tile-brand-lockup ${slot === 0 ? "vayro-lockup-vayro" : ""}`}>
            {slot === 0 && <span className="vayro-mark" aria-hidden="true">⌁</span>}
            <BrandWordmark>{item.brand || "VAYRO"}</BrandWordmark>
          </div>
          <div className={slot === 0 ? "vayro-tile-feature-caption" : "vayro-tile-card-copy"}>
            <strong>{item.title}</strong>
            <small>
              {item.live && item.price
                ? money(item.price) + " · VAYRO checkout"
                : item.live
                  ? "View product · VAYRO marketplace"
                  : "Official product page · Price & checkout at source"}
            </small>
          </div>
        </a>
      ) : null)}
    </div>
  );
}
