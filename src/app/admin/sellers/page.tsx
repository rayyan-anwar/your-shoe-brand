import { requirePerm } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import JsonForm from "@/components/JsonForm";
import { when } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SellersAdminPage() {
  await requirePerm("admin:applications", "/admin/sellers");
  const sellers = await db.seller.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], include: { owner: { select: { name: true, email: true } }, _count: { select: { products: true, sellerOrders: true } } } });
  return <main><h1>Marketplace sellers</h1><p className="lead">Review third-party seller applications. Only approved sellers can appear in the public seller filter.</p>
    {sellers.length ? <div className="grid">{sellers.map((s) => <article className="card" key={s.id}>
      <p className="shop-kicker">{s.code} · {s.status.replaceAll("_", " ")}</p><h2>{s.displayName}</h2><p>{s.legalName}</p><p>{s.owner?.name ?? "No linked owner"} · {s.email} · {s.phone}</p><p className="mute">Products: {s._count.products} · Seller orders: {s._count.sellerOrders} · Submitted: {when(s.createdAt)}</p>
      <JsonForm action={"/api/admin/sellers/" + s.id + "/review"} refresh submit="Save review decision" success="Seller review updated." fields={[
        {name:"status",label:"Decision",type:"select",required:true,options:["NEEDS_INFO","APPROVED","REJECTED"]},
        {name:"commissionBps",label:"Commission (basis points)",type:"int",required:true,hint:"1000 = 10%. Maximum 5000 = 50%."},
        {name:"reviewNote",label:"Internal review note",type:"textarea",wide:true}
      ]}/>
    </article>)}</div> : <p>No seller applications yet.</p>}
  </main>;
}
