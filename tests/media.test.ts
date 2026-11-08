import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { safeKey } from "../src/lib/storage";
import { safeFilename, sniffDoc, sniffImage } from "../src/lib/uploads";
import { parseProductCsv, parseTierSpec } from "../src/lib/product-csv";
import { renderInvoicePdf } from "../src/lib/invoice-pdf";
import { processProductImage } from "../src/lib/images";

const img = (w: number, h: number, fmt: "png" | "jpeg" = "png", exif = false) => { let s = sharp({ create: { width: w, height: h, channels: 3, background: { r: 180, g: 140, b: 90 } } }); if (exif) s = s.withMetadata({ exif: { IFD0: { Copyright: "SECRET-OWNER" } } }); return fmt === "png" ? s.png().toBuffer() : s.jpeg().toBuffer(); };
describe("storage keys and file sniffing", () => {
  it("rejects path traversal and odd keys", () => { for (const bad of ["../etc/passwd", "a/../b", "/abs", "a//b", "A/b", "dir/", "", "x\\y", "a b"]) expect(() => safeKey(bad)).toThrow(); expect(safeKey("products/abc/0123456789abcdef-640.webp")).toBeTruthy(); });
  it("identifies files by content, not by name", () => {
    expect(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("jpg"); expect(sniffImage(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(8)]))).toBe("png"); expect(sniffImage(Buffer.from("RIFF1234WEBPVP8 "))).toBe("webp");
    for (const bad of ['<svg xmlns="http://www.w3.org/2000/svg"></svg>', "GIF89a      ", "MZ\x90\x00\x03\x00\x00\x00\x04\x00", "short"]) { expect(sniffImage(Buffer.from(bad))).toBeNull(); expect(sniffDoc(Buffer.from(bad))).toBeNull(); }
    expect(sniffDoc(Buffer.from("%PDF-1.4\n"))).toBe("pdf"); expect(sniffDoc(Buffer.from("RIFF1234WEBPVP8 "))).toBeNull();
    expect(safeFilename("C:\\x\\../évil<script>.pdf")).toBe("_vil_script_.pdf"); expect(safeFilename("")).toBe("file");
  });
});
describe("image processing", () => {
  it("creates responsive AVIF/WebP/JPEG that decode, and never enlarges", async () => {
    const o = await processProductImage(await img(1200, 900)); expect(o.widths).toEqual([320, 640, 960, 1200]); expect(o.width).toBe(960); expect(o.height).toBe(720);
    expect(o.files.map((f) => f.name)).toEqual(["320.webp", "320.avif", "640.webp", "640.avif", "960.webp", "960.avif", "1200.webp", "1200.avif", "fb.jpg"]);
    const fmt = async (n: string) => (await sharp(o.files.find((f) => f.name === n)!.data).metadata()).format; expect(await fmt("640.webp")).toBe("webp"); expect(await fmt("640.avif")).toBe("heif"); expect(await fmt("fb.jpg")).toBe("jpeg");
    expect((await sharp(o.files.find((f) => f.name === "1200.webp")!.data).metadata()).width).toBe(1200); expect(o.hash).toMatch(/^[0-9a-f]{16}$/);
    expect((await processProductImage(await img(400, 400))).widths).toEqual([320, 400]);
  });
  it("strips EXIF from public files but keeps the original untouched", async () => {
    const src = await img(800, 600, "jpeg", true); expect((await sharp(src).metadata()).exif).toBeTruthy(); const o = await processProductImage(src);
    for (const f of o.files) expect((await sharp(f.data).metadata()).exif).toBeUndefined(); expect(o.original.data.equals(src)).toBe(true); expect(o.original.name).toBe("orig.jpg");
  });
  it("refuses bad uploads", async () => {
    const code = (p: Promise<unknown>) => p.then(() => "OK", (e) => e.code);
    expect(await code(processProductImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500"><script>alert(1)</script></svg>')))).toBe("BAD_IMAGE"); expect(await code(processProductImage(await img(200, 200)))).toBe("TOO_SMALL");
    expect(await code(processProductImage(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)])))).toBe("BAD_IMAGE"); expect(await code(processProductImage(Buffer.alloc(9 * 1024 * 1024, 0xff)))).toBe("TOO_LARGE");
  });
});
describe("CSV product import parsing", () => {
  it("parses tier specs", () => { expect(parseTierSpec("12-49@350;50-199@320.50;200+@290")).toEqual([{ minQty: 12, maxQty: 49, unitPrice: "350" }, { minQty: 50, maxQty: 199, unitPrice: "320.50" }, { minQty: 200, maxQty: null, unitPrice: "290" }]); for (const b of ["12@350", "12-49@abc", "x", "12-49@350;;oops"]) expect(parseTierSpec(b)).toBeNull(); expect(parseTierSpec("")).toEqual([]); });
  it("groups variant rows into products and reports line errors", () => {
    const head = "product_sku,name,category,description,moq,gst_rate,size,color,on_hand,tiers";
    const ok = parseProductCsv(`${head}\nA-1,Shoe A,Casual Shoes,Nice shoe,12,5,8,Black,10,12-49@350;50+@300\nA-1,Shoe A,Casual Shoes,Nice shoe,12,5,9,Black,5,\nB-2,Shoe B,Sandals,A sandal,6,5,7,Tan,0,`);
    expect(ok.errors).toEqual([]); expect(ok.products).toHaveLength(2); expect((ok.products[0].input.variants as unknown[]).length).toBe(2); expect((ok.products[0].input.tiers as unknown[]).length).toBe(2); expect(ok.products[1].input.status).toBe("DRAFT");
    expect(parseProductCsv("sku,name\nx,y").errors[0].message).toMatch(/Missing columns/);
    const bad = parseProductCsv(`${head}\nA-1,Shoe A,C,d,12,5,8,Black,10,12@350\nA-1,Other name,C,d,12,5,8,Black,10,\nA-1,Shoe A,C,d,12,5,9,Black,-3,\n,x,C,d,1,5,7,Red,1,`);
    expect(bad.errors.map((e) => e.line)).toEqual([2, 3, 4, 5]); expect(parseProductCsv("").errors).toHaveLength(1);
  });
});
describe("PDF invoice", () => {
  const line = (n: number) => ({ sku: `SKU-${n}`, name: n === 1 ? "Chaussure d'été 靴" : `Style ${n}`, size: "8", color: "Black", qty: 12, unitPrice: "350.00", discount: "0.00", taxable: "4200.00", taxRate: "5", cgst: "105.00", sgst: "105.00", igst: "0.00", total: "4410.00" });
  it("renders a valid multi-page PDF, including non-Latin text without crashing", async () => {
    const snap = { invoiceNumber: "INV/2026-27/000001", issuedAt: "2026-10-30T00:00:00Z", orderNumber: "ORD-2026-000001", draft: true, placeOfSupply: "32", seller: { legalName: "Sample Pvt Ltd", address: "1 Road, Kochi" }, buyer: { name: "Ravi", businessName: "Ravi Traders ₹", billingAddress: "B", shippingAddress: "S" }, lines: Array.from({ length: 60 }, (_, i) => line(i + 1)), totals: { subtotal: "1", discount: "0.00", shipping: "0.00", shippingTax: "0.00", tax: "1", grand: "2.00" } };
    const pdf = await renderInvoicePdf(snap); expect(pdf.subarray(0, 5).toString()).toBe("%PDF-"); expect(pdf.length).toBeGreaterThan(3000); expect((pdf.toString("latin1").match(/\/Type \/Page\b/g) ?? []).length).toBeGreaterThan(1);
  });
});
