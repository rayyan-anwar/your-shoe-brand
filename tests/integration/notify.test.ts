import { createHash } from "node:crypto";
import { SMTPServer } from "smtp-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "../../src/lib/db";
import * as V from "../../src/lib/validation";
import * as Auth from "../../src/lib/services/auth";
import * as Apps from "../../src/lib/services/applications";
import * as Enq from "../../src/lib/services/enquiries";
import { settleNotifications } from "../../src/lib/services/notify";

const inbox: string[] = []; let smtp: SMTPServer | null = null;
const start = () => new Promise<void>((ok) => { smtp = new SMTPServer({ authOptional: true, disabledCommands: ["STARTTLS", "AUTH"], onData(stream, _s, cb) { let d = ""; stream.on("data", (c) => (d += c)); stream.on("end", () => { inbox.push(d.replace(/=\r?\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))); cb(); }); } }); smtp.listen(2525, "127.0.0.1", () => ok()); });
const stop = () => new Promise<void>((ok) => (smtp ? smtp.close(() => ok()) : ok()));
let adminId = "";
beforeAll(async () => {
  const t = await db.$queryRaw<{ tablename: string }[]>`SELECT tablename::text AS tablename FROM pg_tables WHERE schemaname = 'public'`;
  await db.$executeRawUnsafe(`TRUNCATE ${t.map((x) => `"${x.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`);
  adminId = (await Auth.setupFirstAdmin(V.setupAdminSchema.parse({ setupToken: "test-setup-token-0123456789", email: "admin@example.com", name: "Admin", password: "correct-horse-battery" }))).id;
  await start();
});
afterAll(stop);
const mails = (s: string) => inbox.filter((m) => m.includes(s));

describe("notifications go through a real SMTP server", () => {
  it("emails the applicant and staff, and records SENT only after the server accepts", async () => {
    const a = await Apps.submitApplication(V.applicationSchema.parse({ fullName: "Ravi K", businessName: "Ravi Traders", email: "ravi@example.com", mobile: "9876543210", state: "Kerala", city: "Kochi", address: "12 Market Road", pin: "682001", businessType: "Distributor" }));
    await settleNotifications();
    expect(mails(`application ${a.reference}`).length + mails(`We received your distributor application ${a.reference}`).length).toBeGreaterThan(0);
    expect(mails("To: ravi@example.com").length).toBe(1); expect(mails("To: sales@example.com").length).toBe(1);
    const rows = await db.notification.findMany({ where: { type: { in: ["application_received", "application_staff"] } } }); expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.status === "SENT" && !!r.providerRef)).toBe(true);
  });
  it("sends the approval invite with a working link and never stores the raw token", async () => {
    const app = await db.distributorApplication.findFirstOrThrow(); inbox.length = 0;
    const r = await Apps.reviewApplication(adminId, app.id, V.reviewSchema.parse({ action: "approve" })); await settleNotifications();
    const mail = mails("approved")[0]; expect(mail).toBeTruthy(); const token = new URL(r.setupLink!, "http://x").searchParams.get("token")!;
    expect(mail).toContain(`reset-password?token=${token}`); expect(mail).toContain("To: ravi@example.com");
    const hashes = (await db.passwordResetToken.findMany()).map((t) => t.tokenHash); expect(hashes).toContain(createHash("sha256").update(token).digest("hex")); expect(hashes).not.toContain(token);
  });
  it("emails a password-reset link, and says nothing for unknown accounts", async () => {
    inbox.length = 0; await Auth.requestPasswordReset("nobody@example.com"); await Auth.requestPasswordReset("ravi@example.com"); await settleNotifications();
    expect(mails("To: nobody@example.com")).toHaveLength(0); expect(mails("To: ravi@example.com")).toHaveLength(1); expect(mails("To: ravi@example.com")[0]).toMatch(/reset-password\?token=[\w-]{40,}/);
  });
});
describe("contact enquiries", () => {
  const input = (o = {}) => V.contactSchema.parse({ fullName: "Asha P", email: "asha@example.com", phone: "9876501234", type: "Bulk Order", subject: "500 pairs", message: "We need 500 pairs of <b>MCS-101</b> by December.", estQuantity: 500, ...o });
  it("saves, references, and emails staff as plain text", async () => {
    inbox.length = 0; const r = await Enq.submitEnquiry(input(), "203.0.113.9"); await settleNotifications();
    expect(r.reference).toMatch(/^ENQ-\d{6}$/); const row = await db.contactEnquiry.findFirstOrThrow({ where: { reference: r.reference } });
    expect(row).toMatchObject({ status: "NEW", emailStatus: "SENT", estQuantity: 500 }); expect(row.ipHash).toMatch(/^[0-9a-f]{64}$/); expect(JSON.stringify(row)).not.toContain("203.0.113.9");
    expect(mails(r.reference)[0]).toContain("<b>MCS-101</b>"); expect(mails(r.reference)[0]).toMatch(/Content-Type: text\/plain/i);
  });
  it("silently drops honeypot submissions", async () => { const before = await db.contactEnquiry.count(); const r = await Enq.submitEnquiry(input({ website: "http://spam.example" }), "198.51.100.1"); expect(r.reference).toBe("ENQ-000000"); expect(await db.contactEnquiry.count()).toBe(before); });
  it("keeps the enquiry when email fails, shows FAILED, and a retry succeeds", async () => {
    await stop(); const r = await Enq.submitEnquiry(input({ subject: "Server down test" }), "203.0.113.10"); await settleNotifications();
    const failed = await db.contactEnquiry.findFirstOrThrow({ where: { reference: r.reference } }); expect(failed.emailStatus).toBe("FAILED");
    expect((await db.notification.findFirstOrThrow({ where: { relatedId: failed.id } })).status).toBe("FAILED");
    await start(); inbox.length = 0; expect((await Enq.retryEnquiryEmail(adminId, failed.id)).emailStatus).toBe("SENT"); expect(mails(r.reference)).toHaveLength(1);
    expect((await db.contactEnquiry.findUniqueOrThrow({ where: { id: failed.id } })).emailStatus).toBe("SENT");
  });
});
