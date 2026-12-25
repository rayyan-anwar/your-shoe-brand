import Link from "next/link";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Guided Footwear Finder", description: "Find wholesale footwear by product type, material, brand and keywords.", path: "/finder" });
export default function Finder() {
  return <main>
    <p className="pill">Wholesale buying assistant</p>
    <h1>Find the right footwear for your market.</h1>
    <p className="lead">Narrow the catalogue by style, material and brand. Results use the published product specifications, not generated or unverified recommendations.</p>
    <form action="/products" method="get" className="card" style={{ marginTop: "2rem" }}>
      <label htmlFor="q">Keywords or use case</label><input id="q" name="q" maxLength={80} placeholder="e.g. school, daily wear, formal" />
      <div className="grid">
        <div><label htmlFor="productType">Footwear type</label><input id="productType" name="productType" maxLength={80} placeholder="Sneakers, sandals, formal..." /></div>
        <div><label htmlFor="material">Material</label><input id="material" name="material" maxLength={80} placeholder="Leather, canvas, mesh..." /></div>
        <div><label htmlFor="brand">Brand</label><input id="brand" name="brand" maxLength={80} placeholder="Brand name" /></div>
      </div>
      <button type="submit">Find matching styles</button>
    </form>
    <p className="mute">Only published catalogue data is searched. Contact the sales team if you need a custom specification or a style that is not listed.</p>
    <div className="actions"><Link className="btn btn-ghost" href="/custom-orders">Request a custom shoe order</Link><Link className="btn btn-ghost" href="/products">Browse all products</Link></div>
  </main>;
}
