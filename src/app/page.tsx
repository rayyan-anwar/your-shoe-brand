import Link from "next/link";
import { db } from "@/lib/db";
import { organizationLd, pageMeta } from "@/lib/seo";
import { getSetting } from "@/lib/services/common";
import JsonLd from "@/components/JsonLd";
import { stagger } from "@/components/motion/stagger";
export const revalidate = 3600;
export const metadata = pageMeta({ title: "Wholesale Shoes in India | YOUR SHOE BRAND", absoluteTitle: true, description: "Footwear for retailers, wholesalers and distributors in India. Apply to become a distributor to see wholesale prices and order in bulk.", path: "/" });
const I = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", viewBox: "0 0 24 24", className: "icon", "aria-hidden": true } as const;
export default async function Home() {
  let cats: { slug: string; name: string }[] = [], biz = null as Awaited<ReturnType<typeof getSetting<"business">>> | null;
  try { [cats, biz] = await Promise.all([db.category.findMany({ select: { slug: true, name: true }, orderBy: { sortOrder: "asc" }, take: 12 }), getSetting(db, "business")]); } catch { /* the page still renders without database content */ }
  return (<main>
    <section className="hero" aria-labelledby="hero-h"><div className="hero-bg" aria-hidden="true" />
      <div><p className="pill rise" style={stagger(0)}>B2B footwear · India</p>
        <h1 id="hero-h" className="rise" style={stagger(1)}>Premium Footwear. Wholesale Prices. Built for Business.</h1>
        <p className="lead rise" style={stagger(2)}>Explore footwear collections for retailers, wholesalers, and distributors. Discover available styles, review wholesale ordering options, and request pricing for bulk purchases.</p>
        <div className="actions rise" style={stagger(3)}><Link className="btn" href="/products">Explore Wholesale Collection</Link><Link className="btn btn-ghost" href="/become-a-distributor">Become a Distributor</Link><Link className="btn btn-ghost" href="/finder">Find the right footwear</Link><Link className="btn btn-ghost" href="/custom-orders">Custom order request</Link></div></div>
      <aside className="glass rise" style={stagger(4)} aria-labelledby="how-h"><h2 id="how-h" style={{ fontSize: "1.4rem" }}>How access works</h2>
        <ol className="steps"><li><span><strong>Apply</strong><br /><span className="mute">Share your business details. Applying does not unlock prices.</span></span></li><li><span><strong>We review</strong><br /><span className="mute">Our team approves distributors and assigns a pricing group.</span></span></li><li><span><strong>Order</strong><br /><span className="mute">See your prices and order in bulk, by quick order or CSV.</span></span></li></ol></aside></section>
    <section className="section" aria-labelledby="why-h"><h2 id="why-h" data-reveal="">Built for wholesale buyers</h2>
      <div className="grid"><article className="card lift" data-reveal="" style={stagger(0)}><svg {...I}><path d="M12 3 3 8l9 5 9-5-9-5Z" /><path d="m3 13 9 5 9-5" /></svg><h3>Quantity-based pricing</h3><p className="mute">Price tiers per style, with separate terms for each distributor group.</p></article>
        <article className="card lift" data-reveal="" style={stagger(1)}><svg {...I}><path d="M12 3 4 6v6c0 4.5 3.4 7.8 8 9 4.6-1.2 8-4.5 8-9V6l-8-3Z" /><path d="m9 12 2 2 4-4" /></svg><h3>Approval-first access</h3><p className="mute">Wholesale prices are shown only to distributors our team has approved.</p></article>
        <article className="card lift" data-reveal="" style={stagger(2)}><svg {...I}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8 12h8M8 8h8M8 16h5" /></svg><h3>Checked on the server</h3><p className="mute">Prices, minimum quantities and stock are verified for every order.</p></article></div></section>
    {cats.length > 0 && <section className="section" aria-labelledby="cat-h"><h2 id="cat-h" data-reveal="">Shop by category</h2><div className="actions" data-reveal="">{cats.map((c) => <Link key={c.slug} className="btn btn-ghost btn-sm" href={`/categories/${c.slug}`}>{c.name}</Link>)}</div></section>}
    <section className="section band" data-reveal=""><h2>Ready to place a bulk order?</h2><p className="lead">Apply as a distributor, or browse the catalogue first.</p><div className="actions"><Link className="btn" href="/become-a-distributor">Become a Distributor</Link><Link className="btn btn-ghost" href="/products">Browse the catalogue</Link><Link className="btn btn-ghost" href="/contact">Contact sales</Link></div></section>
    {biz?.legalName && biz.address && <JsonLd data={organizationLd(biz)} />}
  </main>);
}
