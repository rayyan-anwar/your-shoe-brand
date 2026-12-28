import { createHmac } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
const jar = vi.hoisted(() => ({ store: new Map<string, string>() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => (jar.store.has(n) ? { name: n, value: jar.store.get(n)! } : undefined), set: (n: string, v: string) => void (v ? jar.store.set(n, v) : jar.store.delete(n)) }) }));

import { db } from "../../src/lib/db";
import { getCurrentUser, type SessionUser } from "../../src/lib/auth/session";
import { HttpError } from "../../src/lib/http";
import * as V from "../../src/lib/validation";
import * as Auth from "../../src/lib/services/auth";
import * as Apps from "../../src/lib/services/applications";
import * as Cat from "../../src/lib/services/catalogue";
import * as Cart from "../../src/lib/services/cart";
import * as Orders from "../../src/lib/services/orders";
import * as Pay from "../../src/lib/services/payments";
import * as Quotes from "../../src/lib/services/quotations";
import * as Admin from "../../src/lib/services/admin";
import * as Settings from "../../src/lib/services/settings";
import * as SellerServices from "../../src/lib/services/sellers";
import * as SellerReview from "../../src/lib/services/seller-review";
import { sharedRateLimit } from "../../src/lib/rate-limit";

const PW = "correct-horse-battery";
const addr = { name: "Ravi Traders", line1: "12 Market Road", city: "Kochi", state: "Kerala", pin: "682001" };
const code = async (p: Promise<unknown>) => p.then(() => "OK", (e) => (e instanceof HttpError ? e.code : `THROWN:${(e as Error).message.slice(0, 80)}`));
const key = () => crypto.randomUUID().replaceAll("-", "");
let admin: SessionUser; let productId = ""; let slug = ""; let groupId = "";
const sku = (size: string, c: string) => `MCS-101-${size}-${c}`;

async function signIn(email: string): Promise<SessionUser> { jar.store.clear(); await Auth.login(V.loginSchema.parse({ email, password: PW })); const u = await getCurrentUser(); if (!u) throw new Error("not signed in"); return u; }
async function makeDistributor(email: string, g?: string) {
  const a = await Apps.submitApplication(V.applicationSchema.parse({ fullName: "Test Buyer", businessName: `${email} Traders`, email, mobile: "9876543210", state: "Kerala", city: "Kochi", address: "12 Market Road", pin: "682001", businessType: "Distributor", gstin: "32AAPFU0939F1ZV".replace(/.$/, "V") }));
  const row = await db.distributorApplication.findFirstOrThrow({ where: { reference: a.reference } });
  const r = await Apps.reviewApplication(admin.id, row.id, V.reviewSchema.parse({ action: "approve", pricingGroupId: g }));
  await Auth.resetPassword(V.resetSchema.parse({ token: new URL(r.setupLink!, "http://x").searchParams.get("token"), password: PW }));
  return signIn(email);
}

