import { authed } from "@/lib/http";
import { retryEnquiryEmail } from "@/lib/services/enquiries";
export const POST = authed("admin:enquiries", {}, async (c) => retryEnquiryEmail(c.user.id, c.params.id));
