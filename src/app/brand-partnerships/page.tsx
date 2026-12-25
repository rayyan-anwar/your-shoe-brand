import Link from "next/link";
import JsonForm from "@/components/JsonForm";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Brand Partnerships",
  description: "Partner with VAYRO on footwear campaigns, brand storefronts, co-branded advertising and online sales.",
  path: "/brand-partnerships",
});

const models = [
  { number: "01", title: "Co-branded campaigns", text: "Feature approved “Shop at VAYRO” or “Available on VAYRO” messaging in selected digital campaigns." },
  { number: "02", title: "Official retail partnerships", text: "Explore authorised product listings, dedicated brand storefronts and coordinated collection launches." },
  { number: "03", title: "Affiliate and referral", text: "Discuss trackable campaign links, referral attribution and mutually agreed commercial terms." },
  { number: "04", title: "Campaign insights", text: "Review campaign reach, clicks and attributed orders through agreed reporting." },
];

export default function Page() {
  return (
    <main style={{ maxWidth: 1120 }}>
      <section style={{ padding: "clamp(2.5rem,7vw,5.5rem) 0 2.5rem", borderBottom: "1px solid var(--line, #30323a)" }}>
        <p className="eyebrow">VAYRO × BRAND PARTNERS</p>
        <h1 style={{ maxWidth: 850, fontSize: "clamp(2.4rem,6vw,4.8rem)", lineHeight: 1.04 }}>Make every campaign a path to the right pair.</h1>
        <p className="lead" style={{ maxWidth: 720 }}>Bring your footwear collections closer to customers through approved co-branded advertising, brand storefronts and online sales partnerships.</p>
        <p className="mute">VAYRO is a footwear marketplace by R-Alpha. All brand names, logos, campaign references and retail claims are used only with the relevant brand’s permission and written approval.</p>
      </section>

      <section style={{ padding: "2.5rem 0" }}>
        <h2>Ways to work together</h2>
        <div className="grid">
          {models.map((model) => (
            <article key={model.number} className="panel" style={{ padding: "1.35rem", minHeight: 170 }}>
              <span className="mute">{model.number}</span>
              <h3>{model.title}</h3>
              <p>{model.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section style={{ padding: "2.5rem 0", borderTop: "1px solid var(--line, #30323a)" }}>
        <h2>Start a brand partnership conversation</h2>
        <p className="lead" style={{ maxWidth: 760 }}>Share your company details and the kind of collaboration you want to explore. Our team will review the enquiry and contact you. Submitting this form does not make VAYRO an authorised seller or advertising partner; those rights require a separate written agreement.</p>
        <JsonForm
          action="/api/contact"
          columns={2}
          track="generate_lead"
          submit="Send partnership enquiry"
          success="Thank you. Your partnership enquiry reference is {reference}. Our team will review it and get back to you."
          hidden={{ type: "Brand Partnership" }}
          fields={[
            { name: "fullName", label: "Your full name", required: true, autoComplete: "name" },
            { name: "businessName", label: "Brand / company name", required: true, autoComplete: "organization" },
            { name: "email", label: "Business email", type: "email", required: true, autoComplete: "email" },
            { name: "phone", label: "Contact phone", type: "tel", required: true, autoComplete: "tel" },
            { name: "state", label: "State / region" },
            { name: "city", label: "City" },
            { name: "subject", label: "Enquiry subject", required: true, wide: true, hint: "Example: Co-branded campaign and official online retail partnership" },
            { name: "message", label: "Partnership details", type: "textarea", rows: 7, required: true, wide: true, hint: "Include your official website, role, footwear categories, preferred model (co-branded ads, retail, affiliate or other), channels, target market, proposed timeline and any relevant campaign requirements." },
            { name: "website", label: "Leave this field empty", type: "honeypot" },
          ]}
        />
        <p className="mute" style={{ marginTop: "1rem" }}>For distributor and wholesale applications, visit <Link href="/become-a-distributor">Become a distributor</Link>. For general enquiries, use <Link href="/contact">Contact VAYRO</Link>.</p>
      </section>
    </main>
  );
}
