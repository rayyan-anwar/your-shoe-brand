import Link from "next/link";
import { requirePerm } from "@/lib/auth/guard";
import { listSaved } from "@/lib/services/admin";
import SaveButton from "@/components/SaveButton";
import { DataTable } from "@/components/ui";
export default async function Page() {
  const u = await requirePerm("wholesale:view", "/dashboard/saved"); const rows = await listSaved(u.id);
  return (<><h1>Saved products</h1><DataTable caption="Products you saved" head={["Style", "SKU", ""]} rows={rows.map((s) => [<Link key="n" href={`/products/${s.product.slug}`}>{s.product.name}</Link>, s.product.sku, <SaveButton key="b" productId={s.product.id} initial />])} empty="Nothing saved. Use “Save for later” in the catalogue." /></>);
}
