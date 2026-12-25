import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import JsonForm from "@/components/JsonForm";

export const dynamic = "force-dynamic";

export default async function SellerApplyPage() {
  const user = await requireUser("/seller/apply");
  const existing = await db.seller.findUnique({ where: { ownerUserId: user.id }, select: { code: true, status: true, displayName: true } });
  if (existing) return <main><h1>Seller application</h1><p>Your seller profile for <strong>{existing.displayName}</strong> is currently <strong>{existing.status.replaceAll("_", " ")}</strong>.</p><p>Application reference: {existing.code}</p><p>VAYRO will review your business details before seller tools and product publishing are enabled.</p></main>;
  return <main><p className="shop-kicker">VAYRO MARKETPLACE PARTNERS</p><h1>Apply to become a seller</h1><p className="lead">Submit your business details for manual verification. Your seller account remains pending until VAYRO approves it.</p>
    <section className="card"><JsonForm action="/api/seller/application" submit="Submit seller application" success="Application submitted for review." refresh fields={[
      {name:"legalName",label:"Legal business name",required:true},
      {name:"displayName",label:"Store name shown to customers",required:true},
      {name:"phone",label:"Business mobile number",required:true},
      {name:"gstin",label:"GSTIN (if registered)"},
      {name:"pan",label:"Business PAN (if applicable)"},
      {name:"addressLine1",label:"Business address",required:true,wide:true},
      {name:"addressLine2",label:"Address line 2",wide:true},
      {name:"city",label:"City",required:true},
      {name:"state",label:"State",required:true},
      {name:"pin",label:"PIN code",required:true}
    ]}/></section>
  </main>;
}
