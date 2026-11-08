import Link from "next/link";
import { requirePerm } from "@/lib/auth/guard";
import { listDistributors } from "@/lib/services/admin";
import { Badge, DataTable, Pager, pageNum } from "@/components/ui";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePerm("admin:distributors", "/admin/distributors"); const page = pageNum((await searchParams).page); const rows = await listDistributors(page);
  return (<><h1>Distributors</h1><DataTable caption="Approved distributors" head={["Business", "Contact", "Pricing group", "Discount", "Credit", "Status", ""]} rows={rows.map((d) => [d.businessName, `${d.user.name} · ${d.user.email}`, d.pricingGroup?.name ?? "Default", d.discountPct ? `${d.discountPct}%` : "—", d.creditEnabled ? `Up to ${d.creditLimit}` : "Off", <Badge key="s">{d.user.status}</Badge>, <Link key="l" href={`/admin/distributors/${d.userId}`}>Manage</Link>])} empty="No approved distributors yet." /><Pager base="/admin/distributors" page={page} hasMore={rows.length === 25} /></>);
}
