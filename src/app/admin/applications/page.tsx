import Link from "next/link";
import { requirePerm } from "@/lib/auth/guard";
import { listApplications } from "@/lib/services/applications";
import { Badge, DataTable, Pager, pageNum } from "@/components/ui";
import { when } from "@/lib/format";
const ST = ["PENDING", "UNDER_REVIEW", "INFO_REQUIRED", "APPROVED", "REJECTED"];
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePerm("admin:applications", "/admin/applications");
  const sp = await searchParams, status = ST.includes(sp.status ?? "") ? sp.status! : null, page = pageNum(sp.page);
  const rows = await listApplications(status, page);
  return (<><h1>Distributor applications</h1><nav aria-label="Filter by status"><Link href="/admin/applications">All</Link> {ST.map((s) => <Link key={s} href={`/admin/applications?status=${s}`} style={{ marginLeft: 12 }}>{s.replace("_", " ").toLowerCase()}</Link>)}</nav>
    <DataTable caption="Applications, newest first" head={["Reference", "Applicant", "Location", "Status", "Submitted", ""]} rows={rows.map((a) => [a.reference, `${a.fullName} · ${a.businessName}`, `${a.city}, ${a.state}`, <Badge key="b">{a.status}</Badge>, when(a.createdAt), <Link key="l" href={`/admin/applications/${a.id}`}>Review</Link>])} empty="No applications match." />
    <Pager base={`/admin/applications${status ? `?status=${status}` : ""}`} page={page} hasMore={rows.length === 25} /></>);
}
