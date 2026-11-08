import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { HttpError } from "@/lib/http";
import { pageMeta } from "@/lib/seo";
import { categoryPage } from "@/lib/services/catalogue";
import { stagger } from "@/components/motion/stagger";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductPicture from "@/components/ProductPicture";
import Track from "@/components/Track";
export const revalidate = 600;
async function load(slug: string, page = 1) { try { return await categoryPage(slug, page); } catch (e) { if (e instanceof HttpError && e.status === 404) notFound(); throw e; } }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const { slug } = await params; const r = await categoryPage(slug, 1).catch(() => null); if (!r) return { title: "Category not found", robots: { index: false } }; const c = r.category; return pageMeta({ title: c.seoTitle ?? `Wholesale ${c.name}`, description: c.seoDescription ?? c.description ?? `Browse wholesale ${c.name.toLowerCase()} for retailers and distributors.`, path: `/categories/${slug}` }); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const { category: c, products: r } = await load(slug);
  return (<main><Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Products", path: "/products" }, { name: c.name, path: `/categories/${slug}` }]} />
    <h1 className="rise" style={{ fontSize: "clamp(2rem,4.5vw,3.2rem)", maxWidth: "none" }}>Wholesale {c.name}</h1>{c.description && <p className="lead">{c.description}</p>}
    {r.items.length === 0 ? <p className="mute">No products in this category yet. <Link href="/products">See all products</Link>.</p> : <ul className="grid">{r.items.map((i, n) => <li key={i.id} className="card lift" data-reveal="" style={stagger(n % 6)}>{i.image && <ProductPicture img={i.image} sizes="(min-width: 900px) 240px, 50vw" />}<h2 style={{ fontSize: "1.25rem" }}><Link className="link-u" href={`/products/${i.slug}`}>{i.name}</Link></h2><p className="mute" style={{ margin: 0 }}>SKU {i.sku} · MOQ {i.moq} pairs</p><p style={{ margin: ".6rem 0 0" }}><span className="pill">{i.inStock ? "In stock" : "Out of stock"}</span></p></li>)}</ul>}
    <p className="mute">Prices are shown to approved distributors. <Link href="/become-a-distributor">Become a distributor</Link> or <Link href="/contact">request bulk pricing</Link>.</p>
    <Track event="view_item_list" params={{ item_list_id: slug, item_list_name: c.name, items: r.items.map((i) => ({ item_id: i.sku, item_name: i.name })) }} /></main>);
}
