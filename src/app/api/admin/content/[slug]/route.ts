import { authed } from "@/lib/http";
import { contentSchema, saveContent } from "@/lib/services/content";
import { safeRevalidate } from "@/lib/services/common";
export const PUT = authed("admin:settings", {}, async (c) => { const r = await saveContent(c.user.id, c.params.slug, contentSchema.parse(await c.json())); safeRevalidate(`/${c.params.slug}`, "/sitemap.xml"); return r; });
