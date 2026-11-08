import { api, authed, HttpError } from "@/lib/http"; import { exportProductsCsv } from "@/lib/services/admin";
export const GET = authed("admin:catalogue", {}, async () => new Response(await exportProductsCsv(), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="products.csv"', "Cache-Control": "private, no-store" } }));
