import Link from "next/link";
import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import { categories } from "@/lib/services/catalogue";
import JsonForm from "@/components/JsonForm";

export const dynamic = "force-dynamic";

export default async function NewSellerProductPage() {
  const user = await requireUser("/seller/products/new");
  const seller = await db.seller.findUnique({ where: { ownerUserId: user.id }, select: { status: true } });
  if (!seller || seller.status !== "APPROVED") return <main><h1>Submit a product</h1><p>Only approved sellers can submit products.</p><Link href="/seller">Back to seller portal</Link></main>;
  const cats = await categories();
  return <main><p className="shop-kicker">VAYRO SELLER WORKSPACE</p><h1>Submit a footwear product</h1>
    <p className="lead">Your submission is saved privately as a draft. R-Alpha must review and publish it before customers can see it. Add product photos from the product list after submission.</p>
    <JsonForm action="/api/seller/products" submit="Submit product for review" success="Product saved as a private draft. Add photos from your product list; R-Alpha will review it before publication." refresh transform="product" columns={2} fields={[
      {name:"sku",label:"Your product SKU",required:true,hint:"Must be unique across VAYRO."},
      {name:"name",label:"Product name",required:true},
      {name:"description",label:"Product description",type:"textarea",required:true,wide:true},
      {name:"categoryId",label:"Category",type:"select",required:true,options:cats.map(c=>({value:c.id,label:c.name}))},
      {name:"brand",label:"Brand"},
      {name:"material",label:"Upper material"},
      {name:"soleMaterial",label:"Sole material"},
      {name:"productType",label:"Footwear type"},
      {name:"countryOfOrigin",label:"Country of origin"},
      {name:"moq",label:"Minimum order quantity (pairs)",type:"int",required:true},
      {name:"packQty",label:"Pack quantity",type:"int"},
      {name:"srp",label:"Suggested retail price (₹)"},
      {name:"gstRate",label:"GST rate (%)",required:true,hint:"R-Alpha will verify tax classification before publishing."},
      {name:"hsnCode",label:"HSN code"},
      {name:"dispatchDays",label:"Dispatch estimate (days)",type:"int"},
      {name:"variants",label:"Variants: one per line as size,colour,opening stock",type:"textarea",required:true,rows:6,wide:true,hint:"Example: 8,Black,20"},
      {name:"tiers",label:"Wholesale tiers: one per line as minimum,maximum,unit price",type:"textarea",rows:4,wide:true,hint:"Example: 12,49,350 then 50,199,320 then 200,,290. A default tier is required before publication."},
      {name:"seoTitle",label:"SEO title"},
      {name:"seoDescription",label:"SEO description",type:"textarea",rows:2}
    ]} defaults={{packQty:"1"}} />
    <p><Link href="/seller/products">Back to products</Link></p>
  </main>;
}
