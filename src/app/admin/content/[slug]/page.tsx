import { notFound } from "next/navigation";
import { requirePerm } from "@/lib/auth/guard";
import { LEGAL } from "@/lib/legal-defaults";
import { getContent } from "@/lib/services/content";
import JsonForm from "@/components/JsonForm";
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; await requirePerm("admin:settings", `/admin/content/${slug}`); if (!LEGAL[slug]) notFound(); const c = await getContent(slug);
  return (<><h1>Edit: {c.title}</h1><p className="mute">Format: “## Heading” for headings, “- item” for bullets, blank line between paragraphs. Plain text only. Public page: /{slug}</p>
    <JsonForm action={`/api/admin/content/${slug}`} method="PUT" keepForm submit="Save page" fields={[{ name: "title", label: "Title", required: true }, { name: "body", label: "Text", type: "textarea", rows: 22, required: true }, { name: "isDraft", label: "Still a draft (shows a notice to visitors)", type: "checkbox" }, { name: "seoTitle", label: "SEO title", empty: "omit" }, { name: "seoDescription", label: "SEO description", type: "textarea", rows: 2, empty: "omit" }]}
      defaults={{ title: c.title, body: c.body, isDraft: c.isDraft, seoDescription: c.custom ? c.description : "" }} /></>);
}
