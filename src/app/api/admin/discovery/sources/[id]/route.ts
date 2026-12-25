import { authed } from "@/lib/http";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";
const input = z.object({ enabled: z.boolean(), trustLevel: z.enum(["UNVERIFIED","VERIFIED","PARTNER"]), permittedUse: z.enum(["METADATA_ONLY","LICENSED_IMAGES","FEED_IMPORT"]), termsUrl: z.string().url().max(2048).optional().or(z.literal("")) }).superRefine((v, ctx) => { if (v.enabled && v.trustLevel === "UNVERIFIED") ctx.addIssue({ code: "custom", path: ["trustLevel"], message: "Verify the source before enabling it." }); if (v.permittedUse !== "METADATA_ONLY" && v.trustLevel !== "PARTNER") ctx.addIssue({ code: "custom", path: ["trustLevel"], message: "Licensed image/feed use requires partner verification." }); });
export const PATCH = authed("admin:catalogue", {}, async (c) => {
  const body = input.parse(await c.json());
  const current = await db.brandSource.findUniqueOrThrow({ where: { id: c.params.id } });
  const termsUrl = body.termsUrl || current.termsUrl;
  if (body.permittedUse !== "METADATA_ONLY" && !termsUrl) throw new HttpError(422, "Add the source terms/licence URL before enabling licensed content use.", "MISSING_RIGHTS_EVIDENCE");
  const source = await db.brandSource.update({ where: { id: c.params.id }, data: { enabled: body.enabled, trustLevel: body.trustLevel, permittedUse: body.permittedUse, termsUrl } });
  await db.auditLog.create({ data: { actorId: c.user.id, action: "brand_discovery.source.configure", entityType: "BrandSource", entityId: source.id, metadata: body } });
  return { id: source.id, enabled: source.enabled, trustLevel: source.trustLevel, permittedUse: source.permittedUse };
});
