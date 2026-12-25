import { runDiscovery } from "@/lib/services/brand-discovery";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET(req: Request) {
  const secret = process.env.BRAND_DISCOVERY_CRON_SECRET ?? process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "Cron is not configured." }, { status: 503 });
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) return Response.json({ error: "Unauthorized." }, { status: 401 });
  const result = await runDiscovery();
  return Response.json(result);
}
