import Link from "next/link";
import { db } from "@/lib/db";
import { organizationLd, pageMeta } from "@/lib/seo";
import { getSetting } from "@/lib/services/common";
import { listQuery, publicProducts } from "@/lib/services/catalogue";
import ProductPicture from "@/components/ProductPicture";
import ShoePlaceholder from "@/components/ShoePlaceholder";
import JsonLd from "@/components/JsonLd";

export const revalidate = 900;
export const metadata = pageMeta({ title: "VAYRO | Shop Footwear", absoluteTitle: true, description: "Shop footwear from VAYRO and approved brands. Discover everyday shoes, sneakers, formal footwear and wholesale collections.", path: "/" });

const brandShowcase = [
  { name: "Nike", slug: "nike", region: "International" },
  { name: "Jordan", slug: "jordan", region: "International" },
  { name: "adidas", slug: "adidas", region: "International" },
  { name: "PUMA", slug: "puma", region: "International" },
  { name: "New Balance", slug: "newbalance", region: "International" },
  { name: "Reebok", slug: "reebok", region: "International" },
  { name: "ASICS", slug: "asics", region: "International" },
  { name: "Skechers", slug: "skechers", region: "International" },
  { name: "Converse", slug: "converse", region: "International" },
  { name: "Vans", slug: "vans", region: "International" },
  { name: "Under Armour", slug: "underarmour", region: "International" },
  { name: "Fila", slug: "fila", region: "International" },
  { name: "Crocs", slug: "crocs", region: "International" },
  { name: "Clarks", slug: "clarks", region: "International" },
  { name: "Timberland", slug: "timberland", region: "International" },
  { name: "Dr. Martens", slug: "drmartens", region: "International" },
  { name: "HOKA", slug: "hoka", region: "International" },
  { name: "Salomon", slug: "salomon", region: "International" },
  { name: "Mizuno", slug: "mizuno", region: "International" },
  { name: "Birkenstock", slug: "birkenstock", region: "International" },
  { name: "Campus", slug: "campus", region: "India" },
  { name: "Relaxo", slug: "relaxo", region: "India" },
  { name: "Sparx", slug: "sparx", region: "India" },
  { name: "Flite", slug: "flite", region: "India" },
  { name: "Liberty", slug: "liberty", region: "India" },
  { name: "Red Tape", slug: "redtape", region: "India" },
  { name: "Woodland", slug: "woodland", region: "India" },
  { name: "Action", slug: "action", region: "India" },
  { name: "Paragon", slug: "paragon", region: "India" },
  { name: "VKC", slug: "vkc", region: "India" },
  { name: "Khadim's", slug: "khadims", region: "India" },
  { name: "Lakhani", slug: "lakhani", region: "India" },
  { name: "Aqualite", slug: "aqualite", region: "India" },
  { name: "Walkaroo", slug: "walkaroo", region: "India" },
  { name: "Metro", slug: "metro", region: "India" },
  { name: "Mochi", slug: "mochi", region: "India" },
  { name: "Neeman's", slug: "neemans", region: "India" },
  { name: "Comet", slug: "comet", region: "India" },
  { name: "Yoho", slug: "yoho", region: "India" },
  { name: "Plaeto", slug: "plaeto", region: "India" },
  { name: "Solethreads", slug: "solethreads", region: "India" },
  { name: "Bacca Bucci", slug: "baccabucci", region: "India" },
];

const money = (value: string | null) => value ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value)) : null;

const quickLinks = [
  ["All footwear", "/products"], ["Men", "/categories/men"], ["Women", "/categories/women"],
  ["Sneakers", "/categories/sneakers"], ["Sports", "/categories/sports"], ["Formal", "/categories/formal"],
  ["Casual", "/categories/casual"], ["Wholesale", "/become-a-distributor"],
];

