import { authed } from "@/lib/http";
import { invoiceHtml, invoicePdf } from "@/lib/services/orders";
export const GET = authed(true, {}, async (c) => {
  if (new URL(c.req.url).searchParams.get("format") === "pdf") { const p = await invoicePdf(c.user, c.params.id); return new Response(new Uint8Array(p.data), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${p.name}"`, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" } }); }
  return new Response(await invoiceHtml(c.user, c.params.id), { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox", "Cache-Control": "private, no-store" } });
});
