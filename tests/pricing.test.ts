import { describe, expect, it } from "vitest";
import { priceLines, tierPrice, tiersForGroup, validateTierSet, type PriceLineIn, type Tier } from "../src/lib/pricing";
import { assembleTotals, allocateDiscount, couponDiscount, gst, placeOfSupply } from "../src/lib/tax";
import { s2, D, toPaise } from "../src/lib/money";

const tiers: Tier[] = [
  { groupId: null, minQty: 12, maxQty: 49, unitPrice: "350.00" },
  { groupId: null, minQty: 50, maxQty: 199, unitPrice: "320.00" },
  { groupId: null, minQty: 200, maxQty: null, unitPrice: "290.00" },
];
const line = (o: Partial<PriceLineIn> = {}): PriceLineIn => ({ variantId: "v1", productId: "p1", sku: "MCS-101-8-BLK", productName: "Men's Casual Shoe", size: "8", color: "Black", qty: 12, moq: 12, packQty: 1, gstRate: "5", available: 1000, published: true, tiers, ...o });

describe("tier selection", () => {
  it.each([[12, "350"], [49, "350"], [50, "320"], [199, "320"], [200, "290"], [5000, "290"]])("qty %i -> %s", (q, p) => expect(tierPrice(tiers, q)!.toString()).toBe(p));
  it("returns null below the first tier", () => expect(tierPrice(tiers, 11)).toBeNull());
  it("group tiers replace default tiers; fallback to default", () => {
    const g = [...tiers, { groupId: "g1", minQty: 12, maxQty: null, unitPrice: "300.00" }];
    expect(tiersForGroup(g, "g1")).toHaveLength(1);
    expect(tiersForGroup(g, "other")).toHaveLength(3);
    expect(tiersForGroup(g, null)).toHaveLength(3);
  });
  it("validates tier sets", () => {
    expect(validateTierSet(tiers)).toBeNull();
    expect(validateTierSet([{ minQty: 1, maxQty: 10, unitPrice: "5" }, { minQty: 10, maxQty: null, unitPrice: "4" }])).toMatch(/overlap/);
    expect(validateTierSet([{ minQty: 1, maxQty: 10, unitPrice: "5" }, { minQty: 11, maxQty: null, unitPrice: "6" }])).toMatch(/increase/);
    expect(validateTierSet([{ minQty: 1, maxQty: null, unitPrice: "5" }, { minQty: 11, maxQty: null, unitPrice: "4" }])).toMatch(/open-ended/);
    expect(validateTierSet([{ minQty: 5, maxQty: 2, unitPrice: "5" }])).toMatch(/below/);
    expect(validateTierSet([])).toMatch(/At least/);
  });
});

describe("priceLines", () => {
  it("prices the example product by total quantity across sizes", () => {
    const r = priceLines([line({ variantId: "a", qty: 6 }), line({ variantId: "b", size: "9", qty: 6 })], { groupId: null });
    expect(r.issues).toEqual([]);
    expect(r.lines.map((l) => l.unitPrice)).toEqual(["350.00", "350.00"]);
    expect(r.subtotal).toBe("4200.00");
  });
  it("moves to the next tier at 50 pairs", () => expect(priceLines([line({ qty: 50 })], { groupId: null }).subtotal).toBe("16000.00"));
  it("enforces MOQ once per product", () => {
    const r = priceLines([line({ variantId: "a", qty: 5 }), line({ variantId: "b", qty: 6 })], { groupId: null });
    expect(r.issues.map((i) => i.code)).toEqual(["MOQ_NOT_MET"]);
  });
  it("applies individual discount to tier price", () => expect(priceLines([line()], { groupId: null, discountPct: "10" }).lines[0].unitPrice).toBe("315.00"));
  it("flags stock shortfalls including duplicate lines for one variant", () => {
    const r = priceLines([line({ qty: 8, available: 10 }), line({ qty: 8, available: 10 })], { groupId: null });
    expect(r.issues.map((i) => i.code)).toContain("OUT_OF_STOCK");
  });
  it("flags pack multiples, bad quantities and unpublished products", () => {
    expect(priceLines([line({ qty: 13, packQty: 12 })], { groupId: null }).issues[0].code).toBe("PACK_MULTIPLE");
    expect(priceLines([line({ qty: 1.5 })], { groupId: null }).issues[0].code).toBe("INVALID_QTY");
    expect(priceLines([line({ qty: -3 })], { groupId: null }).issues[0].code).toBe("INVALID_QTY");
    expect(priceLines([line({ published: false })], { groupId: null }).issues[0].code).toBe("UNAVAILABLE");
  });
  it("reports NO_PRICE when no tier covers the quantity", () => expect(priceLines([line({ qty: 5, moq: 1 })], { groupId: null }).issues[0].code).toBe("NO_PRICE"));
  it("uses quoted prices without tiers or MOQ, and ignores the discount", () => {
    const r = priceLines([line({ qty: 3, tiers: [], fixedUnitPrice: "280.00" })], { groupId: null, discountPct: "50" });
    expect(r.issues).toEqual([]); expect(r.subtotal).toBe("840.00");
  });
  it("is exact with decimals", () => expect(priceLines([line({ qty: 3, moq: 1, tiers: [{ groupId: null, minQty: 1, maxQty: null, unitPrice: "33.33" }] })], { groupId: null }).subtotal).toBe("99.99"));
});

