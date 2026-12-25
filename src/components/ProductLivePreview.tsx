"use client";

import { useEffect, useState } from "react";
import ProductPicture, { type Pic } from "@/components/ProductPicture";
import ShoePlaceholder from "@/components/ShoePlaceholder";

export default function ProductLivePreview({ images, name }: { images: Pic[]; name: string }) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [dragStart, setDragStart] = useState<number | null>(null);
  const count = images.length;
  const current = images[active];

  useEffect(() => {
    if (!zoomed) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoomed(false);
      if (event.key === "ArrowRight") setActive((n) => (n + 1) % count);
      if (event.key === "ArrowLeft") setActive((n) => (n - 1 + count) % count);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomed, count]);

  const move = (direction: number) => setActive((n) => (n + direction + count) % count);
  const swipeEnd = (endX: number) => {
    if (dragStart !== null && Math.abs(endX - dragStart) > 42 && count > 1) move(endX < dragStart ? 1 : -1);
    setDragStart(null);
  };

  return (
    <section className="product-live-preview" aria-label={name + " interactive photo preview"}>
      <div
        className="product-preview-stage"
        onPointerDown={(event) => setDragStart(event.clientX)}
        onPointerUp={(event) => swipeEnd(event.clientX)}
        onPointerCancel={() => setDragStart(null)}
        onPointerLeave={() => setDragStart(null)}
      >
        {current ? <ProductPicture img={current} sizes="(min-width: 900px) 650px, 100vw" priority /> : <ShoePlaceholder label={name + " product image unavailable"} />}
        {count > 1 && <>
          <button type="button" className="preview-arrow preview-previous" onClick={() => move(-1)} aria-label="Previous product photo">‹</button>
          <button type="button" className="preview-arrow preview-next" onClick={() => move(1)} aria-label="Next product photo">›</button>
          <span className="preview-counter" aria-live="polite">{active + 1} / {count}</span>
        </>}
        {current && <button type="button" className="preview-zoom-trigger" onClick={() => setZoomed(true)}>Expand photo</button>}
      </div>
      {count > 1 && <div className="product-preview-thumbnails" aria-label="Choose product photo">
        {images.map((image, index) => <button key={image.url} type="button" className={index === active ? "preview-thumb is-active" : "preview-thumb"} onClick={() => setActive(index)} aria-label={"Show product photo " + (index + 1)} aria-pressed={index === active}>
          <ProductPicture img={image} sizes="88px" />
        </button>)}
      </div>}
      <p className="product-preview-hint">{count > 1 ? "Swipe, drag or use the arrows to explore product photos." : "Tap “Expand photo” to inspect the product image."}</p>
      {zoomed && current && <div className="product-preview-lightbox" role="dialog" aria-modal="true" aria-label={name + " enlarged photo"} onClick={() => setZoomed(false)}>
        <button type="button" className="preview-close" onClick={() => setZoomed(false)} aria-label="Close enlarged photo">×</button>
        {count > 1 && <button type="button" className="preview-arrow preview-previous" onClick={(event) => { event.stopPropagation(); move(-1); }} aria-label="Previous product photo">‹</button>}
        <div className="preview-lightbox-image" onClick={(event) => event.stopPropagation()}><ProductPicture img={current} sizes="100vw" priority /></div>
        {count > 1 && <button type="button" className="preview-arrow preview-next" onClick={(event) => { event.stopPropagation(); move(1); }} aria-label="Next product photo">›</button>}
        <span className="preview-lightbox-caption">{name} · {active + 1} / {count}</span>
      </div>}
    </section>
  );
}
