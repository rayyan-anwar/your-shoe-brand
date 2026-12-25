import { requireUser } from "@/lib/auth/guard";
import { listOwnReturns } from "@/lib/services/returns";
import JsonForm from "@/components/JsonForm";
import { when } from "@/lib/format";
import { Badge, DataTable } from "@/components/ui";

export default async function ReturnsPage() {
  const user = await requireUser("/dashboard/returns");
  const rows = await listOwnReturns(user);
  return <><h1>Returns & exchanges</h1><p className="lead">Request a return for delivered items and follow its review status here. Eligibility and refund approval are checked by the seller and VAYRO support.</p>
    <section className="card"><h2>Start a return</h2><JsonForm action="/api/returns" refresh submit="Submit return request" success="Return request submitted for review." fields={[
      {name:"orderId",label:"Order ID",required:true,hint:"Use the order ID from your order details page."},
      {name:"orderItemId",label:"Order item ID",required:true,hint:"Use the item ID provided by support if it is not shown in your order."},
      {name:"qty",label:"Quantity",type:"int",required:true},
      {name:"reason",label:"Reason",type:"select",required:true,options:["Wrong size","Damaged item","Incorrect item","Quality issue","Other"]},
      {name:"details",label:"Additional details",type:"textarea",wide:true}
    ]}/></section>
    <h2>Your return requests</h2><DataTable caption="Return requests" head={["Reference","Order","Item","Qty","Reason","Status","Requested"]} rows={rows.map(r=>[r.reference,r.order.orderNumber, r.orderItem.productName+" · "+r.orderItem.size+" / "+r.orderItem.color,r.qty,r.reason,<Badge key={r.id}>{r.status}</Badge>,when(r.requestedAt)])} empty="No return requests yet." />
  </>;
}
