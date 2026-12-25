import { authed } from "@/lib/http";
import { z } from "zod";
import { runDiscovery } from "@/lib/services/brand-discovery";
const input = z.object({ sourceId: z.string().optional() });
export const POST = authed("admin:catalogue", { limit: { name: "discovery-manual-run", max: 3, windowMs: 60_000 } }, async (c) => runDiscovery(input.parse(await c.json()).sourceId));
