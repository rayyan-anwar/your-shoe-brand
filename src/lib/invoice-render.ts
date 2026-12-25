import { escapeHtml as e } from "./format";
export type InvoiceSnapshot = {
  invoiceNumber: string; issuedAt: string; orderNumber: string; draft: boolean; placeOfSupply: string | null;
  seller: { legalName: string; gstin?: string | null; address: string; stateCode?: string | null; email?: string | null; phone?: string | null };
  buyer: { name: string; businessName?: string | null; gstin?: string | null; billingAddress: string; shippingAddress: string };
  lines: { sku: string; name: string; size: string; color: string; qty: number; unitPrice: string; discount: string; taxable: string; taxRate: string; cgst: string; sgst: string; igst: string; total: string }[];
  totals: { subtotal: string; discount: string; shipping: string; shippingTax: string; tax: string; grand: string };
};
export function renderInvoiceHtml(s: InvoiceSnapshot): string {
  const rows = s.lines.map((l) => `<tr><td>${e(l.sku)}<br>${e(l.name)} (${e(l.size)}, ${e(l.color)})</td><td>${l.qty}</td><td>${e(l.unitPrice)}</td><td>${e(l.discount)}</td><td>${e(l.taxable)}</td><td>${e(l.taxRate)}%</td><td>${e(l.cgst)}</td><td>${e(l.sgst)}</td><td>${e(l.igst)}</td><td>${e(l.total)}</td></tr>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Invoice ${e(s.invoiceNumber)}</title><style>body{font:14px system-ui,sans-serif;margin:2rem;color:#111;background:#fff}.brand{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #b58a35;padding-bottom:14px;margin-bottom:18px}.wordmark{font:900 30px/1.05 Arial,sans-serif;letter-spacing:5px;color:#111}.wordmark span{color:#b58a35}.parent{font-size:10px;letter-spacing:2px;color:#777;margin-top:5px}.doc{font-size:12px;letter-spacing:2px;color:#9a742d;text-transform:uppercase}table{border-collapse:collapse;width:100%;margin-top:22px}td,th{border:1px solid #bbb;padding:6px;text-align:right}td:first-child,th:first-child{text-align:left}th{background:#171717;color:#fff}.m{display:flex;gap:2rem;justify-content:space-between;margin-bottom:16px}.n{background:#fff4d6;padding:6px;margin-top:1rem}.foot{border-top:1px solid #c8a65b;margin-top:32px;padding-top:12px;color:#666;font-size:11px;text-align:center}</style></head><body>
<header class="brand"><div><div class="wordmark">VAY<span>R</span>O</div><div class="parent">R-ALPHA GLOBAL</div></div><div class="doc">Tax invoice</div></header>
<h1>Invoice ${e(s.invoiceNumber)}</h1><p>Order ${e(s.orderNumber)} · Issued ${e(s.issuedAt.slice(0, 10))} · Place of supply: ${e(s.placeOfSupply ?? "not determined")}</p>
<div class="m"><div><b>Seller</b><br>${e(s.seller.legalName)}<br>${e(s.seller.address)}<br>${s.seller.gstin ? "GSTIN " + e(s.seller.gstin) : ""}</div><div><b>Bill to</b><br>${e(s.buyer.businessName ?? s.buyer.name)}<br>${e(s.buyer.billingAddress)}<br>${s.buyer.gstin ? "GSTIN " + e(s.buyer.gstin) : ""}</div><div><b>Ship to</b><br>${e(s.buyer.shippingAddress)}</div></div>
<table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Discount</th><th>Taxable</th><th>GST</th><th>CGST</th><th>SGST</th><th>IGST</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>
<p>Subtotal ${e(s.totals.subtotal)} · Discount ${e(s.totals.discount)} · Shipping ${e(s.totals.shipping)} (GST ${e(s.totals.shippingTax)}) · Total GST ${e(s.totals.tax)}</p><h2>Amount due: ₹${e(s.totals.grand)}</h2>
${s.draft ? '<p class="n">DRAFT FORMAT: tax calculations and invoice layout must be reviewed for the business before production use.</p>' : ""}<footer class="foot">VAYRO · A footwear brand by R-Alpha Global</footer></body></html>`;
}