beforeAll(async () => {
  expect(process.env.DATABASE_URL).toContain("shoe_test");
  const t = await db.$queryRaw<{ tablename: string }[]>`SELECT tablename::text AS tablename FROM pg_tables WHERE schemaname = 'public'`;
  await db.$executeRawUnsafe(`TRUNCATE ${t.map((x) => `"${x.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`);
});

describe("shared serverless rate limiting", () => {
  it("enforces one fixed-window limit across requests using the shared database counter", async () => {
    const key = `integration-rate-limit:${crypto.randomUUID()}`;
    expect((await sharedRateLimit(key, 2, 60_000)).ok).toBe(true);
    expect((await sharedRateLimit(key, 2, 60_000)).ok).toBe(true);
    const blocked = await sharedRateLimit(key, 2, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
  });
});

describe("1. setup, settings, catalogue", () => {
  it("creates the first admin once, then refuses", async () => {
    expect(await code(Auth.setupFirstAdmin(V.setupAdminSchema.parse({ setupToken: "wrong-token-wrong-token", email: "admin@example.com", name: "Admin", password: PW })))).toBe("BAD_SETUP_TOKEN");
    await Auth.setupFirstAdmin(V.setupAdminSchema.parse({ setupToken: "test-setup-token-0123456789", email: "admin@example.com", name: "Admin", password: PW }));
    expect(await code(Auth.setupFirstAdmin(V.setupAdminSchema.parse({ setupToken: "test-setup-token-0123456789", email: "second@example.com", name: "Second", password: PW })))).toBe("SETUP_DONE");
    admin = await signIn("admin@example.com"); expect(admin.role).toBe("ADMIN");
  });
  it("refuses orders until the business profile exists, then accepts settings", async () => {
    await Settings.writeSetting(admin.id, "shipping", { flat: "100.00", freeAbove: null, gstRate: "18" });
    await Settings.writeSetting(admin.id, "payments", { razorpay: true, bankTransfer: true, cod: true, creditTerms: true });
    await expect(Settings.requireBusiness(db)).rejects.toMatchObject({ code: "BUSINESS_NOT_CONFIGURED" });
    await Settings.writeSetting(admin.id, "business", { legalName: "Sample Footwear Pvt Ltd", address: "1 Test Street, Kochi", stateCode: "32", invoiceDraft: true });
    expect((await Settings.requireBusiness(db)).stateCode).toBe("32");
  });
  it("creates a product with variants and tiers, and the public view shows no prices or stock counts", async () => {
    const cat = await Cat.createCategory(admin.id, V.categorySchema.parse({ name: "Casual Shoes" }));
    const p = await Cat.createProduct(admin.id, V.productSchema.parse({ sku: "MCS-101", name: "Men's Casual Shoe", description: "Casual lace-up shoe", categoryId: cat.id, moq: 12, srp: "499.00", gstRate: "5", status: "PUBLISHED", variants: [{ size: "8", color: "Black", onHand: 100 }, { size: "9", color: "Brown", onHand: 100 }], tiers: [{ minQty: 12, maxQty: 49, unitPrice: "350.00" }, { minQty: 50, maxQty: 199, unitPrice: "320.00" }, { minQty: 200, maxQty: null, unitPrice: "290.00" }] }));
    productId = p.id; slug = p.slug; expect(slug).toBe("mens-casual-shoe-mcs-101");
    const list = JSON.stringify(await Cat.publicProducts(V_listQuery())); const one = JSON.stringify(await Cat.publicProduct(slug));
    for (const s of [list, one]) { expect(s).not.toMatch(/unitPrice|350|320|290|onHand|reserved/); }
    expect(JSON.parse(list).items[0].inStock).toBe(true);
    expect(await code(Cat.createProduct(admin.id, V.productSchema.parse({ sku: "MCS-101", name: "Dup", description: "dup dup", categoryId: cat.id, moq: 1, gstRate: "5", variants: [{ size: "7", color: "Black" }] })))).toMatch(/THROWN|CONFLICT/);
  });
  it("rejects publishing without a price tier, and bad tier sets", async () => {
    const cat = await db.category.findFirstOrThrow();
    expect(await code(Cat.createProduct(admin.id, V.productSchema.parse({ sku: "NOPRICE-1", name: "No Price", description: "no price here", categoryId: cat.id, moq: 1, gstRate: "5", status: "PUBLISHED", variants: [{ size: "7", color: "Black" }] })))).toBe("NEEDS_TIERS");
    expect(await code(Cat.setTiers(admin.id, productId, null, [{ minQty: 1, maxQty: 10, unitPrice: "5" }, { minQty: 5, maxQty: null, unitPrice: "4" }]))).toBe("BAD_TIERS");
  });
});
function V_listQuery() { return Cat.listQuery.parse({}); }

describe("seller product submissions", () => {
  it("keeps seller products private as drafts until R-Alpha publishes them", async () => {
    await Auth.registerUser(V.registerSchema.parse({ email: "seller@example.com", name: "Seller One", password: PW }));
    const sellerUser = await signIn("seller@example.com");
    const application = await SellerServices.applyAsSeller(sellerUser, V.sellerApplicationSchema.parse({
      legalName: "Seller One Footwear", displayName: "Seller One Store", phone: "9876543210",
      addressLine1: "12 Market Road", city: "Kochi", state: "Kerala", pin: "682001"
    }));
    expect(application.status).toBe("PENDING");
    const category = await db.category.findFirstOrThrow();
    const submission = V.sellerProductSchema.parse({
      sku: "SELLER-001", name: "Seller Draft Sneaker", description: "Seller-submitted sneaker for review",
      categoryId: category.id, brand: "Seller One", moq: 1, srp: "799.00", gstRate: "5",
      variants: [{ size: "8", color: "White", onHand: 20 }],
      tiers: [{ minQty: 1, maxQty: null, unitPrice: "500.00" }]
    });
    expect(await code(Cat.createSellerProduct(sellerUser, submission))).toBe("SELLER_NOT_APPROVED");
    await SellerReview.reviewSeller(admin, application.id, V.sellerReviewSchema.parse({ status: "APPROVED", commissionBps: 1000 }));
    const approvedSeller = await signIn("seller@example.com");
    const created = await Cat.createSellerProduct(approvedSeller, submission);
    expect(created.status).toBe("DRAFT");
    const saved = await db.product.findUniqueOrThrow({ where: { id: created.id }, select: { sellerId: true, status: true } });
    expect(saved).toMatchObject({ status: "DRAFT" });
    expect(saved.sellerId).toBe(application.id);
    expect(await code(Cat.publicProduct(created.slug))).toBe("NOT_FOUND");
    expect((await Cat.publicProducts(V_listQuery())).items.some((p) => p.sku === "SELLER-001")).toBe(false);
  });
});


describe("2. distributor application and approval", () => {
  it("blocks duplicates, never grants access on submit, and approves into a working account", async () => {
    const input = V.applicationSchema.parse({ fullName: "Ravi K", businessName: "Ravi Traders", email: "ravi@example.com", mobile: "+91 98765 43210", state: "Kerala", city: "Kochi", address: "12 Market Road", pin: "682001", businessType: "Distributor" });
    const a = await Apps.submitApplication(input); expect(a.status).toBe("PENDING"); expect(a.reference).toMatch(/^APP-\d{6}$/);
    expect(await db.user.count({ where: { email: "ravi@example.com" } })).toBe(0);
    expect(await code(Apps.submitApplication(input))).toBe("DUPLICATE_APPLICATION");
    expect((await Apps.applicationStatus(a.reference, "ravi@example.com")).status).toBe("PENDING");
    expect(await code(Apps.applicationStatus(a.reference, "someone@else.com"))).toBe("NOT_FOUND");
    const row = await db.distributorApplication.findFirstOrThrow({ where: { reference: a.reference } });
    expect(await code(Apps.reviewApplication(admin.id, row.id, V.reviewSchema.parse({ action: "request_info" })))).toBe("MESSAGE_REQUIRED");
    await Apps.reviewApplication(admin.id, row.id, V.reviewSchema.parse({ action: "request_info", message: "Please send your GST certificate" }));
    expect((await Apps.applicationStatus(a.reference, "ravi@example.com")).publicMessage).toMatch(/GST/);
    const g = await Apps.createPricingGroup(admin.id, "Gold"); groupId = g.id;
    const r = await Apps.reviewApplication(admin.id, row.id, V.reviewSchema.parse({ action: "approve", pricingGroupId: groupId }));
    expect(r.setupLink).toContain("/reset-password?token=");
    expect(await code(Apps.reviewApplication(admin.id, row.id, V.reviewSchema.parse({ action: "reject" })))).toBe("FINAL");
    const u = await db.user.findUniqueOrThrow({ where: { email: "ravi@example.com" }, include: { distributor: true } });
    expect(u.role).toBe("DISTRIBUTOR"); expect(u.distributor?.pricingGroupId).toBe(groupId); expect(u.distributor?.approvedAt).toBeTruthy();
    expect(await code(Auth.login(V.loginSchema.parse({ email: "ravi@example.com", password: "guess-guess-guess" })))).toBe("BAD_CREDENTIALS"); // invite password is unusable
    const token = new URL(r.setupLink!, "http://x").searchParams.get("token")!;
    await Auth.resetPassword(V.resetSchema.parse({ token, password: PW }));
    expect(await code(Auth.resetPassword(V.resetSchema.parse({ token, password: PW })))).toBe("BAD_TOKEN"); // single use
    const me = await signIn("ravi@example.com"); expect(me.distributor?.approved).toBe(true);
  });
  it("keeps a registered customer away from wholesale prices", async () => {
    jar.store.clear(); await Auth.registerUser(V.registerSchema.parse({ email: "retail@example.com", name: "Retail Rita", password: PW }));
    const rita = (await getCurrentUser())!; expect(rita.role).toBe("BUSINESS_CUSTOMER");
    const retailCart = await Cart.setCartItem(rita, { variantSku: sku("8", "BLA") }, 12);
    expect(retailCart.items).toHaveLength(1); expect(retailCart.items[0].unitPrice).toBe("499.00");
    expect(await code(Orders.placeOrder(rita, { kind: "cart" }, V.checkoutSchema.parse({ paymentMethod: "BANK_TRANSFER", shippingAddress: addr }), key()))).toBe("OK");
    const retailOrder = await db.order.findFirstOrThrow({ where: { userId: rita.id }, include: { items: true } });
    expect(retailOrder.items[0].unitPrice.toString()).toBe("499");
  });
});

describe("3. pricing, cart and checkout", () => {
  it("applies the group's own tiers, falls back to defaults, and enforces MOQ", async () => {
    await Cat.setTiers(admin.id, productId, groupId, [{ minQty: 12, maxQty: null, unitPrice: "300.00" }]);
    const ravi = await signIn("ravi@example.com");
    const w = await Cat.wholesaleProducts(ravi, Cat.listQuery.parse({})); expect(w.items[0].tiers).toEqual([{ minQty: 12, maxQty: null, unitPrice: "300.00" }]);
    let c = await Cart.setCartItem(ravi, { variantSku: sku("8", "BLA") }, 5); expect(c.issues.map((i) => i.code)).toEqual(["MOQ_NOT_MET"]);
    c = await Cart.setCartItem(ravi, { variantSku: sku("8", "BLA") }, 12); expect(c.issues).toEqual([]); expect(c.subtotal).toBe("3600.00");
    await Cat.setTiers(admin.id, productId, groupId, [{ minQty: 12, maxQty: 49, unitPrice: "340.00" }]); // group tiers now stop at 49
    c = await Cart.setCartItem(ravi, { variantSku: sku("8", "BLA") }, 60); expect(c.issues.map((i) => i.code)).toEqual(["NO_PRICE"]);
    await Cat.setTiers(admin.id, productId, groupId, [{ minQty: 12, maxQty: null, unitPrice: "300.00" }]);
    await Admin_update(ravi.id, { discountPct: "10" });
    c = await Cart.setCartItem(await signIn("ravi@example.com"), { variantSku: sku("8", "BLA") }, 12); expect(c.items[0].unitPrice).toBe("270.00");
    await Admin_update(ravi.id, { discountPct: null, pricingGroupId: null });
    const fresh = await signIn("ravi@example.com");
    c = await Cart.setCartItem(fresh, { variantSku: sku("8", "BLA") }, 12); expect(c.items[0].unitPrice).toBe("350.00");
    c = await Cart.setCartItem(fresh, { variantSku: sku("9", "BRO") }, 38); expect(c.items.map((i) => i.unitPrice)).toEqual(["320.00", "320.00"]); // 50 pairs of the style → tier 2
  });
  it("imports a CSV all-or-nothing", async () => {
    const ravi = await signIn("ravi@example.com"); await Cart.setCartItem(ravi, { variantSku: sku("8", "BLA") }, 0); await Cart.setCartItem(ravi, { variantSku: sku("9", "BRO") }, 0);
    const bad = await Cart.importCart(ravi, `variant_sku,qty\n${sku("8", "BLA")},12\nNOPE-1,5`); expect(bad.imported).toBe(0); expect((await Cart.cartView(ravi)).items).toHaveLength(0);
    const ok = await Cart.importCart(ravi, `sku,size,color,qty\nMCS-101,8,Black,12\nMCS-101,9,brown,12`); expect(ok.imported).toBe(2);
    expect((await Cart.cartView(ravi)).subtotal).toBe("8400.00");
    await Cart.importCart(ravi, ""); // empty file is reported, not crashed
    await Cart.setCartItem(ravi, { variantSku: sku("9", "BRO") }, 0);
  });
  it("places one idempotent order with correct GST, snapshots and stock reservation", async () => {
    const ravi = await signIn("ravi@example.com"); await Cart.setCartItem(ravi, { variantSku: sku("8", "BLA") }, 12);
    const input = V.checkoutSchema.parse({ paymentMethod: "BANK_TRANSFER", shippingAddress: addr });
    const prev = await Orders.previewOrder(ravi, { kind: "cart" }, input); expect(prev).toMatchObject({ subtotal: "4200.00", shippingTotal: "100.00", shippingTax: "18.00", taxTotal: "228.00", grandTotal: "4528.00" });
    expect(prev.lines[0]).toMatchObject({ cgst: "105.00", sgst: "105.00", igst: "0.00" });
    const k = key(); const r1 = await Orders.placeOrder(ravi, { kind: "cart" }, input, k);
    expect(r1.replayed).toBe(false); expect(r1.order.orderNumber).toMatch(/^ORD-\d{4}-\d{6}$/); expect(r1.order.grandTotal.toString()).toBe("4528");
    expect(r1.order.items[0]).toMatchObject({ sku: sku("8", "BLA"), qty: 12 }); expect(r1.order.status).toBe("PENDING"); expect(r1.order.paymentStatus).toBe("UNPAID");
    const r2 = await Orders.placeOrder(ravi, { kind: "cart" }, input, k); expect(r2.replayed).toBe(true); expect(r2.order.id).toBe(r1.order.id);
    expect(await db.order.count({ where: { userId: ravi.id } })).toBe(1);
    expect(await code(Orders.placeOrder(await signIn("admin@example.com"), { kind: "cart" }, input, k))).toMatch(/NOT_DISTRIBUTOR|KEY_IN_USE/);
    const v = await db.productVariant.findUniqueOrThrow({ where: { sku: sku("8", "BLA") } }); expect(v).toMatchObject({ onHand: 100, reserved: 24 });
    expect((await Cart.cartView(ravi)).items).toHaveLength(0);
    expect(await code(Orders.placeOrder(ravi, { kind: "cart" }, input, "short"))).toBe("IDEMPOTENCY_KEY");
    // price changes after purchase never touch the stored order
    await Cat.setTiers(admin.id, productId, null, [{ minQty: 12, maxQty: null, unitPrice: "999.00" }]);
    expect((await db.orderItem.findFirstOrThrow({ where: { orderId: r1.order.id } })).unitPrice.toString()).toBe("350");
    await Cat.setTiers(admin.id, productId, null, [{ minQty: 12, maxQty: 49, unitPrice: "350.00" }, { minQty: 50, maxQty: 199, unitPrice: "320.00" }, { minQty: 200, maxQty: null, unitPrice: "290.00" }]);
  });
  it("never oversells: two simultaneous orders for the last stock → exactly one wins", async () => {
    const a = await makeDistributor("a@example.com"), b = await makeDistributor("b@example.com");
    await Cart.setCartItem(a, { variantSku: sku("9", "BRO") }, 60); await Cart.setCartItem(b, { variantSku: sku("9", "BRO") }, 60);
    const input = V.checkoutSchema.parse({ paymentMethod: "BANK_TRANSFER", shippingAddress: addr });
    const res = await Promise.allSettled([Orders.placeOrder(a, { kind: "cart" }, input, key()), Orders.placeOrder(b, { kind: "cart" }, input, key())]);
    expect(res.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const lost = res.find((r) => r.status === "rejected") as PromiseRejectedResult; expect((lost.reason as HttpError).code).toBe("OUT_OF_STOCK");
    expect((await db.productVariant.findUniqueOrThrow({ where: { sku: sku("9", "BRO") } })).reserved).toBe(60);
  });
  it("uses a coupon once per use limit and can be released on cancel", async () => {
    await Settings.createCoupon(admin.id, Settings.couponSchema.parse({ code: "ONCE10", type: "PERCENT", value: "10", maxUses: 1 }));
    const ravi = await signIn("ravi@example.com"); await Cart.setCartItem(ravi, { variantSku: sku("8", "BLA") }, 12);
    const input = V.checkoutSchema.parse({ paymentMethod: "BANK_TRANSFER", shippingAddress: addr, couponCode: "once10" });
    const o = await Orders.placeOrder(ravi, { kind: "cart" }, input, key()); expect(o.order.discountTotal.toString()).toBe("420");
    await Cart.setCartItem(ravi, { variantSku: sku("8", "BLA") }, 12); expect(await code(Orders.placeOrder(ravi, { kind: "cart" }, input, key()))).toBe("BAD_COUPON");
    await Orders.cancelOwnOrder(ravi, o.order.id); expect((await db.coupon.findFirstOrThrow()).usedCount).toBe(0);
    await Cart.setCartItem(ravi, { variantSku: sku("8", "BLA") }, 0);
  });
});

describe("4. fulfilment, payments, invoices", () => {
  let orderId = "";
  it("enforces the order lifecycle and commits stock only on shipment", async () => {
    orderId = (await db.order.findFirstOrThrow({ where: { user: { email: "ravi@example.com" }, status: "PENDING" }, orderBy: { placedAt: "asc" } })).id;
    expect(await code(Orders.changeOrderStatus(admin.id, orderId, V.statusChangeSchema.parse({ to: "SHIPPED", shipment: { carrier: "X" } })))).toBe("INVALID_TRANSITION");
    for (const to of ["CONFIRMED", "PROCESSING", "PACKED"] as const) await Orders.changeOrderStatus(admin.id, orderId, V.statusChangeSchema.parse({ to }));
    expect(await code(Orders.changeOrderStatus(admin.id, orderId, V.statusChangeSchema.parse({ to: "SHIPPED" })))).toBe("SHIPMENT_REQUIRED");
    const before = await db.productVariant.findUniqueOrThrow({ where: { sku: sku("8", "BLA") } });
    await Orders.changeOrderStatus(admin.id, orderId, V.statusChangeSchema.parse({ to: "SHIPPED", shipment: { carrier: "BlueDart", trackingNumber: "T123", trackingUrl: "https://track.example.com/T123" } }));
    const after = await db.productVariant.findUniqueOrThrow({ where: { sku: sku("8", "BLA") } });
    expect([after.onHand, after.reserved]).toEqual([before.onHand - 12, before.reserved - 12]);
    expect(await code(Orders.changeOrderStatus(admin.id, orderId, V.statusChangeSchema.parse({ to: "CANCELLED" })))).toBe("INVALID_TRANSITION");
    await Orders.changeOrderStatus(admin.id, orderId, V.statusChangeSchema.parse({ to: "DELIVERED" }));
    expect((await db.shipment.findFirstOrThrow({ where: { orderId } })).deliveredAt).toBeTruthy();
    expect((await db.orderStatusHistory.findMany({ where: { orderId } })).map((h) => h.to)).toEqual(["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED"]);
  });
  it("records offline payments without overpaying and marks PAID only when fully received", async () => {
    expect(await code(Pay.recordOfflinePayment(admin.id, orderId, V.offlinePaymentSchema.parse({ method: "BANK_TRANSFER", amount: "5000" })))).toBe("BAD_AMOUNT");
    expect((await Pay.recordOfflinePayment(admin.id, orderId, V.offlinePaymentSchema.parse({ method: "BANK_TRANSFER", amount: "1000.00", reference: "UTR1" }))).paymentStatus).toBe("PENDING");
    expect((await db.order.findUniqueOrThrow({ where: { id: orderId } })).paymentStatus).toBe("PENDING");
    expect((await Pay.recordOfflinePayment(admin.id, orderId, V.offlinePaymentSchema.parse({ method: "BANK_TRANSFER", amount: "3528.00", reference: "UTR2" }))).paymentStatus).toBe("PAID");
  });
  it("generates one invoice with a fiscal-year number and guards access", async () => {
    const inv = await Orders.generateInvoice(admin.id, orderId); expect(inv.invoiceNumber).toMatch(/^INV\/\d{4}-\d{2}\/\d{6}$/); expect(inv.created).toBe(true);
    expect((await Orders.generateInvoice(admin.id, orderId)).created).toBe(false);
    const html = await Orders.invoiceHtml(await signIn("ravi@example.com"), orderId); expect(html).toContain(inv.invoiceNumber); expect(html).toContain("4528.00"); expect(html).toContain("DRAFT FORMAT");
    expect(await code(Orders.invoiceHtml(await signIn("a@example.com"), orderId))).toBe("NOT_FOUND");
    const pdf = await Orders.invoicePdf(await signIn("ravi@example.com"), orderId); expect(pdf.data.subarray(0, 5).toString()).toBe("%PDF-"); expect(pdf.data.length).toBeGreaterThan(1500); expect(pdf.name).toMatch(/^INV-\d{4}-\d{2}-\d{6}\.pdf$/);
    const f = `/tmp/inv-${Date.now()}.pdf`; (await import("node:fs")).writeFileSync(f, pdf.data); let text = ""; try { text = (await import("node:child_process")).execFileSync("pdftotext", ["-layout", f, "-"]).toString(); } catch { /* pdftotext not installed: skip the text check */ }
    if (text) { expect(text).toContain(inv.invoiceNumber); expect(text).toContain("4,528.00"); expect(text).toContain("DRAFT FORMAT"); }
    expect(await code(Orders.invoicePdf(await signIn("a@example.com"), orderId))).toBe("NOT_FOUND");
    const pending = await db.order.findFirstOrThrow({ where: { status: "PENDING" } }); expect(await code(Orders.generateInvoice(admin.id, pending.id))).toBe("NOT_INVOICEABLE");
  });
  it("processes Razorpay webhooks: bad signature, wrong amount, success, duplicate", async () => {
    const ravi = await signIn("ravi@example.com"); await Cart.setCartItem(ravi, { variantSku: sku("8", "BLA") }, 12);
    const o = (await Orders.placeOrder(ravi, { kind: "cart" }, V.checkoutSchema.parse({ paymentMethod: "RAZORPAY", shippingAddress: addr }), key())).order;
    await db.$transaction([db.payment.create({ data: { orderId: o.id, method: "RAZORPAY", mode: "TEST", status: "PENDING", amount: o.grandTotal, providerOrderId: "order_TEST1" } }), db.order.update({ where: { id: o.id }, data: { paymentStatus: "PENDING" } })]); // what startRazorpayPayment does
    const body = (amount: number, id = "pay_TEST1") => JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id, order_id: "order_TEST1", amount } } } });
    const sig = (raw: string) => createHmac("sha256", "whsec_test").update(raw).digest("hex");
    const good = body(452800);
    expect(await code(Pay.handleRazorpayWebhook(good, "deadbeef", "evt_1"))).toBe("BAD_SIGNATURE");
    expect(await code(Pay.handleRazorpayWebhook(body(100), sig(body(100)), "evt_2"))).toBe("AMOUNT_MISMATCH");
    expect((await db.order.findUniqueOrThrow({ where: { id: o.id } })).paymentStatus).toBe("PENDING");
    expect(await Pay.handleRazorpayWebhook(good, sig(good), "evt_3")).toMatchObject({ duplicate: false });
    expect((await db.order.findUniqueOrThrow({ where: { id: o.id } })).paymentStatus).toBe("PAID");
    expect(await Pay.handleRazorpayWebhook(good, sig(good), "evt_3")).toMatchObject({ duplicate: true });
    expect(await Pay.handleRazorpayWebhook(good, sig(good), "evt_4")).toMatchObject({ duplicate: false }); // new event id, same payment: still paid once
    expect(await db.payment.count({ where: { orderId: o.id, status: "PAID" } })).toBe(1);
    expect(await db.webhookEvent.count()).toBeGreaterThanOrEqual(2);
    expect(await code(Orders.cancelOwnOrder(ravi, o.id))).toBe("NOT_CANCELLABLE"); // paid orders need staff
    const cancelled = await Orders.changeOrderStatus(admin.id, o.id, V.statusChangeSchema.parse({ to: "CANCELLED" })); expect(cancelled.refundRequired).toBe(true);
  });

  it("does not mark Razorpay payments paid until the provider confirms captured status and exact amount", async () => {
    const ravi = await signIn("ravi@example.com");
    await Cart.setCartItem(ravi, { variantSku: sku("8", "BLA") }, 12);
    const o = (await Orders.placeOrder(ravi, { kind: "cart" }, V.checkoutSchema.parse({ paymentMethod: "RAZORPAY", shippingAddress: addr }), key())).order;
    await db.$transaction([
      db.payment.create({ data: { orderId: o.id, method: "RAZORPAY", mode: "TEST", status: "PENDING", amount: o.grandTotal, providerOrderId: "order_TEST_CONFIRM" } }),
      db.order.update({ where: { id: o.id }, data: { paymentStatus: "PENDING" } })
    ]);
    const paymentId = "pay_TEST_CONFIRM";
    const signature = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!).update(`order_TEST_CONFIRM|${paymentId}`).digest("hex");
    const payload = (status: string) => new Response(JSON.stringify({ id: paymentId, order_id: "order_TEST_CONFIRM", amount: 452800, currency: "INR", status }), { status: 200, headers: { "Content-Type": "application/json" } });
    const providerFetch = vi.fn().mockResolvedValueOnce(payload("authorized")).mockResolvedValueOnce(payload("captured"));
    vi.stubGlobal("fetch", providerFetch);
    try {
      expect(await code(Pay.confirmRazorpayPayment(ravi, { razorpay_order_id: "order_TEST_CONFIRM", razorpay_payment_id: paymentId, razorpay_signature: signature }))).toBe("PAYMENT_NOT_CAPTURED");
      expect((await db.order.findUniqueOrThrow({ where: { id: o.id } })).paymentStatus).toBe("PENDING");
      expect(await Pay.confirmRazorpayPayment(ravi, { razorpay_order_id: "order_TEST_CONFIRM", razorpay_payment_id: paymentId, razorpay_signature: signature })).toMatchObject({ status: "PAID", duplicate: false });
      expect((await db.order.findUniqueOrThrow({ where: { id: o.id } })).paymentStatus).toBe("PAID");
    } finally {
      vi.unstubAllGlobals();
    }
  });

});

