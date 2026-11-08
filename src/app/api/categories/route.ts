import { api, authed, HttpError } from "@/lib/http"; import { categories } from "@/lib/services/catalogue";
export const GET = api({}, async () => categories());
