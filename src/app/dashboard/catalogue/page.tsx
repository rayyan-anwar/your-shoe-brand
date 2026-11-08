import { requirePerm } from "@/lib/auth/guard";
import { listQuery, wholesaleProducts } from "@/lib/services/catalogue";
import { listSaved } from "@/lib/services/admin";
import SaveButton from "@/components/SaveButton";
import { DataTable, Pager } from "@/components/ui";
import { inr } from "@/lib/format";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await requirePerm("wholesale:view", "/dashboard/catalogue"); const sp = await searchParams; const q = listQuery.parse({ q: sp.q, page: sp.page });
  const [r, saved] = await Promise.all([wholesaleProducts(u, q), listSaved(u.id)]); const savedIds = new Set(saved.map((s) => s.productId));
  return (<><h1>Wholesale catalogue</h1><p className="mute">Prices are per pair, before GST and shipping, for your account. Tier prices apply to your total pairs of a style across all sizes and colours.</p>
    <form method="get" className="inline"><div><label htmlFor="q">Search</label><input id="q" name="q" defaultValue={q.q ?? ""} /></div><button type="submit">Search</button></form>
    <DataTable caption="Styles available to you" head={["Style", "MOQ", "Price tiers", "Available (pairs)", ""]} rows={r.items.map((p) => [`${p.name} (${p.sku})`, `${p.moq} pairs`, p.tiers.map((t) => `${t.minQty}${t.maxQty ? "–" + t.maxQty : "+"}: ${inr(t.unitPrice)}`).join(" · ") || "Not priced",
      <details key="v"><summary>{p.variants.reduce((n, v) => n + v.available, 0)} total</summary><ul>{p.variants.map((v) => <li key={v.id}>{v.sku}: {v.available}</li>)}</ul></details>, <SaveButton key="s" productId={p.id} initial={savedIds.has(p.id)} />])} empty="No products found." />
    <Pager base={`/dashboard/catalogue${q.q ? `?q=${encodeURIComponent(q.q)}` : ""}`} page={q.page} hasMore={q.page * q.pageSize < r.total} /></>);
}
