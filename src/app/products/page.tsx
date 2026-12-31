import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { stagger } from "@/components/motion/stagger";
import ProductPicture from "@/components/ProductPicture";
import ShoePlaceholder from "@/components/ShoePlaceholder";
import Track from "@/components/Track";
import CatalogueCompare from "@/components/CatalogueCompare";
import DebouncedSearchInput from "@/components/DebouncedSearchInput";
import { pageMeta } from "@/lib/seo";
import { categories, listQuery, publicProducts } from "@/lib/services/catalogue";

export const dynamic = "force-dynamic";
const filtered = (sp: Record<string, string>) => Object.keys(sp).some((k) => ["q", "size", "color", "inStock", "page", "sort", "category", "brand", "material", "productType", "priceMin", "priceMax", "sellerId"].includes(k) && sp[k]);
const money = (value: string | null) => value ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value)) : null;

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string>> }): Promise<Metadata> {
  return pageMeta({ title: "Shop Footwear & Sneakers", description: "Browse footwear by brand, category, size, colour and price.", path: "/products", noindex: filtered(await searchParams) });
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const p = listQuery.safeParse(sp);
  const q = p.success ? p.data : listQuery.parse({});
  const [r, cats, brands, sizes, colors, materials, productTypes, sellers] = await Promise.all([
    publicProducts(q),
    categories().catch(() => []),
    db.product.findMany({ where: { status: "PUBLISHED", brand: { not: null } }, select: { brand: true }, distinct: ["brand"], orderBy: { brand: "asc" } }),
    db.size.findMany({ orderBy: { sortOrder: "asc" }, select: { label: true } }),
    db.color.findMany({ orderBy: { name: "asc" }, select: { name: true } }),
    db.product.findMany({ where: { status: "PUBLISHED", material: { not: null } }, select: { material: true }, distinct: ["material"], orderBy: { material: "asc" } }),
    db.product.findMany({ where: { status: "PUBLISHED", productType: { not: null } }, select: { productType: true }, distinct: ["productType"], orderBy: { productType: "asc" } }),
    db.seller.findMany({ where: { status: "APPROVED", products: { some: { status: "PUBLISHED" } } }, select: { id: true, displayName: true }, orderBy: { displayName: "asc" } }),
  ]);
  return (
    <main className="vayro-catalogue">
      <div className="catalogue-heading"><div><span className="shop-kicker">THE VAYRO STORE</span><h1>Find your next pair</h1><p className="lead">Shop footwear across brands, styles and everyday essentials.</p></div><span className="catalogue-count">{r.total} styles listed</span></div>
      <form method="get" className="catalogue-filter catalogue-search-shell" role="search">
        <div className="catalogue-search-row">
          <label className="sr-only" htmlFor="q">Search shoes, brands or SKU</label>
          <DebouncedSearchInput defaultValue={q.q ?? ""}/>
          <button className="catalogue-search-submit" type="submit" aria-label="Search products">Search</button>
          <details className="catalogue-filter-drawer" open={filtered(sp) && !q.q ? true : undefined}>
            <summary aria-label="Open product filters">Filters <span aria-hidden="true">⌄</span></summary>
            <div className="catalogue-filter-panel">
              <div><label htmlFor="brand">Brand</label><select id="brand" name="brand" defaultValue={q.brand ?? ""}><option value="">All brands</option>{brands.map((b) => b.brand && <option key={b.brand} value={b.brand}>{b.brand}</option>)}</select></div>
              <div><label htmlFor="sellerId">Seller</label><select id="sellerId" name="sellerId" defaultValue={q.sellerId ?? ""}><option value="">All sellers</option>{sellers.map((s) => <option key={s.id} value={s.id}>{s.displayName}</option>)}</select></div>
              <div><label htmlFor="category">Category</label><select id="category" name="category" defaultValue={q.category ?? ""}><option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select></div>
              <div><label htmlFor="size">Size</label><select id="size" name="size" defaultValue={q.size ?? ""}><option value="">Any size</option>{sizes.map((s) => <option key={s.label} value={s.label}>{s.label}</option>)}</select></div>
              <div><label htmlFor="color">Colour</label><select id="color" name="color" defaultValue={q.color ?? ""}><option value="">Any colour</option>{colors.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</select></div>
              <div><label htmlFor="material">Material</label><select id="material" name="material" defaultValue={q.material ?? ""}><option value="">Any material</option>{materials.map((m) => m.material && <option key={m.material} value={m.material}>{m.material}</option>)}</select></div>
              <div><label htmlFor="productType">Shoe type</label><select id="productType" name="productType" defaultValue={q.productType ?? ""}><option value="">All shoe types</option>{productTypes.map((t) => t.productType && <option key={t.productType} value={t.productType}>{t.productType}</option>)}</select></div>
              <div><label htmlFor="priceMin">Min price (₹)</label><input id="priceMin" name="priceMin" type="number" min="0" placeholder="0" defaultValue={q.priceMin ?? ""}/></div>
              <div><label htmlFor="priceMax">Max price (₹)</label><input id="priceMax" name="priceMax" type="number" min="0" placeholder="Any" defaultValue={q.priceMax ?? ""}/></div>
              <div><label htmlFor="sort">Sort by</label><select id="sort" name="sort" defaultValue={q.sort}><option value="newest">Newest first</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="name">Name</option></select></div>
              <label className="filter-stock"><input type="checkbox" name="inStock" value="1" defaultChecked={q.inStock === "1"}/> In stock only</label>
              <div className="filter-actions"><button type="submit">Apply filters</button><Link href="/products" className="btn btn-ghost">Clear all</Link></div>
            </div>
          </details>
        </div>
      </form>
      <div className="catalogue-results-bar"><span>{r.total} matching products</span><span>Prices shown where seller has provided an MRP.</span></div>
      {r.items.length === 0 ? <div className="shop-empty">
        <span>{r.total === 0 && !filtered(sp) ? "CATALOGUE COMING ONLINE" : "NO MATCHES FOUND"}</span>
        <p>{r.total === 0 && !filtered(sp)
          ? "There are no approved shoe listings yet. Brand discovery is available on the homepage; real products, prices, sizes and stock will appear after sellers submit listings and VAYRO approves them."
          : q.brand
            ? "No approved " + q.brand + " products match this search yet. Try another brand or browse all footwear."
            : "Try changing your seller, brand, size or price filters."}</p>
        <div className="actions">
          <Link href="/products">Browse all footwear ↗</Link>
          <Link href="/">Explore brands ↗</Link>
          <Link href="/become-a-distributor">List shoes on VAYRO ↗</Link>
        </div>
      </div> : <ul className="catalogue-product-grid">{r.items.map((i, n) => (<li key={i.id} className="catalogue-product-card" data-reveal="" style={stagger(n % 6)}>
        <Link href={`/products/${i.slug}`} className="catalogue-product-photo" aria-label={`View ${i.name}`}>{i.image ? <ProductPicture img={i.image} sizes="(min-width: 1100px) 22vw, (min-width: 650px) 33vw, 50vw"/> : <ShoePlaceholder label={i.name + " product image unavailable"}/>}<small>{i.inStock ? "IN STOCK" : "OUT OF STOCK"}</small></Link>
        <div className="catalogue-product-meta"><span>{i.brand || "VAYRO MARKETPLACE"}</span><span>{i.category.name}</span></div>
        <h2><Link href={`/products/${i.slug}`}>{i.name}</Link></h2>
        <div className="catalogue-product-price">{money(i.srp) ?? <span>Price on request</span>}</div>
        <p className="catalogue-product-foot">SKU {i.sku} · Minimum order {i.moq} pair{i.moq === 1 ? "" : "s"}</p>{i.seller && <Link className="catalogue-seller-link" href={`/stores/${encodeURIComponent(i.seller.code)}`}>Seller: {i.seller.displayName} ↗</Link>}
      </li>))}</ul>}
      {r.total > q.pageSize && <nav className="catalogue-pagination" aria-label="Catalogue pages">
        {q.page > 1 && <Link className="btn btn-ghost" href={(() => { const params = new URLSearchParams(sp); params.set("page", String(q.page - 1)); return `/products?${params.toString()}`; })()}>Previous</Link>}
        <span>Page {q.page} of {Math.ceil(r.total / q.pageSize)}</span>
        {q.page * q.pageSize < r.total && <Link className="btn" href={(() => { const params = new URLSearchParams(sp); params.set("page", String(q.page + 1)); return `/products?${params.toString()}`; })()}>Next</Link>}
      </nav>}
      <p className="mute">{r.total} product{r.total === 1 ? "" : "s"}</p>
      <CatalogueCompare products={r.items.map(({ id, slug, name, sku, brand, material, productType, moq, category, inStock }) => ({ id, slug, name, sku, brand, material, productType, moq, category, inStock }))}/>
      {q.q ? <Track event="search" params={{ search_term: q.q }}/> : <Track event="view_item_list" params={{ item_list_id: "all", items: r.items.map((i) => ({ item_id: i.sku, item_name: i.name })) }}/>}
    </main>
  );
}
