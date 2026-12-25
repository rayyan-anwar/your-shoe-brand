import { authed } from "@/lib/http";
import { z } from "zod";
import { db } from "@/lib/db";
const input = z.object({ status: z.enum(["VERIFIED","NEEDS_REVIEW","REJECTED"]), reviewNotes: z.string().trim().max(1000).optional() });
export const POST = authed("admin:catalogue", {}, async (c) => {
  const body = input.parse(await c.json());
  const row = await db.brandDiscoveryCandidate.update({ where: { id: c.params.id }, data: { status: body.status, reviewNotes: body.reviewNotes, reviewedAt: new Date(), reviewedById: c.user.id } });
  await db.auditLog.create({ data: { actorId: c.user.id, action: "brand_discovery.brand.review", entityType: "BrandDiscoveryCandidate", entityId: row.id, metadata: { status: body.status } } });
  return { id: row.id, status: row.status };
});
