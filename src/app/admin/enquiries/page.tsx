import { requirePerm } from "@/lib/auth/guard";
import { listEnquiries } from "@/lib/services/enquiries";
import JsonForm from "@/components/JsonForm";
import { Badge, DataTable, Pager, pageNum } from "@/components/ui";
import { when } from "@/lib/format";
const ST = ["NEW", "IN_PROGRESS", "RESOLVED", "SPAM"];
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePerm("admin:enquiries", "/admin/enquiries"); const sp = await searchParams, page = pageNum(sp.page), status = ST.includes(sp.status ?? "") ? sp.status! : null; const rows = await listEnquiries(status, page);
  return (<><h1>Enquiries</h1><p className="mute">Every enquiry is saved before anything else happens. “Email” shows whether the team notification was accepted by the mail server; use Resend if it failed.</p>
    <DataTable caption="Contact enquiries, newest first" head={["Reference", "From", "Enquiry", "Status", "Email", "Actions"]} rows={rows.map((e) => [e.reference, <span key="f">{e.fullName}<br /><span className="mute">{e.email} · {e.phone}</span></span>,
      <details key="m"><summary>{e.type}: {e.subject}</summary><p>{e.message}</p><p className="mute">{e.businessName ?? ""} {e.city ?? ""} {e.state ?? ""} {e.estQuantity ? `· ~${e.estQuantity} pairs` : ""} · {when(e.createdAt)}</p></details>,
      <Badge key="s">{e.status}</Badge>, e.emailStatus === "SENT" ? "Sent" : e.emailStatus === "FAILED" ? "FAILED" : "Not sent",
      <div key="a"><JsonForm compact refresh action={`/api/admin/enquiries/${e.id}`} method="PATCH" submit="Set" fields={[{ name: "status", label: "Status", type: "select", options: ST }]} defaults={{ status: e.status }} />{e.emailStatus !== "SENT" && <JsonForm compact refresh action={`/api/admin/enquiries/${e.id}/notify`} submit="Resend email" success="Result: {emailStatus}" fields={[]} />}</div>])} empty="No enquiries yet." />
    <Pager base={`/admin/enquiries${status ? `?status=${status}` : ""}`} page={page} hasMore={rows.length === 25} /></>);
}
