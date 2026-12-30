const PREFIX = "vayro:catalogue";
const VERSION_KEY = `${PREFIX}:version`;
const ttl = 90;

function config() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}
async function command<T>(args: (string | number)[]): Promise<T | null> {
  const cfg = config();
  if (!cfg) return null;
  try {
    const response = await fetch(cfg.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
      cache: "no-store",
      signal: AbortSignal.timeout(1200),
    });
    if (!response.ok) return null;
    const payload = await response.json() as { result?: T };
    return payload.result ?? null;
  } catch {
    // Redis is an optimization, never a reason to make the shop unavailable.
    return null;
  }
}
async function version() {
  return (await command<string | number>(["GET", VERSION_KEY]))?.toString() ?? "1";
}
export async function cached<T>(key: string, seconds: number, load: () => Promise<T>): Promise<T> {
  const v = await version();
  const fullKey = `${PREFIX}:v${v}:${key}`;
  const hit = await command<string>(["GET", fullKey]);
  if (hit) {
    try { return JSON.parse(hit) as T; } catch { /* refresh malformed cache entries */ }
  }
  const value = await load();
  await command(["SET", fullKey, JSON.stringify(value), "EX", seconds]);
  return value;
}
export async function invalidateCatalogueCache() {
  await command(["INCR", VERSION_KEY]);
}
