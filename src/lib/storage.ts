import { promises as fs } from "node:fs";
import path from "node:path";
// Local-disk storage behind a tiny interface. Use a persistent disk/volume: serverless file systems are wiped. An S3-compatible driver is not built (see docs/DEPLOYMENT.md).
export const KEY_RE = /^[a-z0-9][a-z0-9_\-./]{0,200}$/;
export function safeKey(k: string) { if (!KEY_RE.test(k) || k.includes("..") || k.includes("//") || k.endsWith("/")) throw new Error("Invalid storage key"); return k; }
const root = () => path.resolve(process.env.STORAGE_DIR ?? "./storage");
const file = (k: string) => { const p = path.join(root(), safeKey(k)); if (!p.startsWith(root() + path.sep)) throw new Error("Invalid storage key"); return p; };
export const storage = {
  async put(key: string, data: Buffer) { const p = file(key); await fs.mkdir(path.dirname(p), { recursive: true }); await fs.writeFile(p, data); },
  async get(key: string) { try { return await fs.readFile(file(key)); } catch (e) { if ((e as NodeJS.ErrnoException).code === "ENOENT") return null; throw e; } },
  async remove(key: string) { await fs.rm(file(key), { force: true }); },
};
const MIME: Record<string, string> = { webp: "image/webp", avif: "image/avif", jpg: "image/jpeg", png: "image/png", pdf: "application/pdf" };
export const mimeFor = (k: string) => MIME[k.split(".").pop() ?? ""] ?? "application/octet-stream";