describe("5. quotations and credit", () => {
  it("quotes, accepts and converts at the quoted price; expired quotes cannot convert", async () => {
    jar.store.clear(); const rita = (await signIn("retail@example.com"));
    const q = await Quotes.requestQuotation(rita, V.quoteRequestSchema.parse({ items: [{ variantSku: sku("8", "BLA"), qty: 40 }], note: "Bulk" })); expect(q.number).toMatch(/^QUO-\d{4}-\d{6}$/);
    expect(await code(Quotes.acceptQuotation(rita, q.id))).toBe("BAD_STATE");
    const item = q.items[0];
    expect(await code(Quotes.setQuote(admin.id, q.id, V.quoteSetSchema.parse({ validUntil: "2020-01-01", items: [{ itemId: item.id, quotedPrice: "250.00" }] })))).toBe("BAD_EXPIRY");
    await Quotes.setQuote(admin.id, q.id, V.quoteSetSchema.parse({ validUntil: new Date(Date.now() + 864e5 * 7).toISOString(), adminNote: "Special price", items: [{ itemId: item.id, quotedPrice: "250.00" }] }));
    await Quotes.acceptQuotation(rita, q.id);
    const order = await Orders.placeOrder(rita, { kind: "quotation", quotationId: q.id }, V.checkoutSchema.parse({ paymentMethod: "BANK_TRANSFER", shippingAddress: addr }), key());
    expect(order.order.items[0].unitPrice.toString()).toBe("250"); expect(order.order.subtotal.toString()).toBe("10000");
    expect((await db.quotation.findUniqueOrThrow({ where: { id: q.id } })).status).toBe("CONVERTED");
    const q2 = await Quotes.requestQuotation(rita, V.quoteRequestSchema.parse({ items: [{ variantSku: sku("8", "BLA"), qty: 12 }] }));
    await Quotes.setQuote(admin.id, q2.id, V.quoteSetSchema.parse({ validUntil: new Date(Date.now() + 864e5).toISOString(), items: [{ itemId: q2.items[0].id, quotedPrice: "260.00" }] })); await Quotes.acceptQuotation(rita, q2.id);
    await db.quotation.update({ where: { id: q2.id }, data: { validUntil: new Date(Date.now() - 1000) } });
    expect(await code(Orders.placeOrder(rita, { kind: "quotation", quotationId: q2.id }, V.checkoutSchema.parse({ paymentMethod: "BANK_TRANSFER", shippingAddress: addr }), key()))).toBe("QUOTE_EXPIRED");
  });
  it("enforces credit terms and the credit limit", async () => {
    const ravi = await signIn("ravi@example.com"); await Cart.setCartItem(ravi, { variantSku: sku("8", "BLA") }, 12);
    const input = V.checkoutSchema.parse({ paymentMethod: "CREDIT_TERMS", shippingAddress: addr });
    expect(await code(Orders.placeOrder(ravi, { kind: "cart" }, input, key()))).toBe("PAYMENT_METHOD_UNAVAILABLE");
    expect(await code(Apps.updateDistributor(admin.id, ravi.id, V.distributorUpdateSchema.parse({ creditEnabled: true })))).toBe("CREDIT_LIMIT_REQUIRED");
    await Apps.updateDistributor(admin.id, ravi.id, V.distributorUpdateSchema.parse({ creditEnabled: true, creditLimit: "6000" }));
    const r = await signIn("ravi@example.com"); expect((await Orders.placeOrder(r, { kind: "cart" }, input, key())).order.paymentMethod).toBe("CREDIT_TERMS");
    await Cart.setCartItem(r, { variantSku: sku("8", "BLA") }, 12); expect(await code(Orders.placeOrder(r, { kind: "cart" }, input, key()))).toBe("CREDIT_LIMIT");
    expect(await Admin.creditUsed(r.id)).toBe("4528.00");
    await Apps.updateDistributor(admin.id, ravi.id, V.distributorUpdateSchema.parse({ status: "SUSPENDED" }));
    expect(await code(Auth.login(V.loginSchema.parse({ email: "ravi@example.com", password: PW })))).toBe("ACCOUNT_INACTIVE");
  });
});

