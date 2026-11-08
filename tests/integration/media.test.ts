import { beforeAll, describe, expect, it } from "vitest";
import sharp from "sharp";
import { db } from "../../src/lib/db";
import { GET as mediaGET } from "../../src/app/media/[...key]/route";
import { storage } from "../../src/lib/storage";
import * as V from "../../src/lib/validation";
import * as Auth from "../../src/lib/services/auth";
import * as Apps from "../../src/lib/services/applications";
import * as Cat from "../../src/lib/services/catalogue";
import * as Media from "../../src/lib/services/media";
import * as Imp from "../../src/lib/services/product-import";

const code = (p: Promise<unknown>) => p.then(() => "OK", (e) => (e?.code ? e.code : `THROWN:${String(e?.message).slice(0, 60)}`));
let adminId = "", productId = "", slug = "", catId = "";
const png = (w = 1200, h = 900, c = 90) => sharp({ create: { width: w, height: h, channels: 3, background: { r: c, g: 120, b: 160 } } }).png().toBuffer();
const file = (b: Buffer, name: string, type: string) => new File([new Uint8Array(b)], name, { type });
beforeAll(async () => {
  const t = await db.$queryRaw<{ tablename: string }[]>`SELECT tablename::text AS tablename FROM pg_tables WHERE schemaname = 'public'`;
  await db.$executeRawUnsafe(`TRUNCATE ${t.map((x) => `"${x.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`);
  adminId = (await Auth.setupFirstAdmin(V.setupAdminSchema.parse({ setupToken: "test-setup-token-0123456789", email: "admin@example.com", name: "Admin", password: "correct-horse-battery" }))).id;
  catId = (await Cat.createCategory(adminId, V.categorySchema.parse({ name: "Casual Shoes" }))).id;
  const p = await Cat.createProduct(adminId, V.productSchema.parse({ sku: "MCS-101", name: "Men's Casual Shoe", description: "Casual lace-up shoe", categoryId: catId, moq: 12, gstRate: "5", status: "PUBLISHED", variants: [{ size: "8", color: "Black", onHand: 10 }], tiers: [{ minQty: 12, maxQty: null, unitPrice: "350.00" }] })); productId = p.id; slug = p.slug;
});

describe("product images", () => {
  it("stores every variant, exposes them publicly, and keeps the original private", async () => {
    const r = await Media.addProductImage(adminId, productId, file(await png(), "shoe.png", "image/png"), "Black casual lace-up shoe, side view");
    expect(r.widths).toEqual([320, 640, 960, 1200]); const row = await db.productImage.findUniqueOrThrow({ where: { id: r.id } }); expect(row.baseKey).toMatch(new RegExp(`^products/${productId}/[0-9a-f]{16}$`));
    for (const w of r.widths) for (const ext of ["webp", "avif"]) expect(await storage.get(`${row.baseKey}-${w}.${ext}`)).toBeTruthy(); expect(await storage.get(`${row.baseKey}-fb.jpg`)).toBeTruthy();
    expect(await storage.get(`private/originals/${productId}/${row.baseKey.split("/").pop()}-orig.png`)).toBeTruthy();
    const pub = await Cat.publicProduct(slug); expect(pub.images[0]).toMatchObject({ alt: "Black casual lace-up shoe, side view", baseKey: row.baseKey, widths: [320, 640, 960, 1200], width: 960, height: 720 });
    const list = await Cat.publicProducts(Cat.listQuery.parse({})); expect(list.items[0].image?.baseKey).toBe(row.baseKey);
  });
  it("serves public files with long cache headers and never private ones", async () => {
    const row = await db.productImage.findFirstOrThrow(); const get = (k: string) => mediaGET(new Request("http://x/media/" + k), { params: Promise.resolve({ key: k.split("/") }) });
    const ok = await get(`${row.baseKey}-640.webp`); expect(ok.status).toBe(200); expect(ok.headers.get("content-type")).toBe("image/webp"); expect(ok.headers.get("cache-control")).toContain("immutable"); expect(ok.headers.get("x-content-type-options")).toBe("nosniff");
    expect((await get(`${row.baseKey}-fb.jpg`)).headers.get("content-type")).toBe("image/jpeg"); expect((await get(`${row.baseKey}-640.avif`)).headers.get("content-type")).toBe("image/avif");
    for (const bad of [`private/originals/${productId}/${row.baseKey.split("/").pop()}-orig.png`, "products/../../etc/passwd", `products/${productId}/zzzzzzzzzzzzzzzz-640.webp`, "private/applications/x/y.pdf"]) expect((await get(bad)).status).toBe(404);
  });
  it("requires alt text, rejects fake/duplicate images, edits alt text, and deletes cleanly", async () => {
    expect(await code(Media.addProductImage(adminId, productId, file(await png(800, 800, 10), "a.png", "image/png"), "ab"))).toBe("BAD_ALT");
    expect(await code(Media.addProductImage(adminId, productId, file(Buffer.from("not an image at all, just text"), "shoe.png", "image/png"), "A real description"))).toBe("BAD_IMAGE");
    expect(await code(Media.addProductImage(adminId, productId, file(await png(), "again.png", "image/png"), "Same picture again"))).toBe("DUPLICATE_IMAGE");
    const second = await Media.addProductImage(adminId, productId, file(await png(900, 700, 30), "b.png", "image/png"), "Brown shoe from above"); expect((await db.productImage.count({ where: { productId } }))).toBe(2);
    await Media.updateImage(adminId, second.id, { alt: "Brown casual shoe, top view" }); expect((await db.productImage.findUniqueOrThrow({ where: { id: second.id } })).alt).toBe("Brown casual shoe, top view");
    const row = await db.productImage.findUniqueOrThrow({ where: { id: second.id } }); await Media.deleteImage(adminId, second.id);
    expect(await db.productImage.count({ where: { id: second.id } })).toBe(0); expect(await storage.get(`${row.baseKey}-fb.jpg`)).toBeNull(); expect(await storage.get(`${row.baseKey}-320.webp`)).toBeNull();
    expect(await code(Media.deleteImage(adminId, second.id))).toBe("NOT_FOUND"); expect(await code(Media.addProductImage(adminId, "nope", file(await png(), "x.png", "image/png"), "Some description"))).toBe("NOT_FOUND");
  });
});

describe("application documents", () => {
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"); let ref = "", appId = "";
  it("accepts PDFs for an open application only, with the right email, and keeps them private", async () => {
    ref = (await Apps.submitApplication(V.applicationSchema.parse({ fullName: "Ravi K", businessName: "Ravi Traders", email: "ravi@example.com", mobile: "9876543210", state: "Kerala", city: "Kochi", address: "12 Market Road", pin: "682001", businessType: "Distributor" }))).reference;
    appId = (await db.distributorApplication.findFirstOrThrow({ where: { reference: ref } })).id;
    expect(await code(Media.addApplicationDocument(ref, "other@example.com", file(pdf, "gst.pdf", "application/pdf")))).toBe("NOT_FOUND");
    expect(await code(Media.addApplicationDocument(ref, "ravi@example.com", file(Buffer.from("MZ\x90\x00 this is an exe"), "gst.pdf", "application/pdf")))).toBe("BAD_TYPE");
    expect(await code(Media.addApplicationDocument(ref, "RAVI@example.com", file(Buffer.alloc(5 * 1024 * 1024 + 10, 1), "big.pdf", "application/pdf")))).toBe("TOO_LARGE");
    const d = await Media.addApplicationDocument(ref, "RAVI@example.com", file(pdf, "../../GST certificate.pdf", "application/pdf")); expect(d.filename).toBe("GST certificate.pdf");
    const got = await Media.getApplicationDocument(appId, d.id); expect(got.data.equals(pdf)).toBe(true); expect(got.mime).toBe("application/pdf");
    expect(await code(Media.getApplicationDocument("some-other-application", d.id))).toBe("NOT_FOUND");
    expect((await db.applicationDocument.findFirstOrThrow()).storageKey).toMatch(/^private\/applications\//);
  });
  it("limits to 5 documents and stops once the application is decided", async () => {
    for (let i = 0; i < 4; i++) await Media.addApplicationDocument(ref, "ravi@example.com", file(Buffer.concat([pdf, Buffer.from(String(i))]), `d${i}.pdf`, "application/pdf"));
    expect(await code(Media.addApplicationDocument(ref, "ravi@example.com", file(Buffer.concat([pdf, Buffer.from("x")]), "6.pdf", "application/pdf")))).toBe("TOO_MANY");
    await Apps.reviewApplication(adminId, appId, V.reviewSchema.parse({ action: "reject" })); expect(await code(Media.addApplicationDocument(ref, "ravi@example.com", file(pdf, "late.pdf", "application/pdf")))).toBe("NOT_FOUND");
  });
});

describe("CSV product import", () => {
  const head = "product_sku,name,category,description,moq,gst_rate,size,color,on_hand,tiers,status";
  const good = `${head}\nIMP-1,Import Shoe One,Casual Shoes,A good shoe,12,5,8,Black,20,12-49@350;50+@300,\nIMP-1,Import Shoe One,Casual Shoes,A good shoe,12,5,9,Black,15,,\nIMP-2,Import Shoe Two,casual shoes,Another shoe,6,12,7,Tan,0,,PUBLISHED`.replace(",,PUBLISHED", ",6-20@200,PUBLISHED");
  it("reports every problem with line numbers and creates nothing", async () => {
    const before = await db.product.count();
    const bad = `${head}\nIMP-3,Bad Cat,Nope Category,d desc,12,5,8,Black,1,,\nMCS-101,Exists,Casual Shoes,d desc,12,5,8,Black,1,,\nIMP-4,Pub No Tier,Casual Shoes,d desc,12,5,8,Black,1,,PUBLISHED\nIMP-5,Bad Tiers,Casual Shoes,d desc,12,5,8,Black,1,12-49@350;40-60@300,`;
    const e = await Imp.importProducts(adminId, bad, false).catch((x) => x); expect(e.code).toBe("IMPORT_ERRORS"); expect((e.details as { line: number }[]).map((d) => d.line)).toEqual([2, 3, 4, 5]); expect(e.message).toContain("Unknown category"); expect(e.message).toContain("already exists");
    expect(await db.product.count()).toBe(before);
  });
  it("does a dry run, then imports drafts and published products with variants and tiers", async () => {
    const dry = await Imp.importProducts(adminId, good, true); expect(dry).toMatchObject({ dryRun: true, wouldCreate: 2, variants: 3, created: 0 }); expect(await db.product.count({ where: { sku: { startsWith: "IMP-" } } })).toBe(0);
    const real = await Imp.importProducts(adminId, good, false); expect(real).toMatchObject({ created: 2, variants: 3 });
    const one = await db.product.findUniqueOrThrow({ where: { sku: "IMP-1" }, include: { variants: true, tiers: true } }); expect(one.status).toBe("DRAFT"); expect(one.variants.map((v) => v.onHand).sort()).toEqual([15, 20]); expect(one.tiers.map((t) => t.unitPrice.toString()).sort()).toEqual(["300", "350"]);
    expect((await db.product.findUniqueOrThrow({ where: { sku: "IMP-2" } })).status).toBe("PUBLISHED");
    expect(await code(Imp.importProducts(adminId, good, false))).toBe("IMPORT_ERRORS");
  });
});
