/** File types are decided from the file's own first bytes, never from the browser-supplied name or MIME type. SVG and anything else is refused. */
export type ImageKind = "jpg" | "png" | "webp";
export function sniffImage(b: Buffer): ImageKind | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  return null;
}
export function sniffDoc(b: Buffer): "pdf" | "jpg" | "png" | null { if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf"; const i = sniffImage(b); return i === "jpg" || i === "png" ? i : null; }
export const safeFilename = (n: string) => ((n.split(/[\\/]/).pop() ?? "file").replace(/[^\w.\- ]+/g, "_").slice(0, 80)) || "file";
