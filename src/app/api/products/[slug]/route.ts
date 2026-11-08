import { api, authed, HttpError } from "@/lib/http"; import { publicProduct } from "@/lib/services/catalogue";
export const GET = api({}, async (c) => publicProduct(c.params.slug));
