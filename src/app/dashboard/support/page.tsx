import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import JsonForm from "@/components/JsonForm";
import { when } from "@/lib/format";
import { Badge, DataTable } from "@/components/ui";
import Link from "next/link";
export const dynamic = "force-dynamic";
export const metadata = { title: "Support centre", robots: { index: false, follow: false } };
export default async function SupportPage() {
  const user = await requireUser("/dashboard/support");
  const tickets = await db.contactEnquiry.findMany({ where: { email: user.email }, orderBy: { createdAt: "desc" }, take: 50, select: { reference: true, subject: true, status: true, createdAt: true, type: true } });
  return <>
    <h1>Support centre</h1>
    <p className="mute">Raise a request and follow its status. Your account only displays enquiries submitted using {user.email}.</p>
    <section className="card" style={{ margin: "1.5rem 0" }}>
      <h2 style={{ fontSize: "1.35rem" }}>Create a support request</h2>
      <JsonForm action="/api/contact" hidden={{ type: "Customer Support" }} columns={2} submit="Send support request" success="Request received. Reference: {reference}. Our team will review it.">
        fields={[
          { name: "fullName", label: "Your name", required: true, autoComplete: "name" },
          { name: "businessName", label: "Business name", autoComplete: "organization" },
          { name: "email", label: "Account email", type: "email", required: true, autoComplete: "email" },
          { name: "phone", label: "Phone", type: "tel", required: true, autoComplete: "tel" },
          { name: "subject", label: "Subject", required: true, wide: true },
          { name: "message", label: "How can we help?", type: "textarea", required: true, rows: 5, wide: true },
          { name: "website", label: "Leave this field empty", type: "honeypot" }
        ]} />
    </section>
    <h2>Your recent requests</h2>
    <DataTable caption="Support requests submitted with your account email" head={["Reference", "Subject", "Type", "Submitted", "Status"]} rows={tickets.map((t) => [t.reference, t.subject, t.type, when(t.createdAt), <Badge key={t.reference}>{t.status.replaceAll("_", " ")}</Badge>])} empty="No support requests found for this email." />
    <p className="mute">Need wholesale products? <Link href="/products">Browse the catalogue</Link>.</p>
  </>;
}
