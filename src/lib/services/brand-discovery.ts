import { normalizeBrandName, nextDiscoveryOffset, productFingerprint } from "@/lib/brand-discovery-utils";
import { lookup } from "node:dns/promises";
import { z } from "zod";
import { db } from "@/lib/db";

export const sourceInput = z.object({
  name: z.string().trim().min(2).max(120),
  sourceType: z.enum(["BRAND_DIRECTORY", "PRODUCT_FEED", "OFFICIAL_FEED", "AFFILIATE_FEED", "PARTNER_API"]),
  baseUrl: z.string().url().max(2048),
  countryCode: z.string().trim().length(2).optional().or(z.literal("")),
  termsUrl: z.string().url().max(2048).optional().or(z.literal("")),
  permittedUse: z.enum(["METADATA_ONLY", "LICENSED_IMAGES", "FEED_IMPORT"]).default("METADATA_ONLY"),
});
type DiscoveryEntry = { title: string; url: string; description: string; image: string; model: string; price: unknown; currency: string; countryCode?: string | null };
const clean = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const tag = (s: string, name: string) => {
  const m = s.match(new RegExp("<(?:[\\w.-]+:)?"+name+"(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?"+name+">", "i"));
  return m ? clean(m[1]) : "";
};
async function safeFeedUrl(value: string) {
  const u = new URL(value);
  if (u.protocol !== "https:" || u.username || u.password || u.port && u.port !== "443") throw new Error("Only public HTTPS feeds on the default port are allowed.");
  const host = u.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || /^\d+(\.\d+){3}$/.test(host) || host.includes(":")) throw new Error("Private or literal-IP feed hosts are not allowed.");
  const addresses = await lookup(host, { all: true, verbatim: true });
  const isPrivate = (address: string, family: number) => {
    if (family === 4) { const p = address.split(".").map(Number); return p[0] === 0 || p[0] === 10 || p[0] === 127 || p[0] >= 224 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || (p[0] === 198 && (p[1] === 18 || p[1] === 19)); }
    const a = address.toLowerCase(); return !(a.startsWith("2") || a.startsWith("3")) || a === "::1" || a.startsWith("fc") || a.startsWith("fd") || a.startsWith("fe8") || a.startsWith("fe9") || a.startsWith("fea") || a.startsWith("feb") || a.startsWith("::ffff:");
  };
  if (!addresses.length || addresses.some(({ address, family }) => isPrivate(address, family))) throw new Error("Feed host resolves to a private or non-public IP address.");
  return u;
}
async function readFeed(url: string): Promise<DiscoveryEntry[]> {
  const u = await safeFeedUrl(url);
  const response = await fetch(u, { headers: { accept: "application/feed+json, application/json, application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9" }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Feed returned HTTP " + response.status);
  const type = response.headers.get("content-type") ?? "";
  const body = await response.text();
  if (body.length > 2_000_000) throw new Error("Feed exceeds the 2 MB safety limit.");
  if (type.includes("json") || body.trimStart().startsWith("{")) {
    const json = JSON.parse(body) as { items?: Array<Record<string, unknown>>; products?: Array<Record<string, unknown>>; brands?: Array<Record<string, unknown>> };
    const rows = json.items ?? json.products ?? json.brands ?? [];
    return rows.slice(0, 200).map((r) => ({ title: String(r.title ?? r.name ?? "").trim(), url: String(r.url ?? r.external_url ?? r.link ?? "").trim(), description: String(r.description ?? r.summary ?? "").slice(0, 2000), image: String(r.image ?? r.image_url ?? "").trim(), model: String(r.sku ?? r.model ?? r.product_id ?? "").trim(), price: r.price ?? r.offerPrice ?? null, currency: String(r.currency ?? "INR").slice(0, 3) })).filter((r) => r.title && r.url);
  }
  if (!/<(?:rss|feed|rdf:RDF)/i.test(body)) throw new Error("Unsupported feed format. Use RSS, Atom or JSON with items/products/brands.");
  const blocks = [...body.matchAll(/<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi)].slice(0, 200);
  return blocks.map((m) => {
    const b = m[1], link = b.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*\/?\s*>/i)?.[1] ?? tag(b, "link") ?? tag(b, "guid");
    const priceRaw = tag(b, "price");
    return { title: tag(b, "title"), url: link.trim(), description: tag(b, "description").slice(0, 2000), image: b.match(/<(?:enclosure|media:content|media:thumbnail)\b[^>]*url=["']([^"']+)["']/i)?.[1] ?? "", model: tag(b, "sku") || tag(b, "product_id"), price: priceRaw ? Number(priceRaw.replace(/[^\d.]/g, "")) : null, currency: "INR" };
  }).filter((r) => r.title && r.url);
}
async function readWikidata(offset: number): Promise<DiscoveryEntry[]> {
  const query = `SELECT DISTINCT ?brand ?brandLabel ?countryCode WHERE {
    ?product wdt:P31/wdt:P279* wd:Q161928 ; wdt:P176 ?brand .
    ?brand rdfs:label ?brandLabel . FILTER(LANG(?brandLabel) = "en")
    OPTIONAL { ?brand (wdt:P17|wdt:P495) ?country . ?country wdt:P297 ?countryCode . }
  } ORDER BY LCASE(STR(?brandLabel)) ?brand LIMIT 250 OFFSET ${offset}`;
  const url = new URL("https://query-next.wikidata.org/sparql");
  url.searchParams.set("query", query);
  url.searchParams.set("timeout", "20s");
  const response = await fetch(url, { headers: { accept: "application/sparql-results+json", "user-agent": "VAYRO-Brand-Discovery/1.0" }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Wikidata returned HTTP " + response.status);
  const data = await response.json() as { results?: { bindings?: Array<{ brand?: { value?: string }; brandLabel?: { value?: string }; countryCode?: { value?: string } }> } };
  return (data.results?.bindings ?? []).map((row) => ({ title: row.brandLabel?.value?.trim() ?? "", url: (row.brand?.value ?? "").replace(/^http:\/\/www\\.wikidata\\.org\\//, "https://www.wikidata.org/"), description: "Discovered through Wikidata footwear manufacturer statements.", image: "", model: "", price: null, currency: "INR", countryCode: row.countryCode?.value?.toUpperCase() ?? null })).filter((row) => row.title && row.url);
}
function canonicalExternalUrl(raw: string, sourceUrl: string) {
  try {
    const u = new URL(raw, sourceUrl);
    if (u.protocol !== "https:" || u.username || u.password) return "";
    return u.toString().slice(0, 2048);
  } catch { return ""; }
}

export async function registerSource(input: z.infer<typeof sourceInput>, actorId: string) {
  const u = await safeFeedUrl(input.baseUrl);
  const source = await db.brandSource.create({ data: { name: input.name, sourceType: input.sourceType, baseUrl: u.toString(), countryCode: input.countryCode?.toUpperCase() || null, termsUrl: input.termsUrl || null, permittedUse: input.permittedUse, trustLevel: "UNVERIFIED", enabled: false } });
  await db.auditLog.create({ data: { actorId, action: "brand_discovery.source.create", entityType: "BrandSource", entityId: source.id, metadata: { sourceType: source.sourceType, host: u.host } } });
  return source;
}

export async function runDiscovery(sourceId?: string) {
  const sources = await db.brandSource.findMany({ where: { enabled: true, ...(sourceId ? { id: sourceId } : {}) }, orderBy: [{ lastCheckedAt: { sort: "asc", nulls: "first" } }, { createdAt: "asc" }], take: 4 });
  const results = [];
  for (const source of sources) {
    const run = await db.catalogueDiscoveryRun.create({ data: { sourceId: source.id } });
    try {
      const sourceConfig = source.config && typeof source.config === "object" && !Array.isArray(source.config) ? source.config as Record<string, unknown> : {};
      const wikidataOffset = Number.isSafeInteger(sourceConfig.offset) && Number(sourceConfig.offset) >= 0 ? Number(sourceConfig.offset) : 0;
      const entries = source.sourceType === "WIKIDATA" ? await readWikidata(wikidataOffset) : await readFeed(source.baseUrl);
      let brandsFound = 0, productsFound = 0;
      if (source.sourceType === "BRAND_DIRECTORY" || source.sourceType === "WIKIDATA") {
        for (const entry of entries) {
          const normalizedName = normalizeBrandName(entry.title);
          if (!normalizedName) continue;
          await db.brandDiscoveryCandidate.upsert({ where: { sourceId_normalizedName: { sourceId: source.id, normalizedName } }, create: { sourceId: source.id, externalKey: canonicalExternalUrl(entry.url, source.baseUrl) || null, name: entry.title.slice(0, 120), normalizedName, countryCode: entry.countryCode ?? source.countryCode, officialUrl: source.sourceType === "WIKIDATA" ? null : canonicalExternalUrl(entry.url, source.baseUrl) || null, confidence: source.sourceType === "WIKIDATA" ? 35 : 20, evidence: { feedUrl: source.baseUrl, title: entry.title, description: entry.description, discoveredBy: source.sourceType === "WIKIDATA" ? "wikidata" : "feed", externalEntityUrl: entry.url } }, update: { externalKey: canonicalExternalUrl(entry.url, source.baseUrl) || undefined, officialUrl: source.sourceType === "WIKIDATA" ? undefined : canonicalExternalUrl(entry.url, source.baseUrl) || undefined, countryCode: "countryCode" in entry ? entry.countryCode ?? source.countryCode : source.countryCode, evidence: { feedUrl: source.baseUrl, title: entry.title, description: entry.description, discoveredBy: source.sourceType === "WIKIDATA" ? "wikidata" : "feed", externalEntityUrl: entry.url }, discoveredAt: new Date() } });
          brandsFound++;
        }
      } else {
        const brandName = source.name.trim();
        const normalizedName = normalizeBrandName(brandName);
        const brand = await db.brandDiscoveryCandidate.upsert({ where: { sourceId_normalizedName: { sourceId: source.id, normalizedName } }, create: { sourceId: source.id, name: brandName, normalizedName, countryCode: source.countryCode, officialUrl: null, confidence: source.trustLevel === "VERIFIED" || source.trustLevel === "PARTNER" ? 70 : 30, evidence: { feedUrl: source.baseUrl, sourceTrust: source.trustLevel } }, update: {} });
        brandsFound = 1;
        for (const entry of entries) {
          const productUrl = canonicalExternalUrl(entry.url, source.baseUrl);
          if (!productUrl) continue;
          const fp = productFingerprint(entry.title, entry.model, productUrl);
          const imageUrl = entry.image ? canonicalExternalUrl(entry.image, source.baseUrl) : "";
          const numericPrice = typeof entry.price === "number" && Number.isFinite(entry.price) && entry.price >= 0 ? entry.price : null;
          await db.productDiscoveryCandidate.upsert({ where: { brandCandidateId_fingerprint: { brandCandidateId: brand.id, fingerprint: fp } }, create: { brandCandidateId: brand.id, externalKey: entry.model || null, sourceUrl: productUrl, name: entry.title.slice(0, 180), modelNumber: entry.model.slice(0, 80) || null, description: entry.description || null, currency: entry.currency || "INR", listedPrice: numericPrice, imageUrl: imageUrl || null, imageLicense: "UNKNOWN", imageRightsUrl: null, fingerprint: fp, evidence: { feedUrl: source.baseUrl, sourceTrust: source.trustLevel, permittedUse: source.permittedUse } }, update: { sourceUrl: productUrl, name: entry.title.slice(0, 180), description: entry.description || undefined, listedPrice: numericPrice, currency: entry.currency || "INR", discoveredAt: new Date() } });
          productsFound++;
        }
      }
      await db.catalogueDiscoveryRun.update({ where: { id: run.id }, data: { status: "SUCCEEDED", finishedAt: new Date(), brandsFound, productsFound, summary: { entries: entries.length } } });
      await db.brandSource.update({ where: { id: source.id }, data: { lastCheckedAt: new Date(), lastSuccessAt: new Date(), failureCount: 0, ...(source.sourceType === "WIKIDATA" ? { config: { offset: nextDiscoveryOffset(wikidataOffset, entries.length) } } : {}) } });
      results.push({ sourceId: source.id, status: "SUCCEEDED", brandsFound, productsFound });
    } catch (error) {
      const message = error instanceof Error ? error.message.slice(0, 500) : "Unknown feed error";
      await db.catalogueDiscoveryRun.update({ where: { id: run.id }, data: { status: "FAILED", finishedAt: new Date(), errorCount: 1, errorMessage: message } });
      await db.brandSource.update({ where: { id: source.id }, data: { lastCheckedAt: new Date(), failureCount: { increment: 1 }, enabled: source.failureCount >= 4 ? false : source.enabled } });
      results.push({ sourceId: source.id, status: "FAILED", error: message });
    }
  }
  return { sourcesChecked: sources.length, results };
}
