import { authed } from "@/lib/http";
import { getApplicationDocument } from "@/lib/services/media";
export const GET = authed("admin:applications", {}, async (c) => { const d = await getApplicationDocument(c.params.id, c.params.docId); return new Response(new Uint8Array(d.data), { headers: { "Content-Type": d.mime, "Content-Disposition": `attachment; filename="${d.filename}"`, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" } }); });
