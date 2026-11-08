import { requirePerm } from "@/lib/auth/guard";
import { auditList } from "@/lib/services/admin";
import { DataTable, Pager, pageNum } from "@/components/ui";
import { when } from "@/lib/format";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePerm("admin:settings", "/admin/audit"); const page = pageNum((await searchParams).page); const rows = await auditList(page);
  return (<><h1>Audit log</h1><DataTable caption="Sensitive actions, newest first" head={["When", "Who", "Action", "Entity", "ID"]} rows={rows.map((r) => [when(r.createdAt), r.actor?.email ?? "system", r.action, r.entityType, r.entityId ?? ""])} empty="Nothing logged yet." /><Pager base="/admin/audit" page={page} hasMore={rows.length === 50} /></>);
}
