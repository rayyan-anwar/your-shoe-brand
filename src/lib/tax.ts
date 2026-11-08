import { D, r2, s2, sum } from "./money";
import { GSTIN_RE } from "./validation";

// GST state codes. DRAFT: confirm against current official list before production use.
const CODES: Record<string, string> = { "jammu and kashmir": "01", "himachal pradesh": "02", punjab: "03", chandigarh: "04", uttarakhand: "05", haryana: "06", delhi: "07", rajasthan: "08", "uttar pradesh": "09", bihar: "10", sikkim: "11", "arunachal pradesh": "12", nagaland: "13", manipur: "14", mizoram: "15", tripura: "16", meghalaya: "17", assam: "18", "west bengal": "19", jharkhand: "20", odisha: "21", chhattisgarh: "22", "madhya pradesh": "23", gujarat: "24", "dadra and nagar haveli and daman and diu": "26", maharashtra: "27", karnataka: "29", goa: "30", lakshadweep: "31", kerala: "32", "tamil nadu": "33", puducherry: "34", "andaman and nicobar islands": "35", telangana: "36", "andhra pradesh": "37", ladakh: "38" };
export const stateCodeFromName = (n?: string | null) => (n ? CODES[n.trim().toLowerCase().replace(/&/g, "and").replace(/\s+/g, " ")] ?? null : null);
/** Place of supply = GSTIN state prefix when a valid GSTIN is given, else the shipping state. */
export const placeOfSupply = (gstin?: string | null, state?: string | null) => (gstin && GSTIN_RE.test(gstin.toUpperCase()) ? gstin.slice(0, 2) : stateCodeFromName(state));
export const isIntraState = (seller: string | null, buyer: string | null) => !!seller && !!buyer && seller === buyer;

export type TaxOut = { cgst: string; sgst: string; igst: string; tax: string };
export function gst(taxable: string, rate: string, intra: boolean): TaxOut {
  const tax = r2(D(taxable).times(rate).div(100));
  if (!intra) return { cgst: "0.00", sgst: "0.00", igst: s2(tax), tax: s2(tax) };
  const c = r2(tax.div(2));
  return { cgst: s2(c), sgst: s2(tax.minus(c)), igst: "0.00", tax: s2(tax) };
}

export function allocateDiscount(amounts: string[], discount: string): string[] {
  const total = sum(amounts);
  let d = D(discount);
  if (d.gt(total)) d = total;
  if (total.isZero() || d.lte(0)) return amounts.map(() => "0.00");
  let left = d;
  return amounts.map((a, i) => {
    if (i === amounts.length - 1) return s2(left);
    const share = r2(d.times(a).div(total));
    left = left.minus(share);
    return s2(share);
  });
}

export function couponDiscount(type: "PERCENT" | "FIXED", value: string, subtotal: string): string {
  const sub = D(subtotal);
  const raw = type === "PERCENT" ? r2(sub.times(value).div(100)) : D(value);
  return s2(raw.gt(sub) ? sub : raw);
}

export type ShippingCfg = { flat: string; freeAbove: string | null; gstRate: string };
export const computeShipping = (afterDiscount: string, c: ShippingCfg) => (c.freeAbove != null && D(afterDiscount).gte(c.freeAbove) ? "0.00" : s2(c.flat));

export function assembleTotals(i: { lines: { lineTotal: string; gstRate: string }[]; couponDiscount: string; shipping: ShippingCfg; sellerState: string | null; buyerState: string | null }) {
  const intra = isIntraState(i.sellerState, i.buyerState);
  const subtotal = sum(i.lines.map((l) => l.lineTotal));
  const disc = allocateDiscount(i.lines.map((l) => l.lineTotal), i.couponDiscount);
  const lines = i.lines.map((l, n) => {
    const taxable = s2(D(l.lineTotal).minus(disc[n]));
    return { discount: disc[n], taxable, ...gst(taxable, l.gstRate, intra) };
  });
  const discountTotal = sum(disc);
  const shippingAmount = computeShipping(s2(subtotal.minus(discountTotal)), i.shipping);
  const shipTax = gst(shippingAmount, i.shipping.gstRate, intra);
  const taxTotal = sum([...lines.map((l) => l.tax), shipTax.tax]);
  const grand = subtotal.minus(discountTotal).plus(shippingAmount).plus(taxTotal);
  return { lines, intraState: intra, subtotal: s2(subtotal), discountTotal: s2(discountTotal), shippingTotal: shippingAmount, shippingTax: shipTax.tax, taxTotal: s2(taxTotal), grandTotal: s2(grand) };
}
