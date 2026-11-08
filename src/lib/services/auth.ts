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

export async function registerUser(i: z.infer<typeof registerSchema>) {
  if (await db.user.findUnique({ where: { email: i.email }, select: { id: true } })) throw new HttpError(409, "An account with this email already exists.", "EMAIL_TAKEN");
  // Role is always BUSINESS_CUSTOMER here. Wholesale access only comes from admin approval of a distributor application.
  const u = await db.user.create({ data: { email: i.email, name: i.name, phone: i.phone, passwordHash: await hashPassword(i.password), role: "BUSINESS_CUSTOMER", status: "ACTIVE" } });
  await createSession(u.id);
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}
export async function login(i: z.infer<typeof loginSchema>) {
  const u = await db.user.findUnique({ where: { email: i.email } });
  const ok = await verifyPassword(u?.passwordHash ?? (await dummyHash()), i.password);
  if (!u || !ok) throw new HttpError(401, "Incorrect email or password.", "BAD_CREDENTIALS");
  if (u.status !== "ACTIVE") throw new HttpError(403, "This account is not active. Please contact support.", "ACCOUNT_INACTIVE");
  await createSession(u.id);
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}
export async function requestPasswordReset(email: string) {
  const u = await db.user.findUnique({ where: { email }, select: { id: true, status: true } });
  if (!u || u.status === "SUSPENDED") return; // same response either way: no account enumeration
  const raw = newToken();
  await db.passwordResetToken.create({ data: { tokenHash: hashToken(raw), userId: u.id, expiresAt: new Date(Date.now() + 3600_000) } });
  notifyPasswordReset(email, `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/reset-password?token=${raw}`, u.id); // the raw token is only ever in this email, never stored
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
/** One-time bootstrap: needs FIRST_ADMIN_SETUP_TOKEN from the server environment and only works while no admin exists. */
export async function setupFirstAdmin(i: z.infer<typeof setupAdminSchema>) {
  const expected = process.env.FIRST_ADMIN_SETUP_TOKEN;
  if (!expected || expected.length < 16) throw new HttpError(404, "Not found.", "NOT_FOUND");
  if (!eq(i.setupToken, expected)) throw new HttpError(403, "Invalid setup token.", "BAD_SETUP_TOKEN");
  const hash = await hashPassword(i.password);
  return db.$transaction(async (tx) => {
    if (await tx.user.count({ where: { role: "ADMIN" } })) throw new HttpError(409, "Setup has already been completed.", "SETUP_DONE");
    const u = await tx.user.create({ data: { email: i.email, name: i.name, passwordHash: hash, role: "ADMIN", status: "ACTIVE", emailVerifiedAt: new Date() } });
    await audit(tx, u.id, "setup.first_admin", "user", u.id);
    return { id: u.id, email: u.email };
  }, { isolationLevel: "Serializable" });
}
