import { authed } from "@/lib/http";
import { z } from "zod";
import { db } from "@/lib/db";
const input = z.object({ enabled: z.boolean(), trustLevel: z.enum(["UNVERIFIED","VERIFIED","PARTNER"]), permittedUse: z.enum(["METADATA_ONLY","LICENSED_IMAGES","FEED_IMPORT"]) });
export const PATCH = authed("admin:catalogue", {}, async (c) => {
  const body = input.parse(await c.json());
  const source = await db.brandSource.update({ where: { id: c.params.id }, data: body });
  await db.auditLog.create({ data: { actorId: c.user.id, action: "brand_discovery.source.configure", entityType: "BrandSource", entityId: source.id, metadata: body } });
  return { id: source.id, enabled: source.enabled, trustLevel: source.trustLevel, permittedUse: source.permittedUse };
});
