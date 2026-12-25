import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { db } from "../db";
import { HttpError } from "../http";
import { dummyHash, hashPassword, verifyPassword } from "../auth/password";
import { createSession } from "../auth/session";
import { hashToken, newToken } from "../auth/token";
import { audit } from "./common";
import { notifyPasswordReset } from "./notify-events";
import type { loginSchema, registerSchema, resetSchema, setupAdminSchema } from "../validation";

const ownerEmail = () => process.env.ADMIN_OWNER_EMAIL?.trim().toLowerCase() ?? "";

export async function registerUser(i: z.infer<typeof registerSchema>) {
  if (ownerEmail() && i.email.trim().toLowerCase() === ownerEmail()) throw new HttpError(409, "This email is reserved for the VAYRO owner account.", "OWNER_EMAIL_RESERVED");
  if (await db.user.findUnique({ where: { email: i.email }, select: { id: true } })) throw new HttpError(409, "An account with this email already exists.", "EMAIL_TAKEN");
  // Public registration always creates a customer. Seller access requires a separately reviewed application.
  const u = await db.user.create({ data: { email: i.email, name: i.name, phone: i.phone, passwordHash: await hashPassword(i.password), role: "BUSINESS_CUSTOMER", status: "ACTIVE" } });
  await createSession(u.id);
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}
export async function login(i: z.infer<typeof loginSchema>) {
  const u = await db.user.findUnique({ where: { email: i.email } });
  const ok = await verifyPassword(u?.passwordHash ?? (await dummyHash()), i.password);
  if (!u || !ok) throw new HttpError(401, "Incorrect email or password.", "BAD_CREDENTIALS");
  if (u.status !== "ACTIVE") throw new HttpError(403, "This account is not active. Please contact support.", "ACCOUNT_INACTIVE");
  if (u.role === "ADMIN" && (!ownerEmail() || u.email.toLowerCase() !== ownerEmail())) throw new HttpError(403, "This administrator account is not the configured VAYRO owner.", "OWNER_ONLY");
  await createSession(u.id);
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}
export async function requestPasswordReset(email: string) {
  const u = await db.user.findUnique({ where: { email }, select: { id: true, status: true } });
  if (!u || u.status === "SUSPENDED") return;
  const raw = newToken();
  await db.passwordResetToken.create({ data: { tokenHash: hashToken(raw), userId: u.id, expiresAt: new Date(Date.now() + 3600_000) } });
  notifyPasswordReset(email, `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/reset-password?token=${raw}`, u.id);
  if (process.env.NODE_ENV !== "production") console.log(`[dev] password reset link: /reset-password?token=${raw}`);
}
export async function resetPassword(i: z.infer<typeof resetSchema>) {
  const hash = await hashPassword(i.password);
  await db.$transaction(async (tx) => {
    const t = await tx.passwordResetToken.findUnique({ where: { tokenHash: hashToken(i.token) } });
    if (!t || t.usedAt || t.expiresAt < new Date()) throw new HttpError(400, "This link is invalid or has expired. Request a new one.", "BAD_TOKEN");
    const used = await tx.passwordResetToken.updateMany({ where: { id: t.id, usedAt: null }, data: { usedAt: new Date() } });
    if (used.count !== 1) throw new HttpError(400, "This link is invalid or has expired. Request a new one.", "BAD_TOKEN");
    await tx.user.update({ where: { id: t.userId }, data: { passwordHash: hash, emailVerifiedAt: new Date() } });
    await tx.session.deleteMany({ where: { userId: t.userId } });
    await audit(tx, t.userId, "auth.password_reset", "user", t.userId);
  });
}
const eq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
/** One-time bootstrap restricted to the configured owner email and FIRST_ADMIN_SETUP_TOKEN. */
export async function setupFirstAdmin(i: z.infer<typeof setupAdminSchema>) {
  const expected = process.env.FIRST_ADMIN_SETUP_TOKEN;
  const configuredOwner = ownerEmail();
  if (!expected || expected.length < 16 || !configuredOwner) throw new HttpError(404, "Not found.", "NOT_FOUND");
  if (!eq(i.setupToken, expected)) throw new HttpError(403, "Invalid setup token.", "BAD_SETUP_TOKEN");
  if (await db.user.count({ where: { role: "ADMIN" } })) throw new HttpError(409, "Setup has already been completed.", "SETUP_DONE");
  if (i.email.trim().toLowerCase() !== configuredOwner) throw new HttpError(403, "Only the configured VAYRO owner email can create the main administrator.", "OWNER_EMAIL_MISMATCH");
  const hash = await hashPassword(i.password);
  return db.$transaction(async (tx) => {
    if (await tx.user.count({ where: { role: "ADMIN" } })) throw new HttpError(409, "Setup has already been completed.", "SETUP_DONE");
    const u = await tx.user.create({ data: { email: configuredOwner, name: i.name, passwordHash: hash, role: "ADMIN", status: "ACTIVE", emailVerifiedAt: new Date() } });
    await audit(tx, u.id, "setup.first_admin", "user", u.id);
    return { id: u.id, email: u.email };
  }, { isolationLevel: "Serializable" });
}
