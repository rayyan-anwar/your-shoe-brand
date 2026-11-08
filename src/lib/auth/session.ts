import { cookies } from "next/headers";
import { db } from "../db";
import { hashToken, newToken } from "./token";
import type { Role } from "../rbac";

const TTL_MS = 14 * 24 * 3600 * 1000;
const prod = process.env.NODE_ENV === "production";
export const COOKIE = prod ? "__Host-session" : "session";
export type SessionUser = {
  id: string; email: string; name: string; role: Role;
  distributor: { id: string; businessName: string; gstin: string | null; pricingGroupId: string | null; discountPct: string | null; creditEnabled: boolean; creditLimit: string | null; approved: boolean } | null;
};
const opts = (expires: Date) => ({ httpOnly: true, secure: prod, sameSite: "lax" as const, path: "/", expires });

export async function createSession(userId: string) {
  const token = newToken(); const expiresAt = new Date(Date.now() + TTL_MS);
  await db.session.create({ data: { tokenHash: hashToken(token), userId, expiresAt } });
  (await cookies()).set(COOKIE, token, opts(expiresAt));
}
export async function destroySession() {
  const jar = await cookies(); const t = jar.get(COOKIE)?.value;
  if (t) await db.session.deleteMany({ where: { tokenHash: hashToken(t) } });
  jar.set(COOKIE, "", opts(new Date(0)));
}
export async function getCurrentUser(): Promise<SessionUser | null> {
  const t = (await cookies()).get(COOKIE)?.value; if (!t) return null;
  const s = await db.session.findUnique({ where: { tokenHash: hashToken(t) }, include: { user: { include: { distributor: true } } } });
  if (!s || s.expiresAt < new Date() || s.user.status !== "ACTIVE") return null;
  const u = s.user, d = u.distributor;
  return { id: u.id, email: u.email, name: u.name, role: u.role, distributor: d ? { id: d.id, businessName: d.businessName, gstin: d.gstin, pricingGroupId: d.pricingGroupId, discountPct: d.discountPct?.toString() ?? null, creditEnabled: d.creditEnabled, creditLimit: d.creditLimit?.toString() ?? null, approved: !!d.approvedAt } : null };
}
/** A buyer may see/use wholesale prices only when they hold the DISTRIBUTOR role AND an approved profile. */
export const isApprovedDistributor = (u: SessionUser | null): u is SessionUser => !!u && u.role === "DISTRIBUTOR" && !!u.distributor?.approved;
