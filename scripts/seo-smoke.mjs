// Usage: SITE=https://www.example.com node scripts/seo-smoke.mjs http://localhost:3000   (needs a running server and a seeded database)
const base = process.argv[2] ?? "http://localhost:3000", site = (process.env.SITE ?? "").replace(/\/$/, "");
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); return c; };
const get = async (p, o = {}) => { const r = await fetch(base + p, { redirect: "manual", ...o }); return { r, s: r.status, t: await r.text() }; };
const m1 = (h, re) => h.match(re)?.[1];
const pages = ["/", "/products", "/products/mens-casual-shoe-mcs-101", "/categories/casual-shoes", "/become-a-distributor", "/contact", "/about", "/privacy-policy", "/shipping-policy", "/wholesale-terms", "/returns-policy", "/cancellation-policy", "/payment-terms", "/distributor-agreement"];
const noindex = ["/login", "/register"]; const titles = new Map(), descs = new Map();
for (const p of [...pages, ...noindex]) {
  const { s, t } = await get(p); if (!ok(s === 200, `${p}: status ${s}`)) continue;
  ok((t.match(/<h1[\s>]/g) ?? []).length === 1, `${p}: needs exactly one <h1> (found ${(t.match(/<h1[\s>]/g) ?? []).length})`);
  const title = m1(t, /<title>([^<]+)<\/title>/); ok(!!title, `${p}: no <title>`); if (title) { ok(!titles.has(title), `${p}: duplicate title "${title}" (also ${titles.get(title)})`); titles.set(title, p); }
  const d = m1(t, /<meta name="description" content="([^"]*)"/); ok(!!d, `${p}: no meta description`); if (d && pages.includes(p)) { ok(!descs.has(d), `${p}: duplicate description (also ${descs.get(d)})`); descs.set(d, p); }
  ok(/<html lang="en"/.test(t), `${p}: missing html lang`);
  ok([...t.matchAll(/<img\b[^>]*>/g)].every((x) => /\balt="/.test(x[0])), `${p}: <img> without alt`);
  if (noindex.includes(p)) { ok(/<meta name="robots" content="noindex/.test(t), `${p}: should be noindex`); continue; }
  const canon = [...t.matchAll(/<link rel="canonical" href="([^"]+)"/g)]; ok(canon.length === 1, `${p}: needs exactly one canonical (found ${canon.length})`);
  if (canon[0] && site) ok(canon[0][1] === site + (p === "/" ? "" : p), `${p}: canonical ${canon[0][1]}`);
  if (canon[0]) ok(!/localhost|staging/.test(canon[0][1]) || !site, `${p}: canonical points at a dev URL`);
  for (const k of ["og:title", "og:description", "og:url", "og:image", "og:site_name", "og:type", "twitter:card"]) ok(new RegExp(`<meta (property|name)="${k}"`).test(t), `${p}: missing ${k}`);
  for (const [, j] of t.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)) { try { const o = JSON.parse(j); ok(o["@context"] === "https://schema.org", `${p}: bad JSON-LD context`); if (o["@type"] === "Product") ok(!("offers" in o) && !("aggregateRating" in o), `${p}: product data must not invent offers or ratings`); } catch { ok(false, `${p}: invalid JSON-LD`); } }
  if (p.startsWith("/products/") || p.startsWith("/categories/") || LEGAL(p)) ok(/"BreadcrumbList"/.test(t) && /aria-label="Breadcrumb"/.test(t), `${p}: breadcrumbs (visible + data) missing`);
}
function LEGAL(p) { return ["/about", "/privacy-policy", "/shipping-policy", "/wholesale-terms", "/returns-policy", "/cancellation-policy", "/payment-terms", "/distributor-agreement"].includes(p); }
{ const prod = (await get("/products/mens-casual-shoe-mcs-101")).t, list = (await get("/products")).t;
  ok(/<picture>/.test(prod) && /type="image\/avif"/.test(prod) && /type="image\/webp"/.test(prod), "product page: <picture> with AVIF/WebP missing");
  ok(/<img[^>]+alt="Sample placeholder image/.test(prod) && /width="\d+"/.test(prod) && /height="\d+"/.test(prod), "product page: image alt/width/height missing");
  ok(/fetchPriority="high"|fetchpriority="high"/.test(prod) && !/loading="lazy"[^>]*fetchpriority="high"/.test(prod), "main product image should be eager and high priority");
  ok(/<picture>/.test(list) && /loading="lazy"/.test(list), "product list: lazy-loaded pictures missing");
  const m = prod.match(/src="(\/media\/[^"]+-fb\.jpg)"/); ok(!!m, "no /media fallback image"); if (m) { const r = await get(m[1]); ok(r.s === 200 && (r.r.headers.get("content-type") ?? "") === "image/jpeg", "fallback image not served"); }
  const w = prod.match(/srcSet="(\/media\/[^ ]+-\d+\.webp)/i) ?? prod.match(/srcset="(\/media\/[^ ]+-\d+\.webp)/i); ok(!!w, "no webp srcset"); if (w) { const r = await get(w[1]); ok(r.s === 200 && (r.r.headers.get("content-type") ?? "") === "image/webp", "webp not served"); } }
const rb = await get("/robots.txt"); ok(rb.s === 200 && /Disallow: \/admin/.test(rb.t) && /Disallow: \/dashboard/.test(rb.t) && /Disallow: \/api\//.test(rb.t), "robots.txt: missing private-route rules"); if (site) ok(rb.t.includes(`Sitemap: ${site}/sitemap.xml`), "robots.txt: sitemap line wrong");
const sm = await get("/sitemap.xml"); const locs = [...sm.t.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]);
ok(sm.s === 200 && /<urlset/.test(sm.t) && locs.length >= 14, `sitemap.xml: invalid or too short (${locs.length} urls)`); ok(locs.every((u) => !/admin|dashboard|login|register|reset-password|\/api\//.test(u)), "sitemap.xml: lists a private URL"); ok(locs.every((u) => !site || u.startsWith(site + "/")), "sitemap.xml: non-absolute or wrong-domain URL"); ok(locs.some((u) => u.endsWith("/products/mens-casual-shoe-mcs-101")), "sitemap.xml: published product missing");
const og = await get("/opengraph-image"); ok(og.s === 200 && (og.r.headers.get("content-type") ?? "").includes("image/png"), "default Open Graph image missing");
for (const p of ["/definitely-missing", "/no/such/path"]) { const { s, t } = await get(p); ok(s === 404, `${p}: expected real 404, got ${s}`); ok(/could not be found/.test(t) && (t.match(/<h1[\s>]/g) ?? []).length === 1 && /href="\/products"/.test(t) && /href="\/contact"/.test(t), `${p}: 404 page missing content or links`); }
// Known limitation (see docs/TROUBLESHOOTING.md): for a missing product/category the status and noindex are correct but the visible 404 text is rendered after JavaScript loads.
for (const p of ["/products/does-not-exist", "/categories/does-not-exist"]) { const { s, t } = await get(p); ok(s === 404, `${p}: expected real 404, got ${s}`); ok(/<meta name="robots" content="noindex/.test(t), `${p}: 404 should be noindex`); }
for (const p of ["/admin", "/dashboard", "/admin/orders"]) { const { s, r } = await get(p); ok(s === 307 && (r.headers.get("location") ?? "").startsWith("/login"), `${p}: should redirect to /login (got ${s})`); }
ok((await get("/api/me")).s === 401, "/api/me should be 401 when signed out");
const redir = process.env.REDIRECT_FROM; if (redir) { const a = await get(`${redir}?utm=1`); ok(a.s === 301, `redirect ${redir}: expected 301, got ${a.s}`); ok((a.r.headers.get("location") ?? "").includes("utm=1"), `redirect ${redir}: query string not preserved (${a.r.headers.get("location")})`); }
console.log(`${pages.length + noindex.length} pages, robots, sitemap (${locs.length} urls), OG image, 404s and guards checked`);
if (fails.length) { console.log("FAILED:\n- " + fails.join("\n- ")); process.exit(1); } else console.log("ALL SEO CHECKS PASSED");
