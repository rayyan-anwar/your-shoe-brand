import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { parseBody } from "@/lib/content";
import { LEGAL, LEGAL_SLUGS } from "@/lib/legal-defaults";
import { pageMeta } from "@/lib/seo";
import { getContent } from "@/lib/services/content";
import Breadcrumbs from "@/components/Breadcrumbs";
export const revalidate = 3600; export const dynamicParams = false;
export const generateStaticParams = () => LEGAL_SLUGS.map((slug) => ({ slug }));
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const { slug } = await params; if (!LEGAL[slug]) return {}; const c = await getContent(slug); return pageMeta({ title: c.title, description: c.description, path: `/${slug}` }); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; if (!LEGAL[slug]) notFound(); const c = await getContent(slug);
  return (<main style={{ maxWidth: 760 }}><Breadcrumbs items={[{ name: "Home", path: "/" }, { name: c.title, path: `/${slug}` }]} /><h1 style={{ maxWidth: "none", fontSize: "clamp(2rem,4.5vw,3rem)" }}>{c.title}</h1>
    {c.isDraft && <p className="ok" role="note" style={{ marginTop: "1rem" }}><strong>Draft.</strong> This text has not yet been reviewed for our business. It will be replaced before it is relied on.</p>}
    {parseBody(c.body).map((b, i) => b.type === "h2" ? <h2 key={i} style={{ fontSize: "1.5rem", marginTop: "2rem" }}>{b.text}</h2> : b.type === "ul" ? <ul key={i}>{b.items.map((t, j) => <li key={j}>{t}</li>)}</ul> : <p key={i}>{b.text}</p>)}</main>);
}
