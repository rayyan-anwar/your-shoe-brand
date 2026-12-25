import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { ROBOTS_DISALLOW, STATIC_PATHS, breadcrumbLd, buildSitemap, organizationLd, pageMeta, productLd, safeJsonLd } from "../src/lib/seo";
import { LEGAL, LEGAL_SLUGS } from "../src/lib/legal-defaults";
import { LEGAL_LINKS, absoluteUrl, baseUrl } from "../src/lib/site";
import { isValidGaId, parseConsent, serializeConsent } from "../src/lib/consent";
import { validateRedirects } from "../src/lib/redirects";
import { parseBody } from "../src/lib/content";
import { render } from "../src/lib/email-templates";
import { can } from "../src/lib/rbac";
import { contactSchema } from "../src/lib/validation";

const B = "https://www.example.com";
describe("site url", () => {
  const old = process.env.NEXT_PUBLIC_SITE_URL; afterEach(() => { process.env.NEXT_PUBLIC_SITE_URL = old; });
  it("never falls back to localhost or a staging guess", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL; expect(baseUrl()).toBeNull(); expect(absoluteUrl("/x")).toBe("/x");
    process.env.NEXT_PUBLIC_SITE_URL = "not a url"; expect(baseUrl()).toBeNull();
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.example.com///"; expect(baseUrl()).toBe(B); expect(absoluteUrl("/a", baseUrl())).toBe(`${B}/a`);
  });
});
describe("metadata and structured data", () => {
  it("builds canonical, Open Graph and Twitter metadata", () => {
    const m = pageMeta({ title: "Contact Sales", description: "d", path: "/contact" }); expect(m.alternates?.canonical).toBe("/contact");
    expect(m.openGraph).toMatchObject({ title: "Contact Sales | YOUR SHOE BRAND", url: "/contact", siteName: "YOUR SHOE BRAND", type: "website" }); expect(m.twitter).toMatchObject({ card: "summary_large_image" });
    expect(pageMeta({ title: "Home", description: "d", path: "/", absoluteTitle: true }).title).toEqual({ absolute: "Home" });
    expect(pageMeta({ title: "x", description: "d", path: "/p", noindex: true }).robots).toMatchObject({ index: false });
  });
  it("escapes JSON-LD so it cannot close the script tag", () => { const s = safeJsonLd({ n: "</script><script>alert(1)</script>&" }); expect(s).not.toContain("<"); expect(JSON.parse(s).n).toContain("</script>"); });
  it("builds breadcrumb, organization and product data without invented facts", () => {
    const b = breadcrumbLd([{ name: "Home", path: "/" }, { name: "Products", path: "/products" }], B); expect(b.itemListElement.map((i) => [i.position, i.item])).toEqual([[1, `${B}/`], [2, `${B}/products`]]);
    const o = organizationLd({ legalName: "Acme Footwear", address: "1 Road, Kochi" }, B); expect(o).toMatchObject({ "@type": "Organization", name: "Acme Footwear", url: B }); expect(o).not.toHaveProperty("telephone"); expect(o).not.toHaveProperty("aggregateRating"); expect(o).not.toHaveProperty("sameAs");
    const p = productLd({ name: "Shoe", description: "x".repeat(900), sku: "S1", slug: "shoe-s1" }, B); expect(p).not.toHaveProperty("offers"); expect(p).not.toHaveProperty("aggregateRating"); expect(p.description).toHaveLength(500); expect(p.url).toBe(`${B}/products/shoe-s1`);
  });
});
describe("sitemap, robots, redirects", () => {
  it("lists only public absolute URLs and nothing private", () => {
    expect(buildSitemap(null, [], [])).toEqual([]);
    const s = buildSitemap(B, [{ slug: "mens-shoes" }], [{ slug: "mcs-101", updatedAt: new Date("2026-01-01") }]); const urls = s.map((e) => e.url);
    expect(urls).toContain(`${B}/`); expect(urls).toContain(`${B}/categories/mens-shoes`); expect(urls).toContain(`${B}/products/mcs-101`); expect(urls).toContain(`${B}/privacy-policy`);
    expect(urls.every((u) => u.startsWith(B + "/") && !/admin|dashboard|login|api|localhost/.test(u))).toBe(true); expect(new Set(urls).size).toBe(urls.length);
    for (const p of ["/admin", "/dashboard", "/api/", "/login"]) expect(ROBOTS_DISALLOW).toContain(p);
  });
  it("every legal link and sitemap page has content", () => {
    for (const [, h] of LEGAL_LINKS) if (h !== "/contact") expect(LEGAL_SLUGS).toContain(h.slice(1));
    for (const p of STATIC_PATHS) if (!["/", "/products", "/finder", "/custom-orders", "/become-a-distributor", "/contact"].includes(p)) expect(LEGAL[p.slice(1)]).toBeTruthy();
    expect(LEGAL["privacy-policy"].body).toMatch(/Cookies and analytics/);
  });
  it("validates redirect rules", () => {
    expect(validateRedirects([{ source: "/a", destination: "/b" }])).toEqual([]);
    expect(validateRedirects([{ source: "/a", destination: "/a" }])[0]).toMatch(/Self/);
    expect(validateRedirects([{ source: "/a", destination: "/b" }, { source: "/b", destination: "/a" }]).join()).toMatch(/Loop/);
    expect(validateRedirects([{ source: "/a", destination: "/b" }, { source: "/b", destination: "/c" }]).join()).toMatch(/Chain/);
    expect(validateRedirects([{ source: "/a", destination: "/b" }, { source: "/a", destination: "/c" }]).join()).toMatch(/Duplicate/);
    expect(validateRedirects([{ source: "a", destination: "/b" }])[0]).toMatch(/Bad path/); expect(validateRedirects([{ source: "/a", destination: "/b", statusCode: 200 }])[0]).toMatch(/status/);
    expect(validateRedirects(JSON.parse(readFileSync(new URL("../redirects.config.json", import.meta.url), "utf8")))).toEqual([]);
  });
});
describe("consent and analytics config", () => {
  it("round-trips consent and rejects junk", () => {
    expect(parseConsent(serializeConsent(true, 5))).toEqual({ v: 1, analytics: true, ts: 5 }); expect(parseConsent(serializeConsent(false))?.analytics).toBe(false);
    for (const bad of [null, "", "%7Boops", encodeURIComponent('{"v":2,"analytics":true}'), encodeURIComponent('{"v":1,"analytics":"yes"}')]) expect(parseConsent(bad)).toBeNull();
  });
  it("validates GA4 measurement ids", () => { expect(isValidGaId("G-ABC123XYZ9")).toBe(true); for (const b of ["UA-12345-1", "G-", "g-abc123", "G-ABC 123", undefined, "G-<script>"]) expect(isValidGaId(b as never)).toBe(false); });
});
describe("content, email and contact validation", () => {
  it("parses the safe text format without producing HTML", () => {
    expect(parseBody("## Title\nline one\nline two\n\n- a\n- b\n\nlast")).toEqual([{ type: "h2", text: "Title" }, { type: "p", text: "line one line two" }, { type: "ul", items: ["a", "b"] }, { type: "p", text: "last" }]);
    expect(parseBody("<script>x</script>")).toEqual([{ type: "p", text: "<script>x</script>" }]);
  });
  it("renders plain-text emails and strips newlines from fields", () => {
    const e = render("enquiry_staff", { site: B, reference: "ENQ-000001", name: "Ravi\nBcc: evil@x.com", email: "r@x.com", phone: "9", business: "", type: "Bulk Order", qty: "", subject: "Hi\r\nBcc: a@b.c", message: "Hello <b>world</b>" });
    expect(e.subject).not.toMatch(/[\r\n]/); expect(e.text).toContain("ENQ-000001"); expect(e.text).not.toMatch(/\nBcc:/); expect(e.text).toContain("<b>world</b>");
    expect(render("password_reset", { link: `${B}/reset-password?token=abc` }).text).toContain("reset-password?token=abc"); expect(render("application_approved", { reference: "APP-1", link: "" }).text).toContain("sign in");
    expect(() => render("nope", {})).toThrow();
  });
  it("validates the contact form and allows the honeypot field", () => {
    const ok = { fullName: "Ravi K", email: "r@x.com", phone: "9876543210", type: "Bulk Order", subject: "Pricing", message: "Need 500 pairs of MCS-101" };
    expect(contactSchema.safeParse(ok).success).toBe(true); expect(contactSchema.safeParse({ ...ok, website: "http://spam" }).success).toBe(true);
    for (const bad of [{ type: "Other" }, { message: "short" }, { phone: "123" }, { email: "x" }, { estQuantity: "-5" }]) expect(contactSchema.safeParse({ ...ok, ...bad }).success).toBe(false);
  });
  it("lets sales managers and admins, but not buyers, manage enquiries", () => { expect(can("SALES_MANAGER", "admin:enquiries")).toBe(true); expect(can("ADMIN", "admin:enquiries")).toBe(true); expect(can("DISTRIBUTOR", "admin:enquiries")).toBe(false); expect(can("BUSINESS_CUSTOMER", "admin:enquiries")).toBe(false); });
});
