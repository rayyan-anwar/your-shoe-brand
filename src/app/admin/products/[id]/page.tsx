import { notFound } from "next/navigation";
import { requirePerm } from "@/lib/auth/guard";
import { getAdminProduct } from "@/lib/services/admin";
import { listPricingGroups } from "@/lib/services/applications";
import ImageUploader from "@/components/ImageUploader";
import JsonForm from "@/components/JsonForm";
import { Badge, DataTable } from "@/components/ui";
import { storageAvailable } from "@/lib/storage";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; await requirePerm("admin:catalogue", `/admin/products/${id}`);
  const [p, groups] = await Promise.all([getAdminProduct(id), listPricingGroups()]); if (!p) notFound();
  const canUploadPhotos = storageAvailable();
  return (<><h1>{p.name}</h1><p>SKU {p.sku} · {p.category.name} · <Badge>{p.status}</Badge> · /products/{p.slug}</p>
    <h2>Details</h2><JsonForm action={`/api/admin/products/${id}`} method="PATCH" refresh keepForm submit="Save details" fields={[
      { name: "name", label: "Name", required: true }, { name: "description", label: "Description", type: "textarea", required: true }, { name: "moq", label: "Minimum order quantity", type: "int" }, { name: "packQty", label: "Pack quantity", type: "int" }, { name: "gstRate", label: "GST rate %" },
      { name: "status", label: "Status (publishing needs a default price tier)", type: "select", options: ["DRAFT", "PUBLISHED", "ARCHIVED"] }, { name: "seoTitle", label: "SEO title" }, { name: "seoDescription", label: "SEO description", type: "textarea", rows: 2 }]}
      defaults={{ name: p.name, description: p.description, moq: String(p.moq), packQty: String(p.packQty), gstRate: p.gstRate.toString(), status: p.status, seoTitle: p.seoTitle ?? "", seoDescription: p.seoDescription ?? "" }} />
    <h2>Price tiers</h2><DataTable caption="Current tiers" head={["Applies to", "From", "To", "Unit price"]} rows={p.tiers.map((t) => [t.group?.name ?? "Default (all approved buyers)", t.minQty, t.maxQty ?? "and above", `₹${t.unitPrice.toString()}`])} empty="No tiers yet: this product cannot be priced or published." />
    <h3>Replace the tiers for one group</h3><JsonForm action={`/api/admin/products/${id}/tiers`} method="PUT" refresh keepForm submit="Save tiers" transform="tiers" fields={[
      { name: "groupId", label: "Group", type: "select", empty: "null", options: [{ value: "", label: "Default (all approved buyers)" }, ...groups.map((g) => ({ value: g.id, label: g.name }))] },
      { name: "tiers", label: "One tier per line as min,max,price", type: "textarea", required: true, rows: 4, hint: "A group's own tiers replace the default tiers for that group" }]} />
    <h2>Photos</h2><p className="mute">Uploads are converted to AVIF and WebP in several sizes with a JPEG fallback; location data is stripped and the original is kept privately. The first photo is the main one. Alt text is read aloud by screen readers and used by search engines: describe only what is visible.</p>
    {p.images.length === 0 ? <p className="mute">No photos yet.</p> : <div className="grid">{p.images.map((im) => (<div key={im.id} className="card">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/media/${im.baseKey}-${im.widths[0]}.webp`} alt={im.alt} width={im.widths[0]} style={{ maxWidth: "100%", height: "auto", borderRadius: "var(--r-sm)" }} />
      <JsonForm compact refresh action={`/api/admin/images/${im.id}`} method="PATCH" submit="Save alt text" fields={[{ name: "alt", label: "Alt text", required: true }]} defaults={{ alt: im.alt }} /><JsonForm compact refresh action={`/api/admin/images/${im.id}`} method="DELETE" submit="Remove photo" fields={[]} success="Removed." /></div>))}</div>}
    {canUploadPhotos ? <ImageUploader productId={id} /> : <p className="err" role="status">Photo uploads are unavailable until Cloudflare R2 storage is configured in Vercel.</p>}
    <h2>Variants</h2><DataTable caption="Stock is adjusted on the Inventory page" head={["SKU", "Size", "Colour", "On hand", "Reserved"]} rows={p.variants.map((v) => [v.sku, v.size.label, v.color.name, v.onHand, v.reserved])} /></>);
}
