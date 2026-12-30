import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Trust Centre", description: "How VAYRO handles seller approval, listing visibility, payments, delivery and customer support.", path: "/trust" });

const principles = [
  { title: "Seller approval", body: "Third-party sellers go through an approval process. Seller-owned listings are shown publicly only when the seller is approved and the product is published." },
  { title: "Clear product information", body: "Product pages display the details supplied for each listing, including available sizes, colours, materials and price where provided. Missing information is not invented." },
  { title: "Payment transparency", body: "Available payment methods are controlled by VAYRO's configured checkout settings. An order is not treated as paid until the payment record is confirmed." },
  { title: "Order visibility", body: "Signed-in customers can review order status, shipment details, tracking references and invoice availability from their account." },
  { title: "Returns and support", body: "Return eligibility and handling depend on the order, seller and published return policy. Customers can review eligible items and raise a return request from their account." },
];

export default function TrustCentre() {
  return <main className="vayro-trust-page">
    <p className="shop-kicker">VAYRO MARKETPLACE STANDARDS</p>
    <h1>Trust, clarity and accountability.</h1>
    <p className="lead">A practical guide to how marketplace listings, sellers, payments and orders are handled.</p>
    <div className="vayro-trust-grid">{principles.map((item, index) => <section className="vayro-trust-card" key={item.title}><span>0{index + 1}</span><h2>{item.title}</h2><p>{item.body}</p></section>)}</div>
    <section className="vayro-trust-caveat"><h2>What seller approval means</h2><p>Approval confirms that a seller has passed VAYRO's onboarding review. It is not, by itself, a blanket guarantee of authenticity, manufacturer warranty or product performance. Review the listing details and seller information before ordering.</p></section>
    <div className="actions"><Link className="btn" href="/stores">Explore approved sellers</Link><Link className="btn btn-ghost" href="/contact">Contact support</Link><Link className="btn btn-ghost" href="/dashboard/orders">View your orders</Link></div>
  </main>;
}
