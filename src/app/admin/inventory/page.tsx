import { requirePerm } from "@/lib/auth/guard";
import { inventoryList } from "@/lib/services/admin";
import JsonForm from "@/components/JsonForm";
import { DataTable, Pager, pageNum } from "@/components/ui";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePerm("admin:stock", "/admin/inventory"); const page = pageNum((await searchParams).page); const rows = await inventoryList(page);
  return (<><h1>Inventory</h1><p className="mute">Lowest available stock first. Stock cannot be reduced below the quantity reserved for open orders. Every change is logged.</p>
    <DataTable caption="Variants by availability" head={["SKU", "Product", "Size / colour", "On hand", "Reserved", "Available", "Adjust"]} rows={rows.map((v) => [v.sku, v.name, `${v.size} / ${v.color}`, v.onHand, v.reserved, v.onHand - v.reserved,
      <JsonForm key="f" compact refresh submit="Apply" action={`/api/admin/variants/${v.id}/stock`} fields={[{ name: "delta", label: "Change (+/−)", type: "int", required: true }, { name: "reason", label: "Reason", type: "select", options: ["RECEIPT", "ADJUSTMENT", "RETURN"] }, { name: "note", label: "Note" }]} />])} empty="No variants." />
    <Pager base="/admin/inventory" page={page} hasMore={rows.length === 50} /></>);
}
