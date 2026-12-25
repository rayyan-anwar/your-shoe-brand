import Link from "next/link";
import type { Metadata } from "next";
import { stagger } from "@/components/motion/stagger";
import ProductPicture from "@/components/ProductPicture";
import Track from "@/components/Track";
import CatalogueCompare from "@/components/CatalogueCompare";
import { pageMeta } from "@/lib/seo";
import { categories, listQuery, publicProducts } from "@/lib/services/catalogue";
export const dynamic = "force-dynamic";
const filtered = (sp: Record<string, string>) => Object.keys(sp).some((k) => ["q", "size", "color", "inStock", "page", "sort", "category", "brand", "material", "productType"].includes(k) && sp[k]);
export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string>> }): Promise<Metadata> { return pageMeta({ title: "Wholesale Footwear Catalogue", description: "Browse wholesale footwear styles for retailers and distributors. Prices are shown to approved distributors after sign-in.", path: "/products", noindex: filtered(await searchParams) }); }
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams; const p = listQuery.safeParse(sp); const q = p.success ? p.data : listQuery.parse({}); const [r, cats] = await Promise.all([publicProducts(q), categories().catch(() => [])]);
  return (<main><h1 className="rise" style={{ fontSize: "clamp(2rem,4.5vw,3.2rem)", maxWidth: "none" }}>Footwear catalogue</h1><p className="lead">Wholesale prices are visible to approved distributors only.</p>
    <form method="get" className="inline" role="search"><div><label htmlFor="q">Search styles or SKU</label><input id="q" name="q" defaultValue={q.q ?? ""} /></div><div><label htmlFor="material">Material</label><input id="material" name="material" defaultValue={q.material ?? ""} /></div><div><label htmlFor="productType">Type</label><input id="productType" name="productType" defaultValue={q.productType ?? ""} /></div><div><label htmlFor="brand">Brand</label><input id="brand" name="brand" defaultValue={q.brand ?? ""} /></div><button type="submit">Filter</button></form>
    {cats.length > 0 && <div className="actions">{cats.map((c) => <Link key={c.id} className="btn btn-ghost btn-sm" href={`/categories/${c.slug}`}>{c.name}</Link>)}</div>}
    {r.items.length === 0 ? <p className="mute">No products found.</p> : <ul className="grid">{r.items.map((i, n) => (<li key={i.id} className="card lift" data-reveal="" style={stagger(n % 6)}>{i.image && <ProductPicture img={i.image} sizes="(min-width: 900px) 240px, 50vw" />}<p className="mute" style={{ margin: 0, fontSize: ".82rem" }}>{i.category.name}</p><h2 style={{ fontSize: "1.25rem", margin: ".35rem 0" }}><Link className="link-u" href={`/products/${i.slug}`}>{i.name}</Link></h2><p className="mute" style={{ margin: 0 }}>SKU {i.sku} · MOQ {i.moq} pairs</p><p style={{ margin: ".6rem 0 0" }}><span className="pill">{i.inStock ? "In stock" : "Out of stock"}</span></p></li>))}</ul>}
    <p className="mute">{r.total} product{r.total === 1 ? "" : "s"}</p>
    <CatalogueCompare products={r.items.map(({ id, slug, name, sku, brand, material, productType, moq, category, inStock }) => ({ id, slug, name, sku, brand, material, productType, moq, category, inStock }))} />
    {q.q ? <Track event="search" params={{ search_term: q.q }} /> : <Track event="view_item_list" params={{ item_list_id: "all", items: r.items.map((i) => ({ item_id: i.sku, item_name: i.name })) }} />}</main>);
}
