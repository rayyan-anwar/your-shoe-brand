import Link from "next/link";
import JsonForm from "@/components/JsonForm";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Custom Footwear Orders", description: "Request custom footwear materials, colours, branding, packaging and wholesale quantities.", path: "/custom-orders" });
export default function CustomOrders() {
  return <main style={{ maxWidth: 850 }}>
    <h1>Custom footwear orders</h1>
    <p className="lead">Share your requirements for materials, colours, branding, packaging and target quantities. This is a request for review, not an automatic production commitment or price quote.</p>
    <JsonForm action="/api/contact" columns={2} track="generate_lead" submit="Submit custom order request" success="Your request has been received. Reference: {reference}. Our team will review the specifications and contact you.">
      fields={[
        { name: "fullName", label: "Full name", required: true, autoComplete: "name" },
        { name: "businessName", label: "Business name", required: true, autoComplete: "organization" },
        { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
        { name: "phone", label: "Phone", type: "tel", required: true, autoComplete: "tel" },
        { name: "state", label: "State" }, { name: "city", label: "City" },
        { name: "type", label: "Enquiry type", type: "hidden", value: "Custom Shoe Order" },
        { name: "estQuantity", label: "Estimated quantity (pairs)", type: "int", required: true },
        { name: "subject", label: "Project / style name", required: true, wide: true },
        { name: "message", label: "Specifications: type, sizes, materials, colours, branding and packaging", type: "textarea", required: true, rows: 7, wide: true },
        { name: "website", label: "Leave this field empty", type: "honeypot" }
      ]} />
    <p className="mute">For standard catalogue products, use the <Link href="/products">wholesale catalogue</Link>.</p>
  </main>;
}
