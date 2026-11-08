import { mimeFor, storage } from "@/lib/storage";
// Public, immutable product images only. Files are content-hashed, so they can be cached forever. Private files (originals, documents) are never served here.
export async function GET(_req: Request, ctx: { params: Promise<{ key: string[] }> }) {
  const key = (await ctx.params).key.join("/");
  if (!/^products\/[\w-]+\/[0-9a-f]{16}-(\d+\.(webp|avif)|fb\.jpg)$/.test(key)) return new Response("Not found", { status: 404 });
  const data = await storage.get(key); if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), { headers: { "Content-Type": mimeFor(key), "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
}
