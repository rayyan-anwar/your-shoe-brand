import Link from "next/link";
import { db } from "@/lib/db";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMeta({ title: "Approved Seller Directory", description: "Discover approved VAYRO marketplace sellers and their published footwear collections.", path: "/stores" });

export default async function StoresPage() {
  const sellers = await db.seller.findMany({
    where: { status: "APPROVED", products: { some: { status: "PUBLISHED" } } },
    orderBy: { displayName: "asc" },
    select: { code: true, displayName: true, type: true, products: { where: { status: "PUBLISHED" }, select: { id: true } } },
  });
  return <main className="vayro-stores-page">
    <p className="shop-kicker">THE VAYRO SELLER NETWORK</p><h1>Meet the marketplace sellers.</h1>
    <p className="lead">Browse approved seller profiles and the products they have published on VAYRO.</p>
    {sellers.length ? <div className="vayro-store-grid">{sellers.map((seller) => <article className="vayro-store-card" key={seller.code}><span className="vayro-assist-eyebrow">APPROVED SELLER</span><h2>{seller.displayName}</h2><p>{seller.products.length} published product{seller.products.length === 1 ? "" : "s"}</p><Link href={`/stores/${encodeURIComponent(seller.code)}`}>View storefront <span aria-hidden="true">↗</span></Link></article>)}</div> : <div className="vayro-assist-card"><h2>Seller storefronts are coming online.</h2><p>No approved seller currently has a published product to display. Browse the public catalogue or enquire about becoming a seller.</p><div className="actions"><Link className="btn" href="/products">Browse footwear</Link><Link className="btn btn-ghost" href="/seller/apply">Apply to sell</Link></div></div>}
  </main>;
}
