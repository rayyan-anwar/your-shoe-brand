import Link from "next/link";
import { requireUser } from "@/lib/auth/guard";
import { listSaved } from "@/lib/services/admin";
import SaveButton from "@/components/SaveButton";
import { DataTable } from "@/components/ui";
export default async function Page() {
  const u = await requireUser("/dashboard/saved"); const rows = await listSaved(u.id);
  return (<><h1>Saved products</h1>{rows.length ? <DataTable caption="Products you saved" head={["Style", "SKU", ""]} rows={rows.map((s) => [<Link key="n" href={`/products/${s.product.slug}`}>{s.product.name}</Link>, s.product.sku, <SaveButton key="b" productId={s.product.id} initial />])} empty="Nothing saved. Use “Save for later” in the catalogue." /> : <section className="card shop-empty-state"><span className="shop-empty-mark" aria-hidden="true">♡</span><h2>No saved footwear yet</h2><p className="mute">Save styles while browsing and they will be collected here for later.</p><Link className="btn" href="/products">Explore the catalogue</Link></section>}</>);
}
