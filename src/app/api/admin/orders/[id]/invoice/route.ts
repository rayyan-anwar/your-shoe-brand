import { api, authed, HttpError } from "@/lib/http"; import { generateInvoice } from "@/lib/services/orders";
export const POST = authed("admin:invoices", {}, async (c) => generateInvoice(c.user.id, c.params.id));
