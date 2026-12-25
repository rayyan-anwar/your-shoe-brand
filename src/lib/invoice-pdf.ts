import PDFDocument from "pdfkit";
import type { InvoiceSnapshot } from "./invoice-render";
// Standard PDF fonts cover Latin text only, and have no rupee sign: amounts are written "INR". Other scripts print as "?". The HTML invoice shows everything.
const t = (s: unknown) => String(s ?? "").replace(/[^\u0000-\u00ff]/g, "?");
const inr = (v: string) => `INR ${Number(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export function renderInvoicePdf(s: InvoiceSnapshot): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40, info: { Title: `Tax invoice ${t(s.invoiceNumber)}`, Author: t(s.seller.legalName) } });
    const chunks: Buffer[] = []; doc.on("data", (c: Buffer) => chunks.push(c)); doc.on("end", () => resolve(Buffer.concat(chunks))); doc.on("error", reject);
    doc.font("Helvetica-Bold").fontSize(25).fillColor("#111111").text("VAYRO", 40, 34, { characterSpacing: 4 });
    doc.font("Helvetica-Bold").fontSize(9).fillColor("#b58a35").text("R-ALPHA GLOBAL", 42, 62, { characterSpacing: 2 });
    doc.font("Helvetica-Bold").fontSize(13).fillColor("#111111").text("TAX INVOICE", 390, 43, { width: 165, align: "right" });
    doc.moveTo(40, 82).lineTo(555, 82).lineWidth(2).strokeColor("#b58a35").stroke();
    doc.font("Helvetica").fontSize(9).fillColor("#111111").text(`Invoice no: ${t(s.invoiceNumber)}    Order: ${t(s.orderNumber)}    Date: ${s.issuedAt.slice(0, 10)}    Place of supply: ${t(s.placeOfSupply ?? "not determined")}`, 40, 66);
    const block = (title: string, lines: string[], x: number) => { doc.font("Helvetica-Bold").fontSize(9).text(title, x, 92, { width: 165 }); doc.font("Helvetica").fontSize(9).text(lines.filter(Boolean).map(t).join("\n"), x, 106, { width: 165 }); };
    block("Seller", [s.seller.legalName, s.seller.address, s.seller.gstin ? `GSTIN ${s.seller.gstin}` : ""], 40);
    block("Bill to", [s.buyer.businessName ?? s.buyer.name, s.buyer.billingAddress, s.buyer.gstin ? `GSTIN ${s.buyer.gstin}` : ""], 215);
    block("Ship to", [s.buyer.shippingAddress], 390);
    const cols: [string, number][] = [["Item", 140], ["Qty", 28], ["Rate", 52], ["Taxable", 56], ["GST%", 28], ["CGST", 50], ["SGST", 50], ["IGST", 50], ["Total", 61]];
    const header = (y: number) => { let x = 40; doc.rect(40, y, 515, 16).fill("#eeeeee"); doc.fillColor("#000").font("Helvetica-Bold").fontSize(8); for (const [n, w] of cols) { doc.text(n, x + 2, y + 4, { width: w - 4 }); x += w; } return y + 20; };
    let y = header(190); doc.font("Helvetica").fontSize(8);
    for (const l of s.lines) {
      const cells = [`${l.sku}\n${l.name} (${l.size}, ${l.color})`, String(l.qty), l.unitPrice, l.taxable, l.taxRate, l.cgst, l.sgst, l.igst, l.total].map(t);
      const h = Math.max(doc.heightOfString(cells[0], { width: cols[0][1] - 4 }), 12) + 6;
      if (y + h > 760) { doc.addPage(); y = header(40); doc.font("Helvetica").fontSize(8); }
      let x = 40; cells.forEach((c, i) => { doc.text(c, x + 2, y, { width: cols[i][1] - 4, align: i === 0 ? "left" : "right" }); x += cols[i][1]; });
      y += h; doc.moveTo(40, y - 3).lineTo(555, y - 3).strokeColor("#cccccc").stroke();
    }
    if (y > 650) { doc.addPage(); y = 40; }
    const rows: [string, string][] = [["Subtotal", s.totals.subtotal], ["Discount", s.totals.discount], ["Shipping", s.totals.shipping], ["GST on shipping", s.totals.shippingTax], ["Total GST", s.totals.tax]];
    y += 8; doc.font("Helvetica").fontSize(9); for (const [k, v] of rows) { doc.text(k, 330, y, { width: 120 }); doc.text(inr(v), 450, y, { width: 105, align: "right" }); y += 14; }
    doc.font("Helvetica-Bold").fontSize(11).text("Amount due", 330, y + 4, { width: 120 }); doc.text(inr(s.totals.grand), 450, y + 4, { width: 105, align: "right" });
    doc.moveTo(40, Math.min(y + 62, 770)).lineTo(555, Math.min(y + 62, 770)).lineWidth(0.7).strokeColor("#b58a35").stroke();
    doc.font("Helvetica").fontSize(8).fillColor("#666666").text("VAYRO  |  A footwear brand by R-Alpha Global", 40, Math.min(y + 70, 778), { width: 515, align: "center" });
    if (s.draft) doc.font("Helvetica-Oblique").fontSize(8).fillColor("#9a3b00").text("DRAFT FORMAT: tax calculations and invoice layout must be reviewed for the business before production use.", 40, y + 40, { width: 515 });
    doc.end();
  });
}
