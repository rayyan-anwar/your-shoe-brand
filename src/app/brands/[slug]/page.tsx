import Link from "next/link";
import { notFound } from "next/navigation";
import ProductPicture from "@/components/ProductPicture";
import BrandProductImage from "@/components/BrandProductImage";
import ShoePlaceholder from "@/components/ShoePlaceholder";
import { db } from "@/lib/db";
import { officialBrandSlides, brandSlug } from "@/lib/brand-slides";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };
const money = (value: { toString(): string } | null) => value
  ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value.toString()))
  : "Price on request";

export async function generateMetadata({ params }: Props) {
  const slug = (await params).slug;
  const brand = officialBrandSlides.find((item) => brandSlug(item.brand) === slug);
  return pageMeta({
    title: brand ? brand.brand + " footwear" : "Brand collection",
    description: brand ? "Explore " + brand.brand + " footwear and approved seller listings on VAYRO." : "Explore footwear brands on VAYRO.",
    path: "/brands/" + slug,
  });
}

export default async function BrandPage({ params }: Props) {
  const slug = (await params).slug;
  const brand = officialBrandSlides.find((item) => brandSlug(item.brand) === slug);
  if (!brand) notFound();

  const products = await db.product.findMany({
    where: { status: "PUBLISHED", brand: { equals: brand.brand, mode: "insensitive" } },
    orderBy: { publishedAt: "desc" },
    include: {
      category: { select: { name: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      seller: { select: { displayName: true, code: true } },
    },
  });

  return (
    <main className="vayro-brand-page">
      <nav className="vayro-brand-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span>/</span><Link href="/products">Footwear</Link><span>/</span><span>{brand.brand}</span>
      </nav>
      <section className="vayro-brand-hero">
        <div className="vayro-brand-hero-copy">
          <span className="shop-kicker">BRAND COLLECTION · VAYRO</span>
          <p className="vayro-brand-edition">THE FOOTWEAR DIRECTORY</p>
          <h1>{brand.brand}</h1>
          <p className="lead">Explore the {brand.brand} collection on VAYRO. Product prices, sizes, availability and checkout are shown on approved seller listings.</p>
          <div className="vayro-brand-hero-meta"><span>{products.length} approved listing{products.length === 1 ? "" : "s"}</span><span>Secure VAYRO checkout on listed products</span></div>
        </div>
        <div className="vayro-brand-hero-image">
          <BrandProductImage src={brand.image} alt={brand.brand + " " + brand.title + " footwear featured on VAYRO"} />
          <span>{brand.title}</span>
        </div>
      </section>

      <section className="vayro-brand-listings" aria-labelledby="brand-listings-title">
        <div className="vayro-brand-listings-heading">
          <div><span className="shop-kicker">SHOP THE COLLECTION</span><h2 id="brand-listings-title">Available on VAYRO</h2></div>
          <span>{products.length} products</span>
        </div>
        {products.length ? (
          <ul className="catalogue-product-grid">
            {products.map((product) => (
              <li key={product.id} className="catalogue-product-card">
                <Link href={"/products/" + product.slug} className="catalogue-product-photo" aria-label={"View " + product.name}>
                  {product.images[0] ? <ProductPicture img={product.images[0]} sizes="(min-width: 1100px) 22vw, (min-width: 650px) 33vw, 50vw" /> : <ShoePlaceholder label={product.name + " product image unavailable"} />}
                  <small>APPROVED LISTING</small>
                </Link>
                <div className="catalogue-product-meta"><span>{product.brand || brand.brand}</span><span>{product.category.name}</span></div>
                <h2><Link href={"/products/" + product.slug}>{product.name}</Link></h2>
                <div className="catalogue-product-price">{money(product.srp)}</div>
                <p className="catalogue-product-foot">Sold by {product.seller?.displayName || "Approved VAYRO seller"}</p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="vayro-brand-empty">
            <span className="vayro-brand-empty-mark">{brand.brand.slice(0, 2).toUpperCase()}</span>
            <div><h3>No approved {brand.brand} listings yet</h3><p>We are not showing outside prices or pretending that stock is available. When an authorised or approved seller lists this brand on VAYRO, its products, sizes, live price and VAYRO checkout will appear here.</p>
              <div className="actions"><Link className="btn" href="/products">Browse available footwear</Link><Link className="btn btn-ghost" href="/brand-partnerships">Brand partnership enquiry</Link></div>
            </div>
          </div>
        )}
      </section>
      <p className="vayro-brand-footnote">Brand names are used to identify the collection. VAYRO product listings are sold by the approved sellers shown on each product page.</p>
    </main>
  );
}