export default async function Home() {
  let cats: { slug: string; name: string }[] = [];
  let products: Awaited<ReturnType<typeof publicProducts>>["items"] = [];
  let brandProducts: { brand: string | null; image: { url: string; alt: string; width: number; height: number; baseKey: string; widths: number[] } | null }[] = [];
  let categoryProducts: { categorySlug: string; image: { url: string; alt: string; width: number; height: number; baseKey: string; widths: number[] } | null }[] = [];
  let biz = null as Awaited<ReturnType<typeof getSetting<"business">>> | null;
  try {
    [cats, biz] = await Promise.all([
      db.category.findMany({ select: { slug: true, name: true }, orderBy: { sortOrder: "asc" }, take: 8 }),
      getSetting(db, "business"),
    ]);
    [products, brandProducts, categoryProducts] = await Promise.all([
      publicProducts(listQuery.parse({ pageSize: 8, sort: "newest" })).then((r) => r.items),
      db.product.findMany({ where: { status: "PUBLISHED", brand: { in: brandShowcase.map((b) => b.name) } }, select: { brand: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true, width: true, height: true, baseKey: true, widths: true } } }, orderBy: { createdAt: "desc" }, take: 100 }).then((rows) => rows.map((r) => ({ brand: r.brand, image: r.images[0] ?? null }))),
      db.product.findMany({ where: { status: "PUBLISHED", category: { slug: { in: ["sneakers", "casual", "formal", "sports"] } } }, select: { category: { select: { slug: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true, width: true, height: true, baseKey: true, widths: true } } }, orderBy: { createdAt: "desc" }, take: 100 }).then((rows) => rows.map((r) => ({ categorySlug: r.category.slug, image: r.images[0] ?? null }))),
    ]);
  } catch { /* Keep shopping discovery usable when catalogue services are unavailable. */ }

  const categoryNames = cats.length ? cats : [
    { slug: "sneakers", name: "Sneakers" }, { slug: "sports", name: "Sports shoes" },
    { slug: "formal", name: "Formal" }, { slug: "casual", name: "Casual" },
  ];

  return (
    <main className="vayro-shop">
      <div className="shop-promo"><span>THE VAYRO MARKETPLACE</span><span>Discover footwear. Shop trusted sellers.</span><Link href="/become-a-distributor">Sell with VAYRO ↗</Link></div>
      <nav className="shop-categories" aria-label="Shop categories">
        {quickLinks.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
      </nav>

      <section className="shop-hero" aria-labelledby="shop-title">
        <div className="shop-hero-copy">
          <span className="shop-kicker">YOUR NEXT PAIR STARTS HERE</span>
          <h1 id="shop-title">Every step.<br/><em>More choice.</em></h1>
          <p>Explore everyday essentials, standout sneakers and footwear from brands and sellers in one marketplace.</p>
          <div className="shop-hero-actions"><Link className="shop-primary" href="/products">Shop all footwear <span>→</span></Link><Link className="shop-secondary" href="/finder">Find your perfect pair</Link></div>
          <div className="shop-trust"><span>Curated footwear</span><i/> <span>Retail & wholesale</span><i/> <span>Approved sellers</span></div>
        </div>
        <div className="shop-hero-visual" aria-label="Footwear collection">
          <div className="shop-visual-label"><b>VAYRO</b><span>THE FOOTWEAR EDIT</span></div>
          <div className="shop-visual-disc disc-a"/><div className="shop-visual-disc disc-b"/>
          {products[0]?.image ? <ProductPicture img={products[0].image} sizes="(min-width: 900px) 48vw, 90vw" priority/> : <ShoePlaceholder className="shop-visual-shoe" label="VAYRO footwear collection"/>}
          <span className="shop-visual-caption">FIND YOUR EVERYDAY ICON</span>
        </div>
      </section>

      <section className="shop-brand-section" aria-label="International and Indian footwear brands"><div className="shop-brand-heading"><span className="shop-kicker">EXPLORE THE LABELS</span><h2>Discover footwear <em>brands</em></h2><p>Visual brand shelves, with product photography shown only when a matching published catalogue item exists.</p></div>{(["International", "India"] as const).map((region) => <div className="shop-brand-group" key={region}><div className="shop-brand-group-heading"><h3>{region === "India" ? "Indian footwear labels" : "International footwear labels"}</h3><span>{brandShowcase.filter((brand) => brand.region === region).length} brands</span></div><div className="shop-brand-grid">{brandShowcase.filter((brand) => brand.region === region).map((brand) => { const match = brandProducts.find((item) => item.brand?.toLowerCase() === brand.name.toLowerCase()); return <Link key={brand.slug} href={"/products?brand=" + encodeURIComponent(brand.name)} className="shop-brand-tile" aria-label={"Explore " + brand.name + " shoes"}><div className="shop-brand-photo">{match?.image ? <ProductPicture img={match.image} sizes="(min-width: 1000px) 18vw, (min-width: 600px) 30vw, 45vw"/> : <ShoePlaceholder label={brand.name + " shoe photo not yet available"}/>}<span className="shop-brand-photo-count">{match ? "VIEW COLLECTION" : "PHOTOS AWAITING LISTINGS"}</span></div><div className="shop-brand-meta"><span className="shop-brand-logo" aria-hidden="true">{brand.name.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase()}</span><span className="shop-brand-name">{brand.name}</span><span className="shop-brand-arrow" aria-hidden="true">↗</span></div></Link>; })}</div></div>)}</section>

      <section className="shop-benefits" aria-label="Marketplace benefits">
        <div><b>01</b><span><strong>More to discover</strong><small>Styles across categories</small></span></div>
        <div><b>02</b><span><strong>Trusted marketplace</strong><small>Seller approval by R-Alpha</small></span></div>
        <div><b>03</b><span><strong>Retail & wholesale</strong><small>Shop single pairs or source in bulk</small></span></div>
        <div><b>04</b><span><strong>Seller support</strong><small>One place to grow your business</small></span></div>
      </section>

      <section className="shop-section">
        <div className="shop-section-heading"><div><span className="shop-kicker">BROWSE THE EDIT</span><h2>Shop by <em>category</em></h2></div><Link href="/products">Browse all footwear ↗</Link></div>
        <div className="shop-category-grid">
          {categoryNames.slice(0, 8).map((cat, i) => { const categoryImage = categoryProducts.find((item) => item.categorySlug === cat.slug)?.image; return <Link href={"/categories/" + cat.slug} className={"shop-category-tile tile-" + (i % 4)} key={cat.slug}><span className="tile-number">0{i + 1}</span><div className="shop-category-image">{categoryImage ? <ProductPicture img={categoryImage} sizes="(min-width: 900px) 22vw, (min-width: 600px) 40vw, 80vw"/> : <ShoePlaceholder label={cat.name + " footwear illustration"}/>}</div><strong>{cat.name}</strong><span className="tile-arrow">↗</span></Link>; })}
        </div>
      </section>

      <section className="shop-section shop-products">
        <div className="shop-section-heading"><div><span className="shop-kicker">FRESH FROM THE MARKETPLACE</span><h2>New arrivals <em>& finds</em></h2><p>Recently published footwear from the VAYRO catalogue.</p></div><Link href="/products">View all products ↗</Link></div>
        {products.length ? <div className="shop-product-grid">{products.map((item) => <article className="shop-product-card" key={item.id}>
          <Link href={"/products/" + item.slug} className="shop-product-photo" aria-label={"View " + item.name}>
            {item.image ? <ProductPicture img={item.image} sizes="(min-width: 1000px) 22vw, (min-width: 600px) 40vw, 80vw"/> : <ShoePlaceholder label={item.name + " product image unavailable"}/>}
            <span className="shop-product-tag">{item.inStock ? "IN STOCK" : "ENQUIRE"}</span><span className="shop-product-open">↗</span>
          </Link>
          <div className="shop-product-info"><span>{item.brand || "VAYRO MARKETPLACE"}</span><span>{item.category.name}</span></div>
          <h3><Link href={"/products/" + item.slug}>{item.name}</Link></h3>
          <div className="shop-product-price">{money(item.srp) ?? <span>Price on request</span>}</div><div className="shop-product-bottom"><span>Minimum order: {item.moq} pairs</span><Link href={"/products/" + item.slug}>View details</Link></div>
        </article>)}</div> : <div className="shop-empty"><span>THE COLLECTION IS TAKING SHAPE</span><p>Browse the marketplace to discover available footwear.</p><Link href="/products">Explore products ↗</Link></div>}
      </section>

      <section className="shop-wholesale">
        <div><span className="shop-kicker">FOR RETAILERS & BUSINESSES</span><h2>Buying for your<br/><em>business?</em></h2><p>Discover wholesale footwear, connect with the marketplace and apply to sell your own brand on VAYRO.</p><Link className="shop-primary" href="/become-a-distributor">Explore wholesale & selling <span>→</span></Link></div>
        <div className="wholesale-stamp"><span>V</span><small>VAYRO BUSINESS</small></div>
      </section>

      <section className="shop-bottom-links"><div><span className="shop-kicker">YOUR VAYRO ACCOUNT</span><h2>Shopping, made <em>simple.</em></h2></div><Link href="/login">Sign in / Create account ↗</Link><Link href="/contact">Help & customer support ↗</Link><Link href="/finder">Shoe finder ↗</Link></section>
      {biz?.legalName && biz.address && <JsonLd data={organizationLd(biz)} />}
    </main>
  );
}