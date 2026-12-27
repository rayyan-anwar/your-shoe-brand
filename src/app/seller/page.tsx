import Link from "next/link";
import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import { inr, when } from "@/lib/format";
import JsonForm from "@/components/JsonForm";

export const dynamic = "force-dynamic";

export default async function SellerDashboard() {
  const user = await requireUser("/seller");
  const seller = await db.seller.findUnique({
    where: { ownerUserId: user.id },
    include: {
      _count: { select: { products: true, sellerOrders: true } },
      products: { where: { status: "PUBLISHED" }, select: { id: true, name: true, sku: true, variants: { select: { onHand: true, reserved: true } } }, orderBy: { updatedAt: "desc" }, take: 8 },
      sellerOrders: { orderBy: { createdAt: "desc" }, take: 10, include: { order: { select: { orderNumber: true, status: true, placedAt: true } } } },
      settlements: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!seller) return <main><h1>Seller workspace</h1><p>Your customer account is not linked to an approved VAYRO seller profile.</p><p>Contact VAYRO support to request seller onboarding and verification.</p><Link href="/contact?type=General+Business+Enquiry&subject=Seller+onboarding">Request seller onboarding</Link></main>;
  const lowStock = seller.products.filter((p) => p.variants.reduce((n, v) => n + Math.max(v.onHand - v.reserved, 0), 0) <= 3);
  return <main><header><p className="shop-kicker">VAYRO SELLER PORTAL</p><h1>{seller.displayName}</h1><p className="lead">Seller workspace · {seller.status.replaceAll("_", " ")}</p></header>
    <section className="grid" aria-label="Seller overview">
      <article className="card"><p className="mute">Published products</p><h2>{seller._count.products}</h2></article>
      <article className="card"><p className="mute">Seller orders</p><h2>{seller._count.sellerOrders}</h2></article>
      <article className="card"><p className="mute">Low stock in recent product list</p><h2>{lowStock.length}</h2></article>
      <article className="card"><p className="mute">Commission rate</p><h2>{(seller.commissionBps / 100).toFixed(2)}%</h2></article>
    </section>
    <section className="section"><h2>Product workspace</h2><p><Link className="btn" href="/seller/products">Manage products and submissions</Link></p></section>
    <section className="section"><h2>Recent seller orders</h2>{seller.sellerOrders.length ? <div className="table-wrap"><table><thead><tr><th>Order</th><th>Order status</th><th>Seller status</th><th>Seller payable</th><th>Created</th><th>Action</th></tr></thead><tbody>{seller.sellerOrders.map((o) => <tr key={o.id}><td>{o.order.orderNumber}</td><td>{o.order.status}</td><td>{o.status}</td><td>{inr(o.sellerPayable.toString())}</td><td>{when(o.createdAt)}</td><td>{seller.status === "APPROVED" && o.status === "PENDING" ? <JsonForm action={"/api/seller/orders/" + o.id + "/accept"} fields={[]} submit="Accept order" success="Seller order accepted." refresh compact/> : "—"}</td></tr>)}</tbody></table></div> : <p>No seller orders yet.</p>}</section>
    <section className="section"><h2>Settlement history</h2>{seller.settlements.length ? <div className="table-wrap"><table><thead><tr><th>Reference</th><th>Status</th><th>Gross</th><th>Commission</th><th>Refunds</th><th>Net amount</th></tr></thead><tbody>{seller.settlements.map((s) => <tr key={s.id}><td>{s.reference}</td><td>{s.status}</td><td>{inr(s.grossAmount.toString())}</td><td>{inr(s.commission.toString())}</td><td>{inr(s.refundAmount.toString())}</td><td>{inr(s.netAmount.toString())}</td></tr>)}</tbody></table></div> : <p>No settlement records yet. Payouts are not initiated from this read-only portal.</p>}</section>
    <section className="section"><h2>Low stock and product watch</h2>{seller.products.length ? <div className="table-wrap"><table><thead><tr><th>Product</th><th>SKU</th><th>Available pairs</th><th>Stock status</th></tr></thead><tbody>{seller.products.map((p) => { const available = p.variants.reduce((n, v) => n + Math.max(v.onHand - v.reserved, 0), 0); return <tr key={p.id}><td>{p.name}</td><td>{p.sku}</td><td>{available}</td><td>{available <= 3 ? "Low stock" : "Healthy"}</td></tr>; })}</tbody></table></div> : <p>No published products assigned to this seller yet.</p>}</section>
    <p className="mute">Payout initiation, product editing and order status changes remain restricted to verified seller operations and are not exposed in this read-only workspace.</p>
  </main>;
}
