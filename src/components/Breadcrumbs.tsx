import Link from "next/link";
import JsonLd from "./JsonLd";
import { breadcrumbLd } from "@/lib/seo";
/** Visible trail plus matching BreadcrumbList data. The last item is the current page and is not a link. */
export default function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  return (<><nav aria-label="Breadcrumb" className="crumbs"><ol>{items.map((it, i) => <li key={it.path}>{i < items.length - 1 ? <Link href={it.path}>{it.name}</Link> : <span aria-current="page">{it.name}</span>}</li>)}</ol></nav><JsonLd data={breadcrumbLd(items)} /></>);
}
