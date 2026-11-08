import { api, authed, HttpError } from "@/lib/http"; import { can } from "@/lib/rbac"; import { reviewSchema } from "@/lib/validation"; import { reviewApplication } from "@/lib/services/applications";
export const PATCH = authed("admin:applications", {}, async (c) => {
  const i = reviewSchema.parse(await c.json());
  if ((i.action === "approve") && !can(c.user.role, "admin:approve")) throw new HttpError(403, "Only an administrator can approve distributor accounts.", "FORBIDDEN");
  return reviewApplication(c.user.id, c.params.id, i);
});
