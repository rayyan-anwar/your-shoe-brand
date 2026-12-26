import { authed } from "@/lib/http";
import { db } from "@/lib/db";
import { registerSource, sourceInput } from "@/lib/services/brand-discovery";
export const GET = authed("admin:catalogue", {}, async () => db.brandSource.findMany({ orderBy: { createdAt: "desc" }, select: { id:true,name:true,sourceType:true,baseUrl:true,countryCode:true,enabled:true,trustLevel:true,permittedUse:true,lastCheckedAt:true,lastSuccessAt:true,failureCount:true,createdAt:true } }));
export const POST = authed("admin:catalogue", { limit: { name: "discovery-source-create", max: 10, windowMs: 60_000 } }, async (c) => registerSource(sourceInput.parse(await c.json()), c.user.id));
