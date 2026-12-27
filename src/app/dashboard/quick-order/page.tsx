import { requirePerm } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import { cartView } from "@/lib/services/cart";
import QuickOrder from "@/components/QuickOrder";
export default async function Page() {
  const u = await requirePerm("order:place", "/dashboard/quick-order");
  const [cart, vs] = await Promise.all([cartView(u), db.productVariant.findMany({ where: { product: { status: "PUBLISHED" } }, orderBy: { sku: "asc" }, take: 1000, select: { sku: true, size: { select: { label: true } }, color: { select: { name: true } }, product: { select: { name: true } } } })]);
  return (<><h1>Quick order</h1><p className="mute">Enter a SKU and quantity, or upload a CSV. Prices, minimum quantities and stock are checked by the server.</p><QuickOrder initial={cart} skus={vs.map((v) => ({ sku: v.sku, label: `${v.product.name}, size ${v.size.label}, ${v.color.name}` }))} /></>);
}
