import Link from "next/link";
import { requirePerm } from "@/lib/auth/guard";
import { listContent } from "@/lib/services/content";
import { DataTable } from "@/components/ui";
import { when } from "@/lib/format";
export default async function Page() {
  await requirePerm("admin:settings", "/admin/content"); const rows = await listContent();
  return (<><h1>Pages and policies</h1><p className="mute">Public pages start with built-in draft text. Edit them to match your real business, then untick “still a draft” once they have been reviewed.</p>
    <DataTable caption="Editable pages" head={["Page", "Source", "Status", "Updated", ""]} rows={rows.map((r) => [r.title, r.custom ? "Your text" : "Built-in draft", r.custom ? (r.custom.isDraft ? "Draft notice shown" : "Published") : "Draft notice shown", r.custom ? when(r.custom.updatedAt) : "—", <Link key="l" href={`/admin/content/${r.slug}`}>Edit</Link>])} /></>);
}
