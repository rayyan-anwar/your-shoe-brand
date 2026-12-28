// SYNTHETIC SAMPLE DATA ONLY (flagged isSample). Replace with real products before launch. Creates no users or credentials.
import sharp from "sharp";
import { db } from "../src/lib/db";
import { processProductImage } from "../src/lib/images";
import { storage } from "../src/lib/storage";
const cats = ["Men", "Women", "Men's Shoes", "Women's Shoes", "Sports Shoes", "Sneakers", "Casual Shoes", "Formal Shoes", "Sandals", "Slippers", "School Shoes"];
async function main() {
  const slug = (s: string) => s.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  for (const [i, name] of cats.entries()) await db.category.upsert({ where: { slug: slug(name) }, create: { name, slug: slug(name), sortOrder: i }, update: {} });
  await db.pricingGroup.upsert({ where: { name: "Standard Distributor" }, create: { name: "Standard Distributor", description: "Sample group" }, update: {} });
  await db.brandSource.upsert({ where: { sourceType_baseUrl: { sourceType: "WIKIDATA", baseUrl: "https://query-next.wikidata.org/sparql" } }, create: { name: "Wikidata footwear manufacturer index", sourceType: "WIKIDATA", baseUrl: "https://query-next.wikidata.org/sparql", enabled: true, trustLevel: "VERIFIED", permittedUse: "METADATA_ONLY", termsUrl: "https://www.wikidata.org/wiki/Wikidata:Reuse" }, update: {} });
  if (await db.product.findUnique({ where: { sku: "MCS-101" } })) return console.log("Sample product already present.");
  const category = await db.category.findUniqueOrThrow({ where: { slug: "casual-shoes" } });
  const p = await db.product.create({ data: { sku: "MCS-101", slug: "mens-casual-shoe-mcs-101", name: "Men's Casual Shoe", description: "[SAMPLE] Casual lace-up shoe. Replace this sample product with real catalogue data.", categoryId: category.id, moq: 12, gstRate: "5", status: "PUBLISHED", isSample: true, publishedAt: new Date() } });
  for (const s of ["7", "8", "9", "10"]) for (const c of ["Black", "Brown"]) {
    const size = await db.size.upsert({ where: { label: s }, create: { label: s, sortOrder: Number(s) }, update: {} });
    const color = await db.color.upsert({ where: { name: c }, create: { name: c }, update: {} });
    await db.productVariant.create({ data: { productId: p.id, sizeId: size.id, colorId: color.id, sku: `MCS-101-${s}-${c.slice(0, 3).toUpperCase()}`, onHand: 100 } });
  }
  await db.priceTier.createMany({ data: [{ productId: p.id, minQty: 12, maxQty: 49, unitPrice: "350.00" }, { productId: p.id, minQty: 50, maxQty: 199, unitPrice: "320.00" }, { productId: p.id, minQty: 200, maxQty: null, unitPrice: "290.00" }] });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9d6cf"/><stop offset="1" stop-color="#bfb8aa"/></linearGradient></defs><rect width="1200" height="900" fill="url(#g)"/><text x="600" y="450" font-family="sans-serif" font-size="64" text-anchor="middle" fill="#3a3a3a">SAMPLE IMAGE</text><text x="600" y="520" font-family="sans-serif" font-size="32" text-anchor="middle" fill="#3a3a3a">not a real product photo</text></svg>`;
  const img = await processProductImage(await sharp(Buffer.from(svg)).png().toBuffer()); const baseKey = `products/${p.id}/${img.hash}`;
  await Promise.all(img.files.map((f) => storage.put(`${baseKey}-${f.name}`, f.data)));
  await db.productImage.create({ data: { productId: p.id, url: `/media/${baseKey}-fb.jpg`, baseKey, widths: img.widths, width: img.width, height: img.height, alt: "Sample placeholder image for the Men's Casual Shoe (not a real product photo)", sortOrder: 0 } });
  console.log("Seeded sample categories and product MCS-101 (illustrative prices and stock).");
}
main().finally(() => db.$disconnect());
