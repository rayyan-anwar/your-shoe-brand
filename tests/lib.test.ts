import { beforeEach, describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { applicationSchema, checkoutSchema, loginSchema, normaliseMobile, productSchema, registerSchema, GSTIN_RE } from "../src/lib/validation";
import { parseBulkOrderCsv, parseCsv } from "../src/lib/csv";
import { can, isStaff } from "../src/lib/rbac";
import { buyerCanCancel, canTransition } from "../src/lib/order-state";
import { verifyCheckoutSignature, verifyWebhookSignature } from "../src/lib/payments/signature";
import { _resetRateLimits, rateLimit } from "../src/lib/rate-limit";
import { escapeHtml, fiscalYear, pad, slugify } from "../src/lib/format";
import { hashToken, newToken } from "../src/lib/auth/token";
import { renderInvoiceHtml } from "../src/lib/invoice-render";

const app = { fullName: "Test Buyer", businessName: "Sample Traders", email: "Buyer@Example.com ", mobile: "+91 98765-43210", state: "Kerala", city: "Kochi", address: "12 Market Road", pin: "682001", businessType: "Distributor" };

describe("validation", () => {
  it("validates GSTIN format", () => { expect(GSTIN_RE.test("27AAPFU0939F1ZV")).toBe(true); for (const b of ["27AAPFU0939F1XV", "99AAPFU0939F1ZV", "27aapfu0939f1zv", "123"]) expect(GSTIN_RE.test(b)).toBe(false); });
  it("normalises mobiles", () => { expect(normaliseMobile("+91 98765-43210")).toBe("9876543210"); expect(normaliseMobile("09876543210")).toBe("9876543210"); });
  it("accepts a valid application and normalises fields", () => {
    const r = applicationSchema.parse({ ...app, gstin: "27aapfu0939f1zv", whatsapp: "", yearsInBusiness: "5" });
    expect(r).toMatchObject({ email: "buyer@example.com", mobile: "9876543210", gstin: "27AAPFU0939F1ZV", yearsInBusiness: 5 }); expect(r.whatsapp).toBeUndefined();
  });
  it("rejects bad application input", () => {
    expect(applicationSchema.safeParse({ ...app, mobile: "12345" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...app, pin: "012345" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...app, gstin: "BADGSTIN" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...app, email: "nope" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...app, businessType: "Spy" }).success).toBe(false);
  });
  it("enforces password length and strips unknown role fields", () => {
    expect(registerSchema.safeParse({ email: "a@b.co", name: "Al", password: "short" }).success).toBe(false);
    const r = registerSchema.parse({ email: "a@b.co", name: "Al", password: "long-enough-pw", role: "ADMIN" } as never);
    expect("role" in r).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
  it("validates checkout and product payloads", () => {
    const addr = { name: "Ravi", line1: "Shop 4", city: "Kochi", state: "Kerala", pin: "682001" };
    expect(checkoutSchema.safeParse({ paymentMethod: "RAZORPAY", shippingAddress: addr }).success).toBe(true);
    expect(checkoutSchema.safeParse({ paymentMethod: "MANUAL", shippingAddress: addr }).success).toBe(false);
    const p = { sku: "MCS-101", name: "Men's Casual Shoe", description: "Casual shoe", categoryId: "c1", moq: 12, gstRate: "5", variants: [{ size: "8", color: "Black" }] };
    expect(productSchema.safeParse(p).success).toBe(true);
    expect(productSchema.safeParse({ ...p, sku: "bad sku!" }).success).toBe(false);
    expect(productSchema.safeParse({ ...p, variants: [] }).success).toBe(false);
  });
});

describe("csv", () => {
  it("parses quotes, escaped quotes and CRLF", () => expect(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n')).toEqual([["a", "b"], ["x, y", 'say "hi"']]));
  it("parses both bulk formats", () => {
    expect(parseBulkOrderCsv("variant_sku,qty\nMCS-101-8-BLK,12\n").rows).toEqual([{ line: 2, variantSku: "MCS-101-8-BLK", qty: 12 }]);
    expect(parseBulkOrderCsv("\uFEFFSKU,Size,Color,Qty\nMCS-101,8,Black,24").rows[0]).toMatchObject({ sku: "MCS-101", size: "8", color: "Black", qty: 24 });
  });
  it("reports row errors and header errors", () => {
    const r = parseBulkOrderCsv("variant_sku,qty\nA,0\nB,1.5\n,3\nC,5");
    expect(r.errors.map((e) => e.line)).toEqual([2, 3, 4]); expect(r.rows).toHaveLength(1);
    expect(parseBulkOrderCsv("foo,bar\n1,2").errors[0].line).toBe(1);
    expect(parseBulkOrderCsv("").errors).toHaveLength(1);
    expect(parseBulkOrderCsv("variant_sku,qty\n" + "A,1\n".repeat(501)).errors[0].message).toMatch(/at most/);
  });
});

describe("access control and state", () => {
  it("restricts permissions by role", () => {
    expect(can("ADMIN", "admin:approve")).toBe(true);
    expect(can("SALES_MANAGER", "admin:approve")).toBe(false);
    expect(can("DISTRIBUTOR", "order:place")).toBe(true);
    expect(can("BUSINESS_CUSTOMER", "wholesale:view")).toBe(false);
    expect(can("DISTRIBUTOR", "admin:orders")).toBe(false);
    expect(isStaff("SALES_MANAGER")).toBe(true); expect(isStaff("DISTRIBUTOR")).toBe(false);
  });
  it("allows only valid order transitions", () => {
    expect(canTransition("PENDING", "CONFIRMED")).toBe(true);
    expect(canTransition("PENDING", "SHIPPED")).toBe(false);
    expect(canTransition("PACKED", "CANCELLED")).toBe(true);
    expect(canTransition("SHIPPED", "CANCELLED")).toBe(false);
    expect(canTransition("DELIVERED", "PENDING")).toBe(false);
    expect(canTransition("CANCELLED", "CONFIRMED")).toBe(false);
  });
  it("limits buyer cancellation", () => {
    expect(buyerCanCancel("PENDING", "UNPAID")).toBe(true);
    expect(buyerCanCancel("PENDING", "PAID")).toBe(false);
    expect(buyerCanCancel("PENDING", "PENDING")).toBe(false);
    expect(buyerCanCancel("CONFIRMED", "UNPAID")).toBe(false);
  });
});

describe("payment signatures", () => {
  const secret = "test_secret_value";
  it("verifies checkout signatures", () => {
    const sig = createHmac("sha256", secret).update("order_A|pay_B").digest("hex");
    expect(verifyCheckoutSignature("order_A", "pay_B", sig, secret)).toBe(true);
    expect(verifyCheckoutSignature("order_A", "pay_C", sig, secret)).toBe(false);
    expect(verifyCheckoutSignature("order_A", "pay_B", "short", secret)).toBe(false);
    expect(verifyCheckoutSignature("order_A", "pay_B", sig, "other")).toBe(false);
  });
  it("verifies webhook signatures against the exact raw body", () => {
    const body = '{"event":"payment.captured"}';
    const sig = createHmac("sha256", "whsec").update(body).digest("hex");
    expect(verifyWebhookSignature(body, sig, "whsec")).toBe(true);
    expect(verifyWebhookSignature(body + " ", sig, "whsec")).toBe(false);
    expect(verifyWebhookSignature(body, "", "whsec")).toBe(false);
  });
});

describe("misc helpers", () => {
  beforeEach(_resetRateLimits);
  it("rate limits within a window and recovers", () => {
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 1000, 100 + i).ok).toBe(true);
    const blocked = rateLimit("k", 3, 1000, 500); expect(blocked.ok).toBe(false); expect(blocked.retryAfter).toBeGreaterThan(0);
    expect(rateLimit("k", 3, 1000, 1200).ok).toBe(true); expect(rateLimit("other", 3, 1000, 500).ok).toBe(true);
  });
  it("slugifies and numbers", () => {
    expect(slugify("Men's Casual Shoe MCS-101")).toBe("mens-casual-shoe-mcs-101");
    expect(slugify("  Café  Sandals!! ")).toBe("cafe-sandals");
    expect(pad(42)).toBe("000042");
  });
  it("computes the Indian fiscal year", () => {
    expect(fiscalYear(new Date("2026-03-31T00:00:00Z"))).toBe("2025-26");
    expect(fiscalYear(new Date("2026-04-01T00:00:00Z"))).toBe("2026-27");
    expect(fiscalYear(new Date("2099-12-31T00:00:00Z"))).toBe("2099-00");
  });
  it("hashes session tokens deterministically without storing the raw token", () => {
    const t = newToken(); expect(t.length).toBeGreaterThanOrEqual(43); expect(hashToken(t)).toBe(hashToken(t)); expect(hashToken(t)).not.toContain(t); expect(newToken()).not.toBe(t);
  });
  it("escapes HTML in invoices", () => {
    expect(escapeHtml(`<script>"x"&'y'</script>`)).toBe("&lt;script&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/script&gt;");
    const html = renderInvoiceHtml({ invoiceNumber: "INV/2026-27/000001", issuedAt: "2026-10-29T00:00:00Z", orderNumber: "ORD-1", draft: true, placeOfSupply: "32",
      seller: { legalName: "Seller <b>", address: "Addr" }, buyer: { name: "N", businessName: "<img src=x onerror=alert(1)>", billingAddress: "B", shippingAddress: "S" },
      lines: [], totals: { subtotal: "0.00", discount: "0.00", shipping: "0.00", shippingTax: "0.00", tax: "0.00", grand: "0.00" } });
    expect(html).not.toContain("<img src=x"); expect(html).toContain("&lt;img"); expect(html).toContain("DRAFT FORMAT");
  });
});

import { cartItemSchema, quoteRequestSchema } from "../src/lib/validation";
import { csvCell, safeNext, inr } from "../src/lib/format";
import { nextStatuses } from "../src/lib/order-state";
import { TRANSFORMS, parseTiers, parseVariants } from "../src/lib/form-transforms";

describe("stage 6 helpers", () => {
  it("accepts a cart/quote reference by id or SKU, never both or neither", () => {
    expect(cartItemSchema.safeParse({ variantSku: "MCS-101-8-BLK", qty: 12 }).success).toBe(true);
    expect(cartItemSchema.safeParse({ variantId: "x", variantSku: "y", qty: 1 }).success).toBe(false);
    expect(cartItemSchema.safeParse({ qty: 1 }).success).toBe(false);
    expect(quoteRequestSchema.safeParse({ items: [{ variantSku: "A", qty: 5 }] }).success).toBe(true);
    expect(quoteRequestSchema.safeParse({ items: [{ qty: 5 }] }).success).toBe(false);
  });
  it("neutralises spreadsheet formulas and quotes CSV cells", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvCell("+91 98765")).toBe("'+91 98765");
    expect(csvCell("a,b")).toBe('"a,b"'); expect(csvCell(null)).toBe(""); expect(csvCell(12)).toBe("12");
  });
  it("only allows same-site post-login redirects", () => {
    expect(safeNext("/admin/orders?page=2")).toBe("/admin/orders?page=2");
    for (const bad of ["//evil.com", "https://evil.com", "javascript:alert(1)", "/\\evil", "", null, undefined]) expect(safeNext(bad as never)).toBeNull();
  });
  it("lists the next order statuses", () => { expect(nextStatuses("PENDING")).toEqual(["CONFIRMED", "CANCELLED"]); expect(nextStatuses("DELIVERED")).toEqual([]); });
  it("formats rupees in the Indian grouping", () => expect(inr("1234567.5")).toMatch(/12,34,567\.50/));
  it("parses form text into API payloads", () => {
    expect(parseTiers("12,49,350\n50,199,320\n200,,290")).toEqual([{ minQty: 12, maxQty: 49, unitPrice: "350" }, { minQty: 50, maxQty: 199, unitPrice: "320" }, { minQty: 200, maxQty: null, unitPrice: "290" }]);
    expect(parseVariants("8,Black,100\n9,Brown")).toEqual([{ size: "8", color: "Black", onHand: 100 }, { size: "9", color: "Brown", onHand: 0 }]);
    expect(TRANSFORMS.statusChange({ to: "SHIPPED", carrier: "BlueDart", trackingNumber: "", trackingUrl: "" })).toEqual({ to: "SHIPPED", shipment: { carrier: "BlueDart" } });
    expect(TRANSFORMS.statusChange({ to: "PACKED", carrier: "" })).toEqual({ to: "PACKED" });
    expect(TRANSFORMS.quote({ validUntil: "2026-12-01", adminNote: "", price_a1: "300.00", price_b2: "310" })).toEqual({ validUntil: "2026-12-01T23:59:59+05:30", adminNote: "", items: [{ itemId: "a1", quotedPrice: "300.00" }, { itemId: "b2", quotedPrice: "310" }] });
    expect(TRANSFORMS.quoteRequest({ items: "MCS-101-8-BLK, 12\nMCS-101-9-BRO,24", note: "" }).items).toEqual([{ variantSku: "MCS-101-8-BLK", qty: 12 }, { variantSku: "MCS-101-9-BRO", qty: 24 }]);
    expect(TRANSFORMS.tiers({ groupId: null, tiers: "1,,5" })).toEqual({ groupId: null, tiers: [{ minQty: 1, maxQty: null, unitPrice: "5" }] });
  });
});

import { statusChangeSchema } from "../src/lib/validation";
describe("tracking links", () => {
  it("accepts only http(s) tracking URLs", () => {
    const ok = (u: string) => statusChangeSchema.safeParse({ to: "SHIPPED", shipment: { carrier: "X", trackingUrl: u } }).success;
    expect(ok("https://track.example.com/1")).toBe(true); expect(ok("javascript:alert(1)")).toBe(false); expect(ok("data:text/html,x")).toBe(false);
  });
});
