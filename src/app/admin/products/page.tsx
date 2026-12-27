import Link from "next/link";
import { requirePerm } from "@/lib/auth/guard";
import { adminProducts } from "@/lib/services/catalogue";
import JsonForm from "@/components/JsonForm";
import { Badge, DataTable, Pager, pageNum } from "@/components/ui";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePerm("admin:catalogue", "/admin/products"); const sp = await searchParams, page = pageNum(sp.page); const rows = await adminProducts(sp.q, page);
  return (<><h1>Products</h1><p><Link className="btn" href="/admin/products/new">New product</Link> <a href="/api/admin/products/export">Export CSV</a> </p>
    <form method="get" className="inline"><div><label htmlFor="q">Search name or SKU</label><input id="q" name="q" defaultValue={sp.q ?? ""} /></div><button type="submit">Search</button></form>
    <DataTable caption="Products" head={["SKU", "Name", "Seller", "Category", "Status", "Variants", "Available pairs", "Default tiers", ""]} rows={rows.map((p) => [p.sku, p.name, p.seller ? `${p.seller.displayName} · ${p.seller.code}` : "VAYRO first-party", p.category.name, <Badge key="b">{p.status === "DRAFT" && p.seller ? "SELLER REVIEW" : p.status}</Badge>, p.variants.length, p.variants.reduce((n, v) => n + Math.max(v.onHand - v.reserved, 0), 0), p.tiers.filter((t) => !t.groupId).length, <Link key="l" href={`/admin/products/${p.id}`}>Edit</Link>])} empty="No products." /><Pager base="/admin/products" page={page} hasMore={rows.length === 25} />
    <h2>Import new products from CSV</h2><p className="mute">One row per size and colour. Required columns: <code>product_sku, name, category, description, moq, gst_rate, size, color</code>. Optional: <code>pack_qty, brand, material, sole_material, hsn_code, status, on_hand, tiers</code> (like <code>12-49@350;50-199@320;200+@290</code>). Categories must already exist. Existing SKUs are never overwritten. Imported products are drafts unless the row says PUBLISHED.</p>
    <JsonForm action="/api/admin/products/import" refresh keepForm submit="Check or import" success="{message}" fields={[{ name: "csv", label: "Paste CSV", type: "textarea", rows: 8, required: true }, { name: "dryRun", label: "Dry run: check only, create nothing", type: "checkbox" }]} defaults={{ dryRun: true }} /></>);
}
