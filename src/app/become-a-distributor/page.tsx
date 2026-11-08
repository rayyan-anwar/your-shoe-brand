import ApplicationForm from "@/components/ApplicationForm";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Become a Shoe Distributor", description: "Apply to become a footwear distributor. Applications are reviewed by our team before wholesale prices are enabled.", path: "/become-a-distributor" });
export default function Page() {
  return (<main style={{ maxWidth: 800 }}><h1 style={{ fontSize: "clamp(2rem,4.5vw,3.2rem)", maxWidth: "none" }}>Become a shoe distributor</h1><p className="lead">Submitting this form does not give wholesale access. Our team reviews every application first.</p>
    <ApplicationForm fields={[{ name: "fullName", label: "Full name", required: true, autoComplete: "name" }, { name: "businessName", label: "Business name", required: true }, { name: "email", label: "Email address", type: "email", required: true, autoComplete: "email" }, { name: "mobile", label: "Mobile number", type: "tel", required: true, autoComplete: "tel" }, { name: "whatsapp", label: "WhatsApp number", type: "tel" },
        { name: "state", label: "State", required: true }, { name: "city", label: "City", required: true }, { name: "pin", label: "PIN code", required: true }, { name: "address", label: "Business address", type: "textarea", required: true, wide: true },
        { name: "businessType", label: "Business type", type: "select", options: ["Distributor", "Wholesaler", "Retailer", "Shop owner", "Other"], required: true }, { name: "gstin", label: "GSTIN", hint: "15 characters, if GST registered" }, { name: "yearsInBusiness", label: "Years in business", type: "number" }, { name: "monthlyVolume", label: "Expected monthly purchase volume (pairs)" },
        { name: "categories", label: "Interested categories", type: "csv", hint: "Separate with commas", wide: true }, { name: "notes", label: "Anything else we should know", type: "textarea", wide: true }]} /></main>);
}
