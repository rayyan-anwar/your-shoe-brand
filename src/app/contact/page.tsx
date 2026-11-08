import Link from "next/link";
import JsonForm from "@/components/JsonForm";
import { pageMeta } from "@/lib/seo";
import { ENQUIRY_TYPES } from "@/lib/validation";
export const metadata = pageMeta({ title: "Contact Sales", description: "Contact our wholesale team about distributor registration, bulk pricing, orders and product availability.", path: "/contact" });
export default async function Page({ searchParams }: { searchParams: Promise<{ type?: string; subject?: string }> }) {
  const sp = await searchParams; const type = ENQUIRY_TYPES.find((t) => t === sp.type) ?? "Wholesale Pricing"; const subject = (sp.subject ?? "").slice(0, 160);
  return (<main style={{ maxWidth: 800 }}><h1 style={{ fontSize: "clamp(2rem,4.5vw,3.2rem)", maxWidth: "none" }}>Contact our wholesale team</h1><p className="lead">Tell us what you need and we will reply by email or phone. Looking for prices? <Link href="/become-a-distributor">Apply as a distributor</Link>.</p>
    <JsonForm action="/api/contact" columns={2} track="generate_lead" submit="Send enquiry" success="Thank you. Your enquiry reference is {reference}. Our team will get back to you."
      defaults={{ type, subject }} fields={[{ name: "fullName", label: "Full name", required: true, autoComplete: "name" }, { name: "businessName", label: "Business name", autoComplete: "organization" }, { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" }, { name: "phone", label: "Phone", type: "tel", required: true, autoComplete: "tel" }, { name: "state", label: "State" }, { name: "city", label: "City" },
        { name: "type", label: "Enquiry type", type: "select", options: [...ENQUIRY_TYPES], required: true }, { name: "estQuantity", label: "Estimated order quantity (pairs)", type: "int" }, { name: "subject", label: "Subject", required: true, wide: true }, { name: "message", label: "Message", type: "textarea", required: true, rows: 6, wide: true },
        { name: "website", label: "Leave this field empty", type: "honeypot" }]} />
    <p className="mute" style={{ marginTop: "1rem" }}>We use these details only to answer your enquiry. See our <Link href="/privacy-policy">privacy policy</Link>.</p></main>);
}
