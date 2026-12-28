import Link from "next/link";
import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import ImageUploader from "@/components/ImageUploader";
import { when } from "@/lib/format";
import { storageAvailable } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function SellerProductsPage() {
  const user = await requireUser("/seller/products");
  const seller = await db.seller.findUnique({ where: { ownerUserId: user.id }, select: { id: true, status: true, displayName: true } });
  if (!seller || seller.status !== "APPROVED") return <main><h1>Seller products</h1><p>Product submission is available after VAYRO approves your seller application.</p><Link href="/seller">Back to seller portal</Link></main>;
  const canUploadPhotos = storageAvailable();
  const products = await db.product.findMany({ where: { sellerId: seller.id }, orderBy: { updatedAt: "desc" }, include: { category: { select: { name: true } }, images: { orderBy: { sortOrder: "asc" }, select: { id: true, url: true, alt: true } }, variants: { select: { onHand: true, reserved: true } } } });
  return <main>
    <p className="shop-kicker">VAYRO SELLER WORKSPACE</p><h1>{seller.displayName}: products</h1>
    <p className="lead">New products stay private as drafts until R-Alpha reviews and publishes them. Only published products from approved sellers appear in the public catalogue.</p>
    <p><Link className="btn" href="/seller/products/new">Submit a product</Link> <Link href="/seller">Seller dashboard</Link></p>
    {products.length ? <div className="grid">{products.map((p) => <article className="card" key={p.id}>
      <p className="shop-kicker">{p.sku} · {p.status.replaceAll("_", " ")}</p><h2>{p.name}</h2><p>{p.category.name} · {p.brand ?? "Brand not set"}</p>
      <p className="mute">Updated {when(p.updatedAt)} · Photos {p.images.length} · Variants {p.variants.length} · Available pairs {p.variants.reduce((n,v)=>n+Math.max(v.onHand-v.reserved,0),0)}</p>
      {p.images.map((im) => <figure key={im.id}><img src={im.url} alt={im.alt} loading="lazy" style={{maxWidth:"180px",height:"auto"}} /><figcaption>{im.alt}</figcaption></figure>)}
      {p.status === "DRAFT" ? (canUploadPhotos ? <ImageUploader productId={p.id} uploadEndpoint={`/api/seller/products/${p.id}/images`} /> : <p className="err" role="status">Product photo uploads are temporarily unavailable. VAYRO storage must be configured before images can be uploaded.</p>) : <p className="mute">Published product changes require R-Alpha review. Contact seller support for an edit request.</p>}
    </article>)}</div> : <p>You have not submitted any products yet.</p>}
  </main>;
}
