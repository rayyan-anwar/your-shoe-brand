import { createHash, createHmac } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

// Local storage is intended for development or hosts with a persistent volume.
// Vercel production/preview requires the optional Cloudflare R2 credentials below.
export const KEY_RE = /^[a-z0-9][a-z0-9_\-./]{0,200}$/;
export function safeKey(k: string) { if (!KEY_RE.test(k) || k.includes("..") || k.includes("//") || k.endsWith("/")) throw new Error("Invalid storage key"); return k; }
const root = () => path.resolve(process.env.STORAGE_DIR ?? "./storage");
const file = (k: string) => { const p = path.join(root(), safeKey(k)); if (!p.startsWith(root() + path.sep)) throw new Error("Invalid storage key"); return p; };
const MIME: Record<string, string> = { webp: "image/webp", avif: "image/avif", jpg: "image/jpeg", png: "image/png", pdf: "application/pdf" };
export const mimeFor = (k: string) => MIME[k.split(".").pop() ?? ""] ?? "application/octet-stream";
export function storageAvailable() {
  if (process.env.VERCEL !== "1") return true;
  return [process.env.R2_ACCOUNT_ID, process.env.R2_ACCESS_KEY_ID, process.env.R2_SECRET_ACCESS_KEY, process.env.R2_BUCKET_NAME].every(Boolean);
}

type R2Config = { account: string; access: string; secret: string; bucket: string };
function r2Config(): R2Config | null {
  const account = process.env.R2_ACCOUNT_ID, access = process.env.R2_ACCESS_KEY_ID;
  const secret = process.env.R2_SECRET_ACCESS_KEY, bucket = process.env.R2_BUCKET_NAME;
  if (![account, access, secret, bucket].some(Boolean)) return null;
  if (![account, access, secret, bucket].every(Boolean)) throw new Error("Cloudflare R2 storage is partially configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET_NAME.");
  return { account: account!, access: access!, secret: secret!, bucket: bucket! };
}
const hash = (v: Buffer | string) => createHash("sha256").update(v).digest("hex");
const hmac = (key: Buffer | string, value: string) => createHmac("sha256", key).update(value).digest();
const encodePath = (key: string) => key.split("/").map((part) => encodeURIComponent(part).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())).join("/");
async function r2Request(method: "GET" | "PUT" | "DELETE", key: string, body?: Buffer) {
  const cfg = r2Config();
  if (!cfg) throw new Error("Cloudflare R2 is not configured. Add the R2 storage environment variables before uploading files on Vercel.");
  const host = cfg.account + ".r2.cloudflarestorage.com";
  const uri = "/" + encodeURIComponent(cfg.bucket) + "/" + encodePath(safeKey(key));
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "") ;
  const date = amzDate.slice(0, 8);
  const payloadHash = hash(body ?? Buffer.alloc(0));
  const canonicalHeaders = `host:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = [method, uri, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = `${date}/auto/s3/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, hash(canonicalRequest)].join("\n");
  const dateKey = hmac("AWS4" + cfg.secret, date);
  const regionKey = hmac(dateKey, "auto");
  const serviceKey = hmac(regionKey, "s3");
  const signingKey = hmac(serviceKey, "aws4_request");
  const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");
  const authorization = `AWS4-HMAC-SHA256 Credential=${cfg.access}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  return fetch(`https://${host}${uri}`, {
    method,
    headers: {
      "x-amz-date": amzDate,
      "x-amz-content-sha256": payloadHash,
      Authorization: authorization,
      ...(method === "PUT" ? { "Content-Type": mimeFor(key) } : {}),
    },
    ...(body ? { body: new Uint8Array(body) } : {}),
    cache: "no-store",
  });
}

export const storage = {
  async put(key: string, data: Buffer) {
    safeKey(key);
    if (r2Config()) {
      const response = await r2Request("PUT", key, data);
      if (!response.ok) throw new Error(`Cloudflare R2 upload failed (${response.status}). Check bucket credentials and permissions.`);
      return;
    }
    if (process.env.VERCEL === "1") throw new Error("Persistent file storage is not configured. Add Cloudflare R2 credentials in Vercel before uploading product photos or documents.");
    const p = file(key); await fs.mkdir(path.dirname(p), { recursive: true }); await fs.writeFile(p, data);
  },
  async get(key: string) {
    safeKey(key);
    if (r2Config()) {
      const response = await r2Request("GET", key);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Cloudflare R2 read failed (${response.status}).`);
      return Buffer.from(await response.arrayBuffer());
    }
    if (process.env.VERCEL === "1") return null;
    try { return await fs.readFile(file(key)); } catch (e) { if ((e as NodeJS.ErrnoException).code === "ENOENT") return null; throw e; }
  },
  async remove(key: string) {
    safeKey(key);
    if (r2Config()) {
      const response = await r2Request("DELETE", key);
      if (!response.ok && response.status !== 404) throw new Error(`Cloudflare R2 delete failed (${response.status}).`);
      return;
    }
    if (process.env.VERCEL === "1") return;
    await fs.rm(file(key), { force: true });
  },
};
