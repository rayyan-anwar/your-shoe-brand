export type Pic = { url: string; alt: string; width: number; height: number; baseKey: string; widths: number[] };
/** AVIF and WebP at several widths with a JPEG fallback. Width/height are set so the page does not shift while loading; only the main image is eager. */
export default function ProductPicture({ img, sizes, priority = false }: { img: Pic; sizes: string; priority?: boolean }) {
  const set = (ext: string) => img.widths.map((w) => `/media/${img.baseKey}-${w}.${ext} ${w}w`).join(", ");
  return (<picture>{img.baseKey && <><source type="image/avif" srcSet={set("avif")} sizes={sizes} /><source type="image/webp" srcSet={set("webp")} sizes={sizes} /></>}
    <img src={img.url} alt={img.alt} width={img.width} height={img.height} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" style={{ maxWidth: "100%", height: "auto", display: "block", borderRadius: "var(--r-sm)" }} /></picture>);
}
