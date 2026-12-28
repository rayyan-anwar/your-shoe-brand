// Shared, database-backed fixed-window limiter for serverless instances; keep the local helper for deterministic unit tests.
import { createHash } from "node:crypto";
import { db } from "./db";
const hits = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number, now = Date.now()) {
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return { ok: false, retryAfter: Math.max(1, Math.ceil((windowMs - (now - arr[0])) / 1000)) }; }
  arr.push(now); hits.set(key, arr);
  if (hits.size > 10000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > 3600000) hits.delete(k);
  return { ok: true, retryAfter: 0 };
}
export const _resetRateLimits = () => hits.clear();


let lastCleanup = 0;
export async function sharedRateLimit(key: string, max: number, windowMs: number, now = Date.now()) {
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const fingerprint = createHash("sha256").update(`${process.env.IP_HASH_SALT ?? process.env.CRON_SECRET ?? "vayro-rate-limit"}:${key}`).digest("hex").slice(0, 32);
  const bucketKey = `rl:${fingerprint}:${windowStart}`;
  const bucket = await db.counter.upsert({ where: { key: bucketKey }, create: { key: bucketKey, value: 1 }, update: { value: { increment: 1 } } });
  if (now - lastCleanup > 60 * 60_000) {
    lastCleanup = now;
    void db.$executeRaw`DELETE FROM "Counter" WHERE "key" LIKE 'rl:%' AND split_part("key", ':', 3)::bigint < ${now - 7 * 24 * 60 * 60_000}`.catch(() => undefined);
  }
  return bucket.value > max
    ? { ok: false, retryAfter: Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000)) }
    : { ok: true, retryAfter: 0 };
}