describe("tax and totals", () => {
  it("splits CGST/SGST within a state and IGST across states", () => {
    expect(gst("1000.00", "12", true)).toEqual({ cgst: "60.00", sgst: "60.00", igst: "0.00", tax: "120.00" });
    expect(gst("1000.00", "12", false)).toEqual({ cgst: "0.00", sgst: "0.00", igst: "120.00", tax: "120.00" });
  });
  it("rounds half up and keeps CGST+SGST equal to total tax", () => expect(gst("100.10", "5", true)).toEqual({ cgst: "2.51", sgst: "2.50", igst: "0.00", tax: "5.01" }));
  it("allocates discounts exactly", () => {
    const a = allocateDiscount(["100.00", "100.00", "100.00"], "10.00");
    expect(a).toEqual(["3.33", "3.33", "3.34"]);
    expect(allocateDiscount(["50.00"], "999")).toEqual(["50.00"]);
    expect(allocateDiscount(["0.00"], "5")).toEqual(["0.00"]);
  });
  it("computes coupon discounts with a cap", () => {
    expect(couponDiscount("PERCENT", "10", "4200.00")).toBe("420.00");
    expect(couponDiscount("FIXED", "5000", "4200.00")).toBe("4200.00");
  });
  it("assembles an order total", () => {
    const t = assembleTotals({ lines: [{ lineTotal: "4200.00", gstRate: "12" }], couponDiscount: "200.00", shipping: { flat: "100.00", freeAbove: null, gstRate: "18" }, sellerState: "09", buyerState: "09" });
    expect(t.lines[0]).toMatchObject({ discount: "200.00", taxable: "4000.00", cgst: "240.00", sgst: "240.00" });
    expect(t).toMatchObject({ subtotal: "4200.00", discountTotal: "200.00", shippingTotal: "100.00", shippingTax: "18.00", taxTotal: "498.00", grandTotal: "4598.00", intraState: true });
  });
  it("gives free shipping above the threshold and uses IGST for other states", () => {
    const t = assembleTotals({ lines: [{ lineTotal: "10000.00", gstRate: "5" }], couponDiscount: "0", shipping: { flat: "250.00", freeAbove: "5000", gstRate: "18" }, sellerState: "09", buyerState: "27" });
    expect(t.shippingTotal).toBe("0.00"); expect(t.lines[0].igst).toBe("500.00"); expect(t.grandTotal).toBe("10500.00");
  });
  it("derives place of supply", () => {
    expect(placeOfSupply("27AAPFU0939F1ZV", "Kerala")).toBe("27");
    expect(placeOfSupply(null, "Uttar Pradesh")).toBe("09");
    expect(placeOfSupply("bad", "Jammu & Kashmir")).toBe("01");
    expect(placeOfSupply(null, "Nowhere")).toBeNull();
  });
  it("money helpers", () => { expect(s2(D("0.1").plus("0.2"))).toBe("0.30"); expect(toPaise("4598.00")).toBe(459800); expect(toPaise("10.005")).toBe(1001); });
});
