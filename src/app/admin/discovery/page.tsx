import { requirePerm } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import JsonForm from "@/components/JsonForm";
import { when } from "@/lib/format";
export const dynamic = "force-dynamic";
export default async function BrandDiscoveryPage() {
  await requirePerm("admin:catalogue", "/admin/discovery");
  const [sources, brands, products, runs] = await Promise.all([
    db.brandSource.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    db.brandDiscoveryCandidate.findMany({ orderBy: { discoveredAt: "desc" }, take: 60, include: { source: { select: { name: true, sourceType: true } } } }),
    db.productDiscoveryCandidate.findMany({ orderBy: { discoveredAt: "desc" }, take: 60, include: { brandCandidate: { select: { name: true } } } }),
    db.catalogueDiscoveryRun.findMany({ orderBy: { startedAt: "desc" }, take: 12, include: { source: { select: { name: true } } } }),
  ]);
  return <><h1>Brand discovery</h1><p className="lead">Discover brand and product candidates from approved public feeds. Nothing is published to the storefront from this queue.</p>
    <section className="section"><h2>Register a source</h2><p className="mute">Use an official RSS/Atom or JSON feed URL. A source starts disabled. Confirm its terms and image permissions before enabling it.</p>
      <JsonForm action="/api/admin/discovery/sources" refresh submit="Register source" success="Source registered disabled." fields={[
        {name:"name",label:"Brand or directory name",required:true},
        {name:"sourceType",label:"Feed type",type:"select",required:true,options:["WIKIDATA","BRAND_DIRECTORY","PRODUCT_FEED","OFFICIAL_FEED","AFFILIATE_FEED","PARTNER_API"]},
        {name:"baseUrl",label:"Public HTTPS feed URL",required:true},
        {name:"countryCode",label:"Country code (optional)"},
        {name:"termsUrl",label:"Terms / licence URL (optional)"},
        {name:"permittedUse",label:"Permitted asset use",type:"select",required:true,options:["METADATA_ONLY","LICENSED_IMAGES","FEED_IMPORT"]}
      ]}/>
    </section>
    <section className="section"><h2>Configured sources ({sources.length})</h2>{sources.length ? <div className="grid">{sources.map(s=><article className="card" key={s.id}><p className="shop-kicker">{s.sourceType} · {s.trustLevel}</p><h3>{s.name}</h3><p className="mute">{s.baseUrl}</p><p>{s.enabled ? "Enabled" : "Disabled"} · {s.permittedUse} · Failures: {s.failureCount}</p><p className="mute">Last checked: {s.lastCheckedAt ? when(s.lastCheckedAt) : "Never"}</p><JsonForm action={`/api/admin/discovery/sources/${s.id}`} method="PATCH" refresh submit="Update source controls" success="Source configuration updated." fields={[{name:"enabled",label:"Enable scheduled discovery",type:"checkbox"},{name:"trustLevel",label:"Trust level",type:"select",required:true,options:["UNVERIFIED","VERIFIED","PARTNER"]},{name:"permittedUse",label:"Permitted use",type:"select",required:true,options:["METADATA_ONLY","LICENSED_IMAGES","FEED_IMPORT"]}]} defaults={{enabled:s.enabled,trustLevel:s.trustLevel,permittedUse:s.permittedUse}}/></article>)}</div> : <p>No sources registered.</p>}</section>
    <section className="section"><h2>Discovery run</h2><p className="mute">Only enabled sources are checked. Source errors are isolated and logged.</p><JsonForm action="/api/admin/discovery/run" refresh submit="Run enabled sources now" success="Discovery run completed. Refresh to view results." fields={[]}/></section>
    <section className="section"><h2>Brand candidates ({brands.length})</h2>{brands.length ? <div className="grid">{brands.map(b=><article className="card" key={b.id}><p className="shop-kicker">{b.source.name} · {b.source.sourceType}</p><h3>{b.name}</h3><p className="mute">{b.officialUrl ?? "No official URL"} · Confidence: {b.confidence}/100</p><p>{b.status} · {b.countryCode ?? "Country unverified"}</p><JsonForm action={`/api/admin/discovery/candidates/${b.id}/review`} refresh submit="Save brand review" success="Brand review saved." fields={[{name:"status",label:"Decision",type:"select",required:true,options:["VERIFIED","NEEDS_REVIEW","REJECTED"]},{name:"reviewNotes",label:"Review notes",type:"textarea"}]} defaults={{status:b.status==="DISCOVERED"?"NEEDS_REVIEW":b.status}}/></article>)}</div> : <p>No brand candidates discovered yet.</p>}</section>
    <section className="section"><h2>Product candidates ({products.length})</h2>{products.length ? <div className="grid">{products.map(p=><article className="card" key={p.id}><p className="shop-kicker">{p.brandCandidate.name} · {p.status}</p><h3>{p.name}</h3><p className="mute">{p.modelNumber ?? "Model not provided"} · {p.currency ?? ""} {p.listedPrice?.toString() ?? "Price unavailable"}</p><p><a href={p.sourceUrl} target="_blank" rel="noreferrer">Open source product</a></p><p className="mute">Image rights: {p.imageLicense}{p.imageUrl ? " · image URL supplied" : " · no image supplied"}</p><JsonForm action={`/api/admin/discovery/products/${p.id}/review`} refresh submit="Save product review" success="Product review saved." fields={[{name:"status",label:"Decision",type:"select",required:true,options:["VERIFIED","NEEDS_REVIEW","REJECTED"]},{name:"imageLicense",label:"Image permission",type:"select",required:true,options:["UNKNOWN","METADATA_ONLY","LICENSED","PARTNER_FEED","PUBLIC_DOMAIN"]},{name:"imageRightsUrl",label:"Rights evidence URL"},{name:"reviewNotes",label:"Review notes",type:"textarea"}]} defaults={{status:p.status==="DISCOVERED"?"NEEDS_REVIEW":p.status,imageLicense:p.imageLicense,imageRightsUrl:p.imageRightsUrl ?? ""}}/></article>)}</div> : <p>No product candidates discovered yet.</p>}</section>
    <section className="section"><h2>Recent sync runs</h2>{runs.length ? <div className="table-wrap"><table><thead><tr><th>Started</th><th>Source</th><th>Status</th><th>Brands</th><th>Products</th><th>Error</th></tr></thead><tbody>{runs.map(r=><tr key={r.id}><td>{when(r.startedAt)}</td><td>{r.source?.name ?? "All enabled"}</td><td>{r.status}</td><td>{r.brandsFound}</td><td>{r.productsFound}</td><td>{r.errorMessage ?? "—"}</td></tr>)}</tbody></table></div> : <p>No runs yet.</p>}</section>
  </>;
}
