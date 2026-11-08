import { api, authed, HttpError } from "@/lib/http"; import { rejectQuotation } from "@/lib/services/quotations";
export const POST = authed("quote:request", {}, async (c) => rejectQuotation(c.user, c.params.id));
