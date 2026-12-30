import Link from "next/link";
import { notFound } from "next/navigation";
import ProductPicture from "@/components/ProductPicture";
import ShoePlaceholder from "@/components/ShoePlaceholder";
import { db } from "@/lib/db";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  const seller = await db.seller.findFirst({ where: { code: (await params).code, status: "APPROVED" }, select: { displayName: true } });
  return pageMeta({ title: seller ? `${seller.displayName} Storefront` : "Seller storefront", description: "Published footwear listings from an approved VAYRO marketplace seller.", path: `/stores/${(await params).code}` });
}

export default async function StorefrontPage({ params }: { params: Promise<{ code: string }> }) {
  const seller = await db.seller.findFirst({
    where: { code: (await params).code, status: "APPROVED" },
    include: { products: { where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, include: { category: { select: { name: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1 } } } },
  });
  if (!seller) notFound();
  const products = seller.products;
  const money = (value: { toString(): string } | null) => value ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value.toString())) : null;
  return <main className="vayro-storefront-page">
    <p className="shop-kicker">APPROVED VAYRO SELLER</p><h1>{seller.displayName}</h1><p className="lead">Published marketplace collection · Seller code {seller.code}</p>
    <div className="vayro-storefront-meta"><span>Seller approval status: <strong>Approved</strong></span><span>{products.length} published product{products.length === 1 ? "" : "s"}</span></div>
    {products.length ? <ul className="catalogue-product-grid">{products.map((product) => <li key={product.id} className="catalogue-product-card">
      <Link href={`/products/${product.slug}`} className="catalogue-product-photo" aria-label={`View ${product.name}`}>{product.images[0] ? <ProductPicture img={product.images[0]} sizes="(min-width: 900px) 22vw, 50vw"/> : <ShoePlaceholder label={product.name + " product image unavailable"}/>}<small>APPROVED LISTING</small></Link>
      <div className="catalogue-product-meta"><span>{product.brand || "VAYRO MARKETPLACE"}</span><span>{product.category.name}</span></div><h2><Link href={`/products/${product.slug}`}>{product.name}</Link></h2><div className="catalogue-product-price">{money(product.srp) ?? <span>Price on request</span>}</div><p className="catalogue-product-foot">SKU {product.sku} · Minimum order {product.moq} pair{product.moq === 1 ? "" : "s"}</p>
    </li>)}</ul> : <div className="vayro-assist-card"><h2>No published products yet</h2><p>This seller's public collection is currently empty.</p></div>}
    <p className="mute">Seller approval confirms onboarding review. Review each listing's details and policies before purchase.</p><Link href="/stores">Back to seller directory</Link>
  </main>;
}
