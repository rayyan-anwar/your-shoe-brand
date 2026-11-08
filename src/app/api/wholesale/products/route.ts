import { api, authed, HttpError } from "@/lib/http"; import { isApprovedDistributor } from "@/lib/auth/session"; import { listQuery, wholesaleProducts } from "@/lib/services/catalogue";
const query = (req: Request) => Object.fromEntries(new URL(req.url).searchParams);
export const GET = authed("wholesale:view", {}, async (c) => {
  if (c.user.role === "DISTRIBUTOR" && !isApprovedDistributor(c.user)) throw new HttpError(403, "Your distributor account is not approved for wholesale pricing.", "NOT_APPROVED");
  return wholesaleProducts(c.user, listQuery.parse(query(c.req)));
});
