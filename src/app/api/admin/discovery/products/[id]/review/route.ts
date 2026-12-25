import { authed } from "@/lib/http";
import { z } from "zod";
import { db } from "@/lib/db";
const input = z.object({ status: z.enum(["VERIFIED","NEEDS_REVIEW","REJECTED"]), imageLicense: z.enum(["UNKNOWN","METADATA_ONLY","LICENSED","PARTNER_FEED","PUBLIC_DOMAIN"]).optional(), imageRightsUrl: z.string().url().max(2048).optional().or(z.literal("")), reviewNotes: z.string().trim().max(1000).optional() }).superRefine((v, ctx) => { if ((v.imageLicense === "LICENSED" || v.imageLicense === "PARTNER_FEED") && !v.imageRightsUrl) ctx.addIssue({ code: "custom", path: ["imageRightsUrl"], message: "Provide a verifiable licence or partner-feed evidence URL." }); });
export const POST = authed("admin:catalogue", {}, async (c) => {
  const body = input.parse(await c.json());
  const row = await db.productDiscoveryCandidate.update({ where: { id: c.params.id }, data: { status: body.status, imageLicense: body.imageLicense, imageRightsUrl: body.imageRightsUrl || undefined, reviewNotes: body.reviewNotes, reviewedAt: new Date(), reviewedById: c.user.id } });
  await db.auditLog.create({ data: { actorId: c.user.id, action: "brand_discovery.product.review", entityType: "ProductDiscoveryCandidate", entityId: row.id, metadata: { status: body.status, imageLicense: row.imageLicense } } });
  return { id: row.id, status: row.status };
});
