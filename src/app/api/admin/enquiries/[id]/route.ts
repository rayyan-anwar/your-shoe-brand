import { authed } from "@/lib/http";
import { enquiryStatusSchema } from "@/lib/validation";
import { updateEnquiryStatus } from "@/lib/services/enquiries";
export const PATCH = authed("admin:enquiries", {}, async (c) => updateEnquiryStatus(c.user.id, c.params.id, enquiryStatusSchema.parse(await c.json()).status));
