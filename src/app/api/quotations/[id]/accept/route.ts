import { api, authed, HttpError } from "@/lib/http"; import { acceptQuotation } from "@/lib/services/quotations";
export const POST = authed("quote:request", {}, async (c) => acceptQuotation(c.user, c.params.id));
