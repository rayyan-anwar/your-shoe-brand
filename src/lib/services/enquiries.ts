import { createHash } from "node:crypto";
import type { z } from "zod";
import { db } from "../db";
import { HttpError } from "../http";
import { pad } from "../format";
import type { contactSchema } from "../validation";
import { audit, nextSeq } from "./common";
import { queueTask } from "./notify";
import { sendEnquiryEmail } from "./notify-events";
/** Success is returned only after the enquiry is saved. A failed email never loses the enquiry; its status is kept for staff to see and retry. */
export async function submitEnquiry(i: z.infer<typeof contactSchema>, ip: string) {
  if (i.website) return { reference: "ENQ-000000" }; // honeypot filled: only bots do this. They see success; nothing is stored.
  const ipHash = createHash("sha256").update(ip + (process.env.IP_HASH_SALT ?? "")).digest("hex");
  const row = await db.$transaction(async (tx) => tx.contactEnquiry.create({ data: { reference: `ENQ-${pad(await nextSeq(tx, "enquiry"))}`, fullName: i.fullName, businessName: i.businessName, email: i.email, phone: i.phone, state: i.state, city: i.city, type: i.type, estQuantity: i.estQuantity, subject: i.subject, message: i.message, ipHash } }));
  queueTask(async () => { const s = await sendEnquiryEmail(row); await db.contactEnquiry.update({ where: { id: row.id }, data: { emailStatus: s } }); });
  return { reference: row.reference };
}
export const listEnquiries = (status: string | null, page: number) => db.contactEnquiry.findMany({ where: status ? { status: status as never } : {}, orderBy: { createdAt: "desc" }, skip: (page - 1) * 25, take: 25 });
export async function updateEnquiryStatus(actorId: string, id: string, status: "NEW" | "IN_PROGRESS" | "RESOLVED" | "SPAM") { const e = await db.contactEnquiry.update({ where: { id }, data: { status } }); await audit(db, actorId, "enquiry.status", "enquiry", id, { status }); return { id: e.id, status: e.status }; }
export async function retryEnquiryEmail(actorId: string, id: string) {
  const e = await db.contactEnquiry.findUnique({ where: { id } }); if (!e) throw new HttpError(404, "Enquiry not found.", "NOT_FOUND");
  const s = await sendEnquiryEmail(e); await db.contactEnquiry.update({ where: { id }, data: { emailStatus: s } }); await audit(db, actorId, "enquiry.retry_email", "enquiry", id, { result: s });
  return { emailStatus: s };
}
