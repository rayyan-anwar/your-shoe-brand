import { requireUser } from "@/lib/auth/guard";
import JsonForm from "@/components/JsonForm";
export default async function Page() {
  const u = await requireUser("/dashboard/account"); const d = u.distributor;
  return (<><h1>Account settings</h1><dl><dt>Name</dt><dd>{u.name}</dd><dt>Email</dt><dd>{u.email}</dd>{d && <><dt>Business</dt><dd>{d.businessName}</dd><dt>GSTIN</dt><dd>{d.gstin ?? "—"}</dd></>}</dl>
    <p className="mute">To change your business details, pricing group or credit terms, contact sales: these are controlled by our team.</p>
    <h2>Change password</h2><JsonForm action="/api/auth/change-password" submit="Change password" success="Password changed. Other devices were signed out." fields={[{ name: "current", label: "Current password", type: "password", required: true, autoComplete: "current-password" }, { name: "password", label: "New password", type: "password", required: true, autoComplete: "new-password", hint: "At least 10 characters" }]} /></>);
}
