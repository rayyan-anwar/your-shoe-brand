import { notFound, redirect } from "next/navigation";
import { getCurrentUser, isApprovedDistributor, type SessionUser } from "./session";
import { can, type Perm } from "../rbac";
/** Server-component guards. The server is the authority: hiding a link is cosmetic, these calls are the check. */
export async function requireUser(next: string): Promise<SessionUser> {
  const u = await getCurrentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}
export async function requirePerm(perm: Perm, next: string) {
  const u = await requireUser(next);
  if (!can(u.role, perm)) notFound();
  return u;
}
export async function requireBuyer(next: string) {
  const u = await requirePerm("order:place", next);
  if (!isApprovedDistributor(u)) redirect("/dashboard");
  return u;
}
import { HttpError } from "../http";
import { isStaff } from "../rbac";
export async function requireStaff(next: string) { const u = await requireUser(next); if (!isStaff(u.role)) notFound(); return u; }
/** Turns a service's 404 into a real HTTP 404 page. */
export async function or404<T>(p: Promise<T>): Promise<T> { try { return await p; } catch (e) { if (e instanceof HttpError && e.status === 404) notFound(); throw e; } }
