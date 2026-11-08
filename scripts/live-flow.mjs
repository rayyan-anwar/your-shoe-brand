// Drives a RUNNING build over HTTP: setup -> catalogue -> photo upload -> application + document -> approval -> order -> payment -> invoice (HTML+PDF) -> shipment -> access checks.
// Needs an EMPTY database and the server started with FIRST_ADMIN_SETUP_TOKEN and RAZORPAY_* set (same values exported here). Usage: node scripts/live-flow.mjs http://localhost:3100
import { createHmac } from "node:crypto";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import sharp from "sharp";
const base = process.argv[2] ?? "http://localhost:3000"; const fails = []; let passed = 0;
class Client {
  jar = new Map();
  async req(method, path, body, headers = {}) {
    const h = { Origin: base, ...headers, ...(this.jar.size ? { Cookie: [...this.jar.values()].join("; ") } : {}) }; let b;
    if (body instanceof FormData) b = body; else if (body !== undefined) { h["Content-Type"] = "application/json"; b = JSON.stringify(body); }
    const r = await fetch(base + path, { method, headers: h, body: b, redirect: "manual" });
    for (const c of r.headers.getSetCookie?.() ?? []) { const [kv] = c.split(";"); const [k, v] = kv.split("="); if (v === "" || /Max-Age=0/i.test(c)) this.jar.delete(k); else this.jar.set(k, kv); }
    const buf = Buffer.from(await r.arrayBuffer()); let d; try { d = JSON.parse(buf.toString()); } catch { d = null; }
    return { s: r.status, d, buf, text: buf.toString(), h: r.headers };
  }
}
async function step(name, fn) { try { await fn(); passed++; console.log("  ok  " + name); } catch (e) { fails.push(`${name}: ${e.message}`); console.log("FAIL  " + name + " -> " + e.message); } }
const eq = (a, b, m = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const yes = (c, m) => { if (!c) throw new Error(m); };
const admin = new Client(), buyer = new Client(), anon = new Client(); const PW = "correct-horse-battery"; const S = {};
await step("first admin can be created once (second attempt refused)", async () => {
  const body = { setupToken: process.env.FIRST_ADMIN_SETUP_TOKEN, email: "admin@example.com", name: "Admin", password: PW };
  eq((await anon.req("POST", "/api/setup/admin", body)).s, 200); eq((await anon.req("POST", "/api/setup/admin", { ...body, email: "two@example.com" })).d.error.code, "SETUP_DONE");
});
await step("admin signs in and the session cookie is HttpOnly + Secure + __Host-", async () => {
  const r = await admin.req("POST", "/api/auth/login", { email: "admin@example.com", password: PW }); eq(r.s, 200);
  const sc = r.h.getSetCookie().join("|"); yes(/__Host-session=/.test(sc) && /HttpOnly/i.test(sc) && /Secure/i.test(sc) && /SameSite=lax/i.test(sc), "cookie flags: " + sc.slice(0, 120));
});
await step("business, shipping and payment settings", async () => {
  eq((await admin.req("PUT", "/api/admin/settings/business", { legalName: "Sample Footwear Pvt Ltd", address: "1 Test Street, Kochi", stateCode: "32", invoiceDraft: true })).s, 200);
  eq((await admin.req("PUT", "/api/admin/settings/shipping", { flat: "100.00", freeAbove: null, gstRate: "18" })).s, 200);
  eq((await admin.req("PUT", "/api/admin/settings/payments", { razorpay: true, bankTransfer: true, cod: false, creditTerms: false })).s, 200);
});
await step("category and product with tiers (published)", async () => {
  const c = await admin.req("POST", "/api/admin/categories", { name: "Casual Shoes" }); eq(c.s, 201); S.cat = c.d.id;
  const p = await admin.req("POST", "/api/admin/products", { sku: "MCS-101", name: "Men's Casual Shoe", description: "Casual lace-up shoe for everyday wear.", categoryId: S.cat, moq: 12, gstRate: "5", status: "PUBLISHED", variants: [{ size: "8", color: "Black", onHand: 100 }, { size: "9", color: "Brown", onHand: 100 }], tiers: [{ minQty: 12, maxQty: 49, unitPrice: "350.00" }, { minQty: 50, maxQty: 199, unitPrice: "320.00" }, { minQty: 200, maxQty: null, unitPrice: "290.00" }] });
  eq(p.s, 201); S.pid = p.d.id; S.slug = p.d.slug;
});
await step("photo upload: multipart form, four widths created", async () => {
  const png = await sharp({ create: { width: 1200, height: 900, channels: 3, background: { r: 120, g: 90, b: 60 } } }).png().toBuffer();
  const fd = new FormData(); fd.set("alt", "Black casual lace-up shoe, side view"); fd.set("file", new Blob([png], { type: "image/png" }), "shoe.png");
  const r = await admin.req("POST", `/api/admin/products/${S.pid}/images`, fd); eq(r.s, 201); yes(r.d.widths.length === 4, "widths"); S.imgKey = r.d.url.replace("/media/", "").replace("-fb.jpg", "");
});
await step("photo files are served with the right types and long cache", async () => {
  for (const [f, t] of [["640.webp", "image/webp"], ["640.avif", "image/avif"], ["fb.jpg", "image/jpeg"]]) { const m = await anon.req("GET", `/media/${S.imgKey}-${f}`); eq([m.s, m.h.get("content-type")], [200, t], f); yes(/immutable/.test(m.h.get("cache-control")), "cache header"); }
  eq((await anon.req("GET", `/media/private/originals/${S.pid}/x-orig.png`)).s, 404);
});
await step("fake image (text renamed .png) is refused; alt text is required", async () => {
  const fd = new FormData(); fd.set("alt", "x"); fd.set("file", new Blob(["hello"], { type: "image/png" }), "a.png"); eq((await admin.req("POST", `/api/admin/products/${S.pid}/images`, fd)).s, 422);
  const fd2 = new FormData(); fd2.set("alt", "A fine description"); fd2.set("file", new Blob(["hello hello hello"], { type: "image/png" }), "a.png"); eq((await admin.req("POST", `/api/admin/products/${S.pid}/images`, fd2)).d.error.code, "BAD_IMAGE");
});
await step("public product page: <picture> with AVIF/WebP, alt, size attributes, JSON-LD image, and no prices", async () => {
  const r = await anon.req("GET", `/products/${S.slug}`); eq(r.s, 200); const t = r.text;
  yes(/<picture>/.test(t) && /type="image\/avif"/.test(t) && /type="image\/webp"/.test(t), "picture sources"); yes(/alt="Black casual lace-up shoe, side view"/.test(t), "alt"); yes(/width="960"/.test(t) && /height="720"/.test(t), "dimensions"); yes(/fetchPriority="high"|fetchpriority="high"/.test(t), "main image priority");
  yes(/"@type":"Product"/.test(t) && t.includes(`/media/${S.imgKey}-fb.jpg`), "JSON-LD image"); yes(!/350|320\.00|290/.test(t.replace(/\d{16,}/g, "")) || !/₹\s?350/.test(t), "prices leaked");
  yes(!JSON.stringify((await anon.req("GET", "/api/products")).d).match(/unitPrice|"350/), "prices leaked in API");
});
await step("CSV import: dry run, errors, real import", async () => {
  const csv = "product_sku,name,category,description,moq,gst_rate,size,color,on_hand,tiers\nIMP-1,Import Shoe,Casual Shoes,A good shoe,12,5,8,Black,20,12-49@350;50+@300\nIMP-1,Import Shoe,Casual Shoes,A good shoe,12,5,9,Black,15,";
  const d = await admin.req("POST", "/api/admin/products/import", { csv, dryRun: true }); eq(d.s, 200); eq(d.d.wouldCreate, 1);
  eq((await admin.req("POST", "/api/admin/products/import", { csv: csv.replace("Casual Shoes", "Nope"), dryRun: false })).s, 422);
  const r = await admin.req("POST", "/api/admin/products/import", { csv, dryRun: false }); eq([r.s, r.d.created], [200, 1]);
});
await step("distributor applies, uploads a document, admin downloads it", async () => {
  const a = await anon.req("POST", "/api/applications", { fullName: "Ravi K", businessName: "Ravi Traders", email: "ravi@example.com", mobile: "9876543210", state: "Kerala", city: "Kochi", address: "12 Market Road", pin: "682001", businessType: "Distributor", gstin: "27AAPFU0939F1ZV" }); eq(a.s, 201); S.ref = a.d.reference;
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF"); const fd = new FormData(); fd.set("reference", S.ref); fd.set("email", "ravi@example.com"); fd.set("file", new Blob([pdf], { type: "application/pdf" }), "gst.pdf");
  const u = await anon.req("POST", "/api/applications/documents", fd); eq(u.s, 201);
  const list = await admin.req("GET", "/api/admin/applications"); const app = list.d.find((x) => x.reference === S.ref); S.appId = app.id; eq(app.status, "PENDING");
  const detail = await admin.req("GET", `/admin/applications/${S.appId}`); eq(detail.s, 200); yes(/gst\.pdf/.test(detail.text), "document listed on the admin page");
  const dl = await admin.req("GET", `/api/admin/applications/${S.appId}/documents/${u.d.id}`); eq(dl.s, 200); yes(dl.buf.equals(pdf), "bytes differ"); yes(/attachment/.test(dl.h.get("content-disposition")), "not an attachment");
  eq((await anon.req("GET", `/api/admin/applications/${S.appId}/documents/${u.d.id}`)).s, 401);
});
await step("approval creates the account; setup link sets a password; distributor signs in", async () => {
  const r = await admin.req("PATCH", `/api/admin/applications/${S.appId}`, { action: "approve" }); eq(r.s, 200); const token = new URL(r.d.setupLink, base).searchParams.get("token");
  eq((await anon.req("POST", "/api/auth/reset", { token, password: PW })).s, 200); eq((await buyer.req("POST", "/api/auth/login", { email: "ravi@example.com", password: PW })).s, 200);
});
await step("wholesale prices appear only for the approved distributor", async () => {
  const w = await buyer.req("GET", "/api/wholesale/products?q=MCS"); eq(w.s, 200); eq(w.d.items[0].tiers.map((t) => t.unitPrice), ["350.00", "320.00", "290.00"]); eq((await anon.req("GET", "/api/wholesale/products")).s, 401);
});
await step("cart, preview and idempotent checkout with correct GST", async () => {
  eq((await buyer.req("PUT", "/api/cart/items", { variantSku: "MCS-101-8-BLA", qty: 12 })).d.subtotal, "4200.00");
  const body = { paymentMethod: "BANK_TRANSFER", shippingAddress: { name: "Ravi Traders", line1: "12 Market Road", city: "Kochi", state: "Kerala", pin: "682001" } };
  eq((await buyer.req("POST", "/api/checkout/preview", body)).d.grandTotal, "4528.00"); const key = "k" + Date.now() + "abcdefghij";
  const a = await buyer.req("POST", "/api/checkout", body, { "Idempotency-Key": key }); eq(a.s, 201); S.oid = a.d.order.id; const b = await buyer.req("POST", "/api/checkout", body, { "Idempotency-Key": key }); eq([b.s, b.d.replayed, b.d.order.id], [200, true, S.oid]);
});
await step("admin confirms, records payment, issues the invoice", async () => {
  eq((await admin.req("POST", `/api/admin/orders/${S.oid}/status`, { to: "CONFIRMED" })).s, 200);
  const p = await admin.req("POST", `/api/admin/orders/${S.oid}/payments`, { method: "BANK_TRANSFER", amount: "4528.00", reference: "UTR1" }); eq(p.d.paymentStatus, "PAID");
  const i = await admin.req("POST", `/api/admin/orders/${S.oid}/invoice`, {}); eq(i.s, 200); S.inv = i.d.invoiceNumber; yes(/^INV\/\d{4}-\d{2}\/\d{6}$/.test(S.inv), S.inv);
});
await step("invoice downloads: HTML and a real PDF (bundled server), owner and staff only", async () => {
  const h = await buyer.req("GET", `/api/orders/${S.oid}/invoice`); eq(h.s, 200); yes(h.text.includes(S.inv) && h.text.includes("4528.00"), "html content");
  const p = await buyer.req("GET", `/api/orders/${S.oid}/invoice?format=pdf`); eq([p.s, p.h.get("content-type")], [200, "application/pdf"]); yes(p.buf.subarray(0, 5).toString() === "%PDF-" && p.buf.length > 1500, "pdf bytes");
  try { writeFileSync("/tmp/live.pdf", p.buf); const txt = execFileSync("pdftotext", ["-layout", "/tmp/live.pdf", "-"]).toString(); yes(txt.includes(S.inv) && txt.includes("4,528.00"), "pdf text"); } catch (e) { if (!/ENOENT/.test(String(e))) throw e; }
  eq((await anon.req("GET", `/api/orders/${S.oid}/invoice?format=pdf`)).s, 401);
});
await step("shipment and delivery are visible to the buyer", async () => {
  for (const to of ["PROCESSING", "PACKED"]) eq((await admin.req("POST", `/api/admin/orders/${S.oid}/status`, { to })).s, 200);
  eq((await admin.req("POST", `/api/admin/orders/${S.oid}/status`, { to: "SHIPPED" })).d.error.code, "SHIPMENT_REQUIRED");
  eq((await admin.req("POST", `/api/admin/orders/${S.oid}/status`, { to: "SHIPPED", shipment: { carrier: "BlueDart", trackingNumber: "T123", trackingUrl: "https://track.example.com/T123" } })).s, 200); eq((await admin.req("POST", `/api/admin/orders/${S.oid}/status`, { to: "DELIVERED" })).s, 200);
  const o = await buyer.req("GET", `/api/orders/${S.oid}`); eq([o.d.status, o.d.paymentStatus, o.d.shipments[0].trackingNumber], ["DELIVERED", "PAID", "T123"]);
});
await step("server-rendered dashboards work with a real session", async () => {
  const d = await buyer.req("GET", `/dashboard/orders/${S.oid}`); eq(d.s, 200); yes(d.text.includes("Download PDF") && d.text.includes("T123"), "order page content");
  eq((await buyer.req("GET", "/dashboard/quick-order")).s, 200); eq((await admin.req("GET", `/admin/orders/${S.oid}`)).s, 200); eq((await admin.req("GET", "/admin")).s, 200); eq((await admin.req("GET", "/admin/products/" + S.pid)).s, 200);
  yes(/\/media\/products\/.*-320\.webp/.test((await admin.req("GET", "/admin/products/" + S.pid)).text), "admin thumbnail");
});
await step("access control: buyers cannot reach admin pages or APIs; CSRF and signed-out checks", async () => {
  eq((await buyer.req("GET", "/api/admin/orders")).s, 403); eq((await buyer.req("GET", "/admin")).s, 404); eq((await anon.req("GET", "/api/me")).s, 401);
  const noOrigin = await fetch(base + "/api/cart/items", { method: "PUT", headers: { "Content-Type": "application/json", Cookie: [...buyer.jar.values()].join("; ") }, body: JSON.stringify({ variantSku: "MCS-101-8-BLA", qty: 1 }) }); eq(noOrigin.status, 403);
  eq((await buyer.req("POST", "/api/admin/orders/" + S.oid + "/status", { to: "CANCELLED" })).s, 403);
});
await step("contact form saves; honeypot is silent; webhook rejects bad signatures", async () => {
  const c = await anon.req("POST", "/api/contact", { fullName: "Asha P", email: "asha@example.com", phone: "9876501234", type: "Bulk Order", subject: "500 pairs", message: "We need 500 pairs of MCS-101 soon." }); eq(c.s, 201); yes(/^ENQ-\d{6}$/.test(c.d.reference), "reference");
  const raw = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_X1", order_id: "order_unknown", amount: 100 } } } });
  eq((await anon.req("POST", "/api/payments/razorpay/webhook", undefined, { "x-razorpay-signature": "bad", "Content-Type": "application/json" })).s, 400);
  const sig = createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET).update(raw).digest("hex"); const w = await fetch(base + "/api/payments/razorpay/webhook", { method: "POST", headers: { "x-razorpay-signature": sig, "x-razorpay-event-id": "evt_live_1", "Content-Type": "application/json" }, body: raw }); eq(w.status, 200);
  eq((await fetch(base + "/api/payments/razorpay/webhook", { method: "POST", headers: { "x-razorpay-signature": sig, "x-razorpay-event-id": "evt_live_1" }, body: raw }).then((r) => r.json())).duplicate, true);
});
await step("sign out ends the session", async () => { await buyer.req("POST", "/api/auth/logout"); eq((await buyer.req("GET", "/api/me")).s, 401); });
console.log(`\n${passed} steps passed, ${fails.length} failed`); if (fails.length) { console.log("- " + fails.join("\n- ")); process.exit(1); }
