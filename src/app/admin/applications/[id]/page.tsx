import { can } from "@/lib/rbac";
import { or404, requirePerm } from "@/lib/auth/guard";
import { getApplication } from "@/lib/services/admin";
import { listPricingGroups } from "@/lib/services/applications";
import JsonForm from "@/components/JsonForm";
import { Badge } from "@/components/ui";
import { when } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const u = await requirePerm("admin:applications", `/admin/applications/${id}`);
  const [a, groups] = await Promise.all([or404(getApplication(id)), listPricingGroups()]); const final = a.status === "APPROVED" || a.status === "REJECTED";
  return (<><h1>Application {a.reference}</h1><p><Badge>{a.status}</Badge> submitted {when(a.createdAt)}</p>
    <dl><dt>Name</dt><dd>{a.fullName}</dd><dt>Business</dt><dd>{a.businessName} ({a.businessType})</dd><dt>Email</dt><dd>{a.email}</dd><dt>Mobile</dt><dd>{a.mobile}{a.whatsapp ? ` · WhatsApp ${a.whatsapp}` : ""}</dd><dt>Address</dt><dd>{a.address}, {a.city}, {a.state} {a.pin}</dd><dt>GSTIN</dt><dd>{a.gstin ?? "Not supplied (format-checked only; not verified with the GST portal)"}</dd><dt>Years in business</dt><dd>{a.yearsInBusiness ?? "—"}</dd><dt>Monthly volume</dt><dd>{a.monthlyVolume ?? "—"}</dd><dt>Categories</dt><dd>{a.categories.join(", ") || "—"}</dd><dt>Notes</dt><dd>{a.notes ?? "—"}</dd></dl>
    <h2>Documents</h2>{a.documents.length === 0 ? <p className="mute">None uploaded.</p> : <ul>{a.documents.map((d) => <li key={d.id}><a href={`/api/admin/applications/${a.id}/documents/${d.id}`}>{d.filename}</a> <span className="mute">({Math.round(d.sizeBytes / 1024)} KB, {d.mime})</span></li>)}</ul>}
    {a.publicMessage && <p>Last message to applicant: {a.publicMessage}</p>}
    {final ? <p className="mute">This application is final.</p> : <><h2>Decision</h2><p className="mute">Approving creates the distributor account and shows a one-time password-setup link. Copy it and send it to the applicant securely: email delivery is not built yet.</p>
      <JsonForm action={`/api/admin/applications/${id}`} method="PATCH" refresh submit="Save decision" success="Saved. {setupLink}" fields={[
        { name: "action", label: "Action", type: "select", required: true, options: [{ value: "under_review", label: "Mark under review" }, { value: "request_info", label: "Request more information (message required)" }, { value: "reject", label: "Reject" }, ...(can(u.role, "admin:approve") ? [{ value: "approve", label: "Approve" }] : [])] },
        { name: "pricingGroupId", label: "Pricing group (when approving)", type: "select", empty: "omit", options: [{ value: "", label: "Default wholesale prices" }, ...groups.map((g) => ({ value: g.id, label: g.name }))] },
        { name: "message", label: "Message to applicant", type: "textarea", empty: "omit" }]} /></>}</>);
}
