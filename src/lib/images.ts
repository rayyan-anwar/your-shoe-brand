import { createHash } from "node:crypto";
import sharp from "sharp";
import { HttpError } from "./http";
import { sniffImage } from "./uploads";
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const WIDTHS = [320, 640, 960, 1600];
export type Processed = { hash: string; width: number; height: number; widths: number[]; files: { name: string; data: Buffer }[]; original: { name: string; data: Buffer } };
/** Re-encodes an upload into responsive AVIF and WebP sizes plus a JPEG fallback. EXIF (including GPS) is stripped from every public file; the untouched original is kept privately. */
export async function processProductImage(buf: Buffer): Promise<Processed> {
  if (buf.length > MAX_IMAGE_BYTES) throw new HttpError(413, "Image is too large (limit 8 MB).", "TOO_LARGE");
  const kind = sniffImage(buf); if (!kind) throw new HttpError(415, "Upload a JPEG, PNG or WebP photo.", "BAD_IMAGE");
  const open = () => sharp(buf, { limitInputPixels: 40_000_000, failOn: "error" }).rotate();
  let w: number, h: number;
  try { const m = await sharp(buf, { limitInputPixels: 40_000_000 }).metadata(); const swap = (m.orientation ?? 1) >= 5; w = (swap ? m.height : m.width) ?? 0; h = (swap ? m.width : m.height) ?? 0; } catch { throw new HttpError(422, "That image could not be read.", "BAD_IMAGE"); }
  if (w < 300 || h < 300) throw new HttpError(422, "Image must be at least 300 × 300 pixels.", "TOO_SMALL");
  const widths = [...new Set([...WIDTHS.filter((x) => x < w), Math.min(w, 1600)])].sort((a, b) => a - b);
  const files: Processed["files"] = [];
  try {
    for (const x of widths) {
      files.push({ name: `${x}.webp`, data: await open().resize({ width: x, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer() });
      files.push({ name: `${x}.avif`, data: await open().resize({ width: x, withoutEnlargement: true }).avif({ quality: 50, effort: 3 }).toBuffer() });
    }
    const fb = [...widths].reverse().find((x) => x <= 960) ?? widths[0];
    files.push({ name: "fb.jpg", data: await open().resize({ width: fb, withoutEnlargement: true }).flatten({ background: "#ffffff" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer() });
    return { hash: createHash("sha256").update(buf).digest("hex").slice(0, 16), width: fb, height: Math.round((h * fb) / w), widths, files, original: { name: `orig.${kind}`, data: buf } };
  } catch (e) { if (e instanceof HttpError) throw e; throw new HttpError(422, "That image could not be processed.", "BAD_IMAGE"); }
}
