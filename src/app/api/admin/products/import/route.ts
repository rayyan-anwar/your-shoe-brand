import { authed } from "@/lib/http";
import { importProducts, importSchema } from "@/lib/services/product-import";
export const POST = authed("admin:catalogue", { limit: { name: "import", max: 10, windowMs: 60_000 } }, async (c) => { const i = importSchema.parse(await c.json()); return importProducts(c.user.id, i.csv, i.dryRun); });
