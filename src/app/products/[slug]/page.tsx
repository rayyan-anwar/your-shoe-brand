import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { HttpError } from "@/lib/http";
import { pageMeta, productLd } from "@/lib/seo";
import { publicProduct, relatedProducts } from "@/lib/services/catalogue";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import ProductLivePreview from "@/components/ProductLivePreview";
import ProductPicture from "@/components/ProductPicture";
import Track from "@/components/Track";
import SaveButton from "@/components/SaveButton";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import RecentlyViewed from "@/components/RecentlyViewed";
import StickyProductBar from "@/components/StickyProductBar";
import AddToCart from "@/components/AddToCart";
import SizeFitAssistant from "@/components/SizeFitAssistant";
import PriceWatch from "@/components/PriceWatch";
export const revalidate = 300;
const money = (value: string | null) => value ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value)) : null;
async function load(slug: string) { try { return await publicProduct(slug); } catch (e) { if (e instanceof HttpError && e.status === 404) notFound(); throw e; } }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const p = await publicProduct((await params).slug).catch(() => null); if (!p) return { title: "Product not found", robots: { index: false } }; return pageMeta({ title: p.seoTitle ?? `${p.name} Wholesale`, description: p.seoDescription ?? p.description.slice(0, 160), path: `/products/${p.slug}` }); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const p = await load((await params).slug); const [related, user, variants] = await Promise.all([relatedProducts(p.category.slug, p.slug).catch(() => []), getCurrentUser(), db.productVariant.findMany({ where: { productId: p.id }, orderBy: [{ size: { sortOrder: "asc" } }, { color: { name: "asc" } }], select: { id: true, sku: true, onHand: true, reserved: true, size: { select: { label: true } }, color: { select: { name: true } } } })]); const saved = user ? !!(await db.savedProduct.findUnique({ where: { userId_productId: { userId: user.id, productId: p.id } }, select: { productId: true } })) : false;
  return (<main><Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Products", path: "/products" }, { name: p.category.name, path: `/categories/${p.category.slug}` }, { name: p.name, path: `/products/${p.slug}` }]} />
    <h1 style={{ fontSize: "clamp(2rem,4.5vw,3.2rem)", maxWidth: "none", marginTop: "1rem" }}>{p.name}</h1><p className="mute">SKU {p.sku} · <Link href={`/categories/${p.category.slug}`}>{p.category.name}</Link></p>{p.seller && <div className="vayro-product-seller">Sold by <Link href={`/stores/${encodeURIComponent(p.seller.code)}`}>{p.seller.displayName}</Link> · Approved VAYRO seller</div>}
    <div className="product-retail-price"><span>Retail MRP</span><strong>{money(p.srp) ?? "Price on request"}</strong></div><div className="actions">{user ? <SaveButton productId={p.id} initial={saved} /> : <Link className="btn btn-ghost" href="/login">Sign in to save this style</Link>}</div><AddToCart productName={p.name} variants={variants.map((v) => ({ id: v.id, sku: v.sku, size: v.size.label, color: v.color.name, available: v.onHand - v.reserved }))} />\n    <p>{p.description}</p>
    <dl><dt>Minimum order</dt><dd>{p.moq} pairs</dd><dt>Sizes</dt><dd>{p.sizes.join(", ")}</dd><dt>Colours</dt><dd>{p.colors.join(", ")}</dd>{p.material && <><dt>Material</dt><dd>{p.material}</dd></>}{p.soleMaterial && <><dt>Sole</dt><dd>{p.soleMaterial}</dd></>}{p.dispatchDays != null && <><dt>Dispatch</dt><dd>About {p.dispatchDays} days</dd></>}</dl>
    <SizeFitAssistant sizes={p.sizes} />
    <PriceWatch slug={p.slug} currentPrice={p.srp === null ? null : Number(p.srp)} />
    <ProductLivePreview images={p.images} name={p.name} />
    <div className="card" style={{ marginTop: "1.5rem" }}><h2 style={{ fontSize: "1.3rem" }}>Wholesale pricing</h2><p className="mute">Shown to approved distributors after sign-in.</p><div className="actions"><Link className="btn" href="/login">Sign in</Link><Link className="btn btn-ghost" href="/become-a-distributor">Become a Distributor</Link><Link className="btn btn-ghost" href={`/contact?type=Wholesale+Pricing&subject=${encodeURIComponent(p.sku)}`}>Request Bulk Pricing</Link></div></div>
    {related.length > 0 && <section className="section"><h2 style={{ fontSize: "1.5rem" }}>Related products</h2><ul className="grid">{related.map((r) => <li key={r.id} className="card lift">{r.image && <ProductPicture img={r.image} sizes="(min-width: 900px) 240px, 50vw" />}<h3><Link className="link-u" href={`/products/${r.slug}`}>{r.name}</Link></h3><p className="mute" style={{ margin: 0 }}>SKU {r.sku}</p></li>)}</ul></section>}
    <StickyProductBar name={p.name} sku={p.sku} price={money(p.srp)} contactHref={`/contact?type=Wholesale+Pricing&subject=${encodeURIComponent(p.sku)}`} />
    <RecentlyViewed current={{ slug: p.slug, name: p.name, brand: p.brand }} />
    <JsonLd data={productLd({ name: p.name, description: p.description, sku: p.sku, slug: p.slug, brand: p.brand, category: p.category.name, images: p.images.map((i) => i.url) })} />
    <Track event="view_item" params={{ items: [{ item_id: p.sku, item_name: p.name, item_category: p.category.name }] }} /></main>);
}
