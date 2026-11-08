import type { z } from "zod";
import { db } from "../db";
import { HttpError } from "../http";
import { hashPassword } from "../auth/password";
import { hashToken, newToken } from "../auth/token";
import type { applicationSchema, distributorUpdateSchema, reviewSchema } from "../validation";
import { audit, nextSeq } from "./common";
import { pad } from "../format";
import { notifyApplicationDecision, notifyApplicationReceived } from "./notify-events";

const OPEN = ["PENDING", "UNDER_REVIEW", "INFO_REQUIRED"] as const;

export async function submitApplication(i: z.infer<typeof applicationSchema>) {
  const dup = await db.distributorApplication.findFirst({ where: { status: { in: [...OPEN] }, OR: [{ email: i.email }, ...(i.gstin ? [{ gstin: i.gstin }] : [])] }, select: { id: true } });
  if (dup) throw new HttpError(409, "An application for this email address or GSTIN is already being processed. Please contact sales to update it.", "DUPLICATE_APPLICATION");
  if (await db.user.findFirst({ where: { email: i.email, role: "DISTRIBUTOR" }, select: { id: true } })) throw new HttpError(409, "This email already belongs to a distributor account. Please sign in.", "ALREADY_DISTRIBUTOR");
  const res = await db.$transaction(async (tx) => {
    const reference = `APP-${pad(await nextSeq(tx, "application"))}`;
    const a = await tx.distributorApplication.create({ data: { reference, ...i } }); // status defaults to PENDING: no privileges are granted
    return { reference, status: a.status, id: a.id };
  });
  notifyApplicationReceived(i.email, res.reference, i.fullName, i.businessName, res.id);
  return { reference: res.reference, status: res.status };
}
/** Applicants look up status with reference AND email, so references alone reveal nothing. */
export async function applicationStatus(reference: string, email: string) {
  const a = await db.distributorApplication.findFirst({ where: { reference, email }, select: { reference: true, status: true, publicMessage: true, createdAt: true, updatedAt: true } });
  if (!a) throw new HttpError(404, "No application matches that reference and email.", "NOT_FOUND");
  return a;
}
export const listApplications = (status: string | null, page: number) => db.distributorApplication.findMany({ where: status ? { status: status as never } : {}, orderBy: { createdAt: "desc" }, skip: (page - 1) * 25, take: 25 });

export async function reviewApplication(actorId: string, id: string, i: z.infer<typeof reviewSchema>) {
  let inviteToken: string | null = null; const ctx = { email: "", ref: "" };
  const result = await db.$transaction(async (tx) => {
    const a = await tx.distributorApplication.findUnique({ where: { id } });
    if (!a) throw new HttpError(404, "Application not found.", "NOT_FOUND");
    ctx.email = a.email; ctx.ref = a.reference;
    if (a.status === "APPROVED" || a.status === "REJECTED") throw new HttpError(409, `This application was already ${a.status.toLowerCase()}.`, "FINAL");
    const meta = { reviewedById: actorId, reviewedAt: new Date(), publicMessage: i.message ?? null };
    if (i.action === "under_review") await tx.distributorApplication.update({ where: { id }, data: { ...meta, status: "UNDER_REVIEW" } });
    else if (i.action === "request_info") {
      if (!i.message) throw new HttpError(422, "Tell the applicant what information is needed.", "MESSAGE_REQUIRED");
      await tx.distributorApplication.update({ where: { id }, data: { ...meta, status: "INFO_REQUIRED" } });
    } else if (i.action === "reject") await tx.distributorApplication.update({ where: { id }, data: { ...meta, status: "REJECTED" } });
    else {
      let user = await tx.user.findUnique({ where: { email: a.email } });
      if (user && user.role !== "BUSINESS_CUSTOMER" && user.role !== "DISTRIBUTOR") throw new HttpError(409, "That email belongs to a staff account.", "STAFF_EMAIL");
      if (!user) {
        inviteToken = newToken();
        user = await tx.user.create({ data: { email: a.email, name: a.fullName, phone: a.mobile, passwordHash: await hashPassword(newToken()), role: "DISTRIBUTOR", status: "ACTIVE" } });
        await tx.passwordResetToken.create({ data: { tokenHash: hashToken(inviteToken), userId: user.id, expiresAt: new Date(Date.now() + 72 * 3600_000) } });
      } else await tx.user.update({ where: { id: user.id }, data: { role: "DISTRIBUTOR", status: user.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE" } });
      const profile = { businessName: a.businessName, gstin: a.gstin, pricingGroupId: i.pricingGroupId ?? null, approvedAt: new Date(), approvedById: actorId };
      await tx.distributorProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, ...profile }, update: profile });
      await tx.distributorApplication.update({ where: { id }, data: { ...meta, status: "APPROVED", userId: user.id } });
    }
    await audit(tx, actorId, `application.${i.action}`, "application", id, { reference: a.reference, pricingGroupId: i.pricingGroupId });
    return { id, action: i.action };
  });
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  // The invite link is shown to the approving admin once and is never stored in plain text. Email delivery arrives in Stage 8.
  const setupLink = inviteToken ? `${site}/reset-password?token=${inviteToken}` : null;
  notifyApplicationDecision(i.action, ctx.email, ctx.ref, id, setupLink, i.message ?? null);
  return { ...result, setupLink };
}
export async function updateDistributor(actorId: string, userId: string, p: z.infer<typeof distributorUpdateSchema>) {
  return db.$transaction(async (tx) => {
    const prof = await tx.distributorProfile.findUnique({ where: { userId } });
    if (!prof) throw new HttpError(404, "Distributor not found.", "NOT_FOUND");
    if (p.creditEnabled && !(p.creditLimit ?? prof.creditLimit)) throw new HttpError(422, "Set a credit limit before enabling credit terms.", "CREDIT_LIMIT_REQUIRED");
    await tx.distributorProfile.update({ where: { userId }, data: { pricingGroupId: p.pricingGroupId, discountPct: p.discountPct, creditEnabled: p.creditEnabled, creditLimit: p.creditLimit } });
    if (p.status) { await tx.user.update({ where: { id: userId }, data: { status: p.status } }); if (p.status === "SUSPENDED") await tx.session.deleteMany({ where: { userId } }); }
    await audit(tx, actorId, "distributor.update", "user", userId, p);
    return { ok: true };
  });
}
export const listPricingGroups = () => db.pricingGroup.findMany({ orderBy: { name: "asc" } });
export const createPricingGroup = async (actorId: string, name: string, description?: string) => { const g = await db.pricingGroup.create({ data: { name, description } }); await audit(db, actorId, "pricing_group.create", "pricing_group", g.id); return g; };
