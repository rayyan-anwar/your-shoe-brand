import Link from "next/link";
import { db } from "@/lib/db";
export const metadata = { title: "Page not found", robots: { index: false } };
export default async function NotFound() {
  let cats: { slug: string; name: string }[] = []; try { cats = await db.category.findMany({ select: { slug: true, name: true }, orderBy: { sortOrder: "asc" }, take: 12 }); } catch { /* links below still work */ }
  return (<main><p className="pill">404</p><h1 style={{ marginTop: "1rem" }}>This page could not be found</h1><p className="lead">The link may be old, or the page may have moved. Try one of these instead.</p>
    <div className="actions"><Link className="btn" href="/">Home</Link><Link className="btn btn-ghost" href="/products">Product catalogue</Link><Link className="btn btn-ghost" href="/contact">Contact us</Link></div>
    {cats.length > 0 && <><h2 className="section" style={{ fontSize: "1.4rem" }}>Browse by category</h2><div className="actions">{cats.map((c) => <Link key={c.slug} className="btn btn-ghost btn-sm" href={`/categories/${c.slug}`}>{c.name}</Link>)}</div></>}</main>);
}
