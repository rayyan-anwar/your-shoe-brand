import { requireUser } from "@/lib/auth/guard";
import { listOwnReturns, listReturnableItems } from "@/lib/services/returns";
import JsonForm from "@/components/JsonForm";
import { when } from "@/lib/format";
import { Badge, DataTable } from "@/components/ui";

export default async function ReturnsPage() {
  const user = await requireUser("/dashboard/returns");
  const [rows, eligibleItems] = await Promise.all([listOwnReturns(user), listReturnableItems(user)]);
  return <><h1>Returns & exchanges</h1><p className="lead">Request a return for delivered items and follow its review status here. Eligibility and refund approval are checked by the seller and VAYRO support.</p>
    <section className="card"><h2>Start a return</h2><JsonForm action="/api/returns" refresh submit="Submit return request" success="Return request submitted for review." fields={[
      {name:"orderItemId",label:"Delivered item",type:"select",required:true,options:eligibleItems.length ? eligibleItems : [{value:"",label:"No eligible delivered items"}],hint:"Only delivered items with available return quantity are listed."},
      {name:"qty",label:"Quantity",type:"int",required:true},
      {name:"reason",label:"Reason",type:"select",required:true,options:["Wrong size","Damaged item","Incorrect item","Quality issue","Other"]},
      {name:"details",label:"Additional details",type:"textarea",wide:true}
    ]}/></section>
    <h2>Your return requests</h2><DataTable caption="Return requests" head={["Reference","Order","Item","Qty","Reason","Status","Requested"]} rows={rows.map(r=>[r.reference,r.order.orderNumber, r.orderItem.productName+" · "+r.orderItem.size+" / "+r.orderItem.color,r.qty,r.reason,<Badge key={r.id}>{r.status}</Badge>,when(r.requestedAt)])} empty="No return requests yet." />
  </>;
}
