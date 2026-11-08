// In-memory sliding window. Per server instance only: use a shared store (Redis/Upstash) when running multiple instances.
const hits = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number, now = Date.now()) {
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return { ok: false, retryAfter: Math.max(1, Math.ceil((windowMs - (now - arr[0])) / 1000)) }; }
  arr.push(now); hits.set(key, arr);
  if (hits.size > 10000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > 3600000) hits.delete(k);
  return { ok: true, retryAfter: 0 };
}
export const _resetRateLimits = () => hits.clear();
