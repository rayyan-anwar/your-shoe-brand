"use client";

import { useState } from "react";
import ShoePlaceholder from "@/components/ShoePlaceholder";

export default function BrandProductImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) return <ShoePlaceholder label={alt || "Footwear image unavailable"} />;
  return <img src={src} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
}
