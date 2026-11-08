import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { buildSitemap } from "@/lib/seo";
import { baseUrl } from "@/lib/site";
export const dynamic = "force-dynamic"; // always reflects the current catalogue; crawlers fetch it rarely
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let categories: { slug: string }[] = [], products: { slug: string; updatedAt: Date }[] = [];
  try { [categories, products] = await Promise.all([db.category.findMany({ select: { slug: true } }), db.product.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, take: 5000 })]); } catch { /* static pages are still listed if the database is unreachable */ }
  return buildSitemap(baseUrl(), categories, products);
}
