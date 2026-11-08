import { api, authed, HttpError } from "@/lib/http"; import { getQuotation } from "@/lib/services/quotations";
export const GET = authed("quote:request", {}, async (c) => getQuotation(c.user, c.params.id));
