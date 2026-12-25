import { requirePerm } from "@/lib/auth/guard";
import { categories } from "@/lib/services/catalogue";
import JsonForm from "@/components/JsonForm";
export default async function Page() {
  await requirePerm("admin:catalogue", "/admin/products/new"); const cats = await categories();
  return (<><h1>New product</h1><p className="mute">Create the product first, then open its edit page to upload product photos and manage image alt text. A product can be published only once it has a default price tier.</p>
    <JsonForm action="/api/admin/products" submit="Create product" success="Product created." fields={[
      { name: "sku", label: "SKU", required: true }, { name: "name", label: "Name", required: true }, { name: "description", label: "Description", type: "textarea", required: true },
      { name: "categoryId", label: "Category", type: "select", required: true, options: cats.map((c) => ({ value: c.id, label: c.name })) },
      { name: "brand", label: "Brand" }, { name: "material", label: "Material" }, { name: "soleMaterial", label: "Sole material" }, { name: "productType", label: "Product type" }, { name: "countryOfOrigin", label: "Manufacturing country (if known)" },
      { name: "moq", label: "Minimum order quantity (pairs)", type: "int", required: true }, { name: "packQty", label: "Pack quantity", type: "int" }, { name: "srp", label: "Suggested retail price (₹)" },
      { name: "gstRate", label: "GST rate %", required: true, hint: "Confirm the correct rate for this product with your tax adviser" }, { name: "hsnCode", label: "HSN code" }, { name: "dispatchDays", label: "Estimated dispatch (days)", type: "int" },
      { name: "status", label: "Status", type: "select", options: ["DRAFT", "PUBLISHED"] },
      { name: "variants", label: "Variants: one per line as size,colour,opening stock", type: "textarea", required: true, rows: 6, hint: "e.g. 8,Black,100" },
      { name: "tiers", label: "Default wholesale tiers: one per line as min,max,price (leave max empty for open-ended)", type: "textarea", rows: 4, hint: "e.g. 12,49,350 then 50,199,320 then 200,,290" },
      { name: "seoTitle", label: "SEO title" }, { name: "seoDescription", label: "SEO description", type: "textarea", rows: 2 }]} transform="product" defaults={{ status: "DRAFT", packQty: "1" }} />
  </>);
}
