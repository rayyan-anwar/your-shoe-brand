import Link from "next/link";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Guided Footwear Finder", description: "Find wholesale footwear by product type, material, brand and keywords.", path: "/finder" });
export default function Finder() {
  return <main>
    <p className="pill">SMART SHOE FINDER</p>
    <h1>Find the right pair for the way you move.</h1>
    <p className="lead">Choose an occasion, footwear type, budget and preferred details. VAYRO searches published listings only, so recommendations are based on actual catalogue data.</p>
    <form action="/products" method="get" className="card vayro-finder-form" style={{ marginTop: "2rem" }}>
      <label htmlFor="q">What do you need these shoes for?</label><select id="q" name="q" defaultValue=""><option value="">Any occasion</option><option value="daily wear">Everyday wear</option><option value="running sports">Running & training</option><option value="formal office">Office & formal</option><option value="school">School</option><option value="walking comfort">Walking & comfort</option><option value="outdoor hiking">Outdoor & trail</option></select>
      <div className="grid">
        <div><label htmlFor="productType">Footwear type</label><select id="productType" name="productType" defaultValue=""><option value="">Any type</option><option>Sneakers</option><option>Running shoes</option><option>Formal shoes</option><option>Casual shoes</option><option>Sandals</option><option>Slippers</option><option>Boots</option></select></div>
        <div><label htmlFor="material">Material</label><input id="material" name="material" maxLength={80} placeholder="Leather, canvas, mesh..." /></div>
        <div><label htmlFor="brand">Brand</label><input id="brand" name="brand" maxLength={80} placeholder="Any preferred brand" /></div>
        <div><label htmlFor="size">Your size</label><input id="size" name="size" maxLength={10} placeholder="e.g. 8 or 42" /></div>
        <div><label htmlFor="priceMin">Minimum budget (₹)</label><input id="priceMin" name="priceMin" type="number" min="0" placeholder="0"/></div>
        <div><label htmlFor="priceMax">Maximum budget (₹)</label><input id="priceMax" name="priceMax" type="number" min="0" placeholder="e.g. 3000"/></div>
      </div>
      <label className="check"><input type="checkbox" name="inStock" value="1"/> Show in-stock styles only</label>
      <button type="submit">Find matching styles</button>
    </form>
    <p className="mute">Only published catalogue data is searched. The finder does not invent products or guarantee fit. Use the size guide on each product page before ordering.</p>
    <div className="actions"><Link className="btn btn-ghost" href="/custom-orders">Request a custom shoe order</Link><Link className="btn btn-ghost" href="/products">Browse all products</Link></div>
  </main>;
}
