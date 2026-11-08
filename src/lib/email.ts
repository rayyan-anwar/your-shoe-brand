import nodemailer from "nodemailer";
export type MailResult = { ok: true; id: string } | { ok: false; reason: "not_configured" | "failed"; error?: string };
export const smtpConfigured = () => !!process.env.EMAIL_SERVER_HOST && !!(process.env.EMAIL_FROM || process.env.CONTACT_EMAIL);
/** `ok: true` means the mail server accepted the message for delivery. It does not prove the recipient received or read it. */
export async function sendMail(m: { to: string; subject: string; text: string }): Promise<MailResult> {
  if (!smtpConfigured()) return { ok: false, reason: "not_configured" };
  try {
    const port = Number(process.env.EMAIL_SERVER_PORT ?? 587), user = process.env.EMAIL_SERVER_USER;
    const tx = nodemailer.createTransport({ host: process.env.EMAIL_SERVER_HOST, port, secure: port === 465, auth: user ? { user, pass: process.env.EMAIL_SERVER_PASSWORD } : undefined, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 });
    const info = await tx.sendMail({ from: process.env.EMAIL_FROM ?? process.env.CONTACT_EMAIL, to: m.to, subject: m.subject.replace(/[\r\n]+/g, " ").slice(0, 200), text: m.text });
    return info.accepted?.length ? { ok: true, id: String(info.messageId) } : { ok: false, reason: "failed", error: "No recipient was accepted by the mail server" };
  } catch (e) { return { ok: false, reason: "failed", error: (e as Error).message.slice(0, 300) }; }
}
