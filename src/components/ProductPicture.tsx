"use client";

import { useState } from "react";
export type Pic = { url: string; alt: string; width: number; height: number; baseKey: string; widths: number[] };
import ShoePlaceholder from "@/components/ShoePlaceholder";

/** Responsive product image with a branded fallback for missing or broken media URLs. */
export default function ProductPicture({ img, sizes, priority = false }: { img: Pic; sizes: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed || !img.url) {
    return <ShoePlaceholder label={img.alt || "Footwear image unavailable"} />;
  }
  const set = (ext: string) => img.widths.map((w) => `/media/${img.baseKey}-${w}.${ext} ${w}w`).join(", ");
  return (
    <picture>
      {img.baseKey && <>
        <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
        <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
      </>}
      <img
        src={img.url}
        alt={img.alt}
        width={img.width}
        height={img.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        onError={() => setFailed(true)}
        style={{ maxWidth: "100%", height: "auto", display: "block", borderRadius: "var(--r-sm)" }}
      />
    </picture>
  );
}