describe("6. admin queries run on real SQL", () => {
  it("overview, report, inventory, export and application list work", async () => {
    const o = await Admin.adminOverview(); expect(o.orders).toBeGreaterThan(3); expect(o.best.map((b) => b.sku).sort()).toEqual([sku("8", "BLA"), sku("9", "BRO")]); expect(o.best[0].qty).toBeGreaterThanOrEqual(o.best[1].qty); expect(o.best.find((b) => b.sku === sku("9", "BRO"))!.qty).toBe(60); // cancelled orders are excluded expect(Number(o.booked)).toBeGreaterThan(0); expect(o.distributors).toBeGreaterThanOrEqual(2);
    const days = await Admin.salesByDay(new Date(Date.now() - 864e5 * 2), new Date(Date.now() + 864e5 * 2)); expect(days.length).toBeGreaterThan(0); expect(days[0].day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect((await Admin.inventoryList(1))[0]).toHaveProperty("onHand");
    const csv = await Admin.exportProductsCsv(); expect(csv.split("\r\n")[0]).toContain("product_sku"); expect(csv).toContain("12-49@350"); 
    expect((await Apps.listApplications("APPROVED", 1)).length).toBeGreaterThanOrEqual(3);
    expect((await Admin.auditList(1)).length).toBeGreaterThan(10);
    expect((await Cat.adminProducts(undefined, 1))[0].sku).toBeTruthy();
    expect(await Admin.userPayments((await db.user.findFirstOrThrow({ where: { email: "ravi@example.com" } })).id)).toBeTruthy();
  });
  it("changes a password and signs out other devices", async () => {
    const a = await signIn("a@example.com"); await Admin.changePassword(a, PW, "brand-new-password-1"); expect(await code(Admin.changePassword(a, "wrong-password-xx", "another-password-2"))).toBe("BAD_PASSWORD");
    jar.store.clear(); await Auth.login(V.loginSchema.parse({ email: "a@example.com", password: "brand-new-password-1" })); expect(await getCurrentUser()).toBeTruthy();
  });
});
async function Admin_update(userId: string, p: object) { await Apps.updateDistributor(admin.id, userId, V.distributorUpdateSchema.parse(p)); }
