import { z } from "zod";
import { db } from "../db";
import { HttpError } from "../http";
import { LEGAL, LEGAL_SLUGS, type LegalPage } from "../legal-defaults";
import { audit } from "./common";
export const contentSchema = z.object({ title: z.string().trim().min(2).max(120), body: z.string().trim().min(10).max(30000), isDraft: z.boolean(), seoTitle: z.string().trim().max(70).optional(), seoDescription: z.string().trim().max(170).optional() });
/** Edited text from the database, else the built-in draft. A DB outage never breaks a legal page. */
export async function getContent(slug: string): Promise<LegalPage & { isDraft: boolean; custom: boolean }> {
  const d = LEGAL[slug]; if (!d) throw new HttpError(404, "Not found.", "NOT_FOUND");
  try { const r = await db.contentPage.findUnique({ where: { slug } }); if (r) return { title: r.title, body: r.body, description: r.seoDescription ?? d.description, isDraft: r.isDraft, custom: true }; } catch { /* fall back to the default text */ }
  return { ...d, isDraft: true, custom: false };
}
export const listContent = async () => { const rows = await db.contentPage.findMany({ select: { slug: true, isDraft: true, updatedAt: true } }); return LEGAL_SLUGS.map((slug) => ({ slug, title: LEGAL[slug].title, custom: rows.find((r) => r.slug === slug) ?? null })); };
export async function saveContent(actorId: string, slug: string, i: z.infer<typeof contentSchema>) {
  if (!LEGAL[slug]) throw new HttpError(404, "Not found.", "NOT_FOUND");
  await db.contentPage.upsert({ where: { slug }, create: { slug, ...i }, update: i }); await audit(db, actorId, "content.save", "content", slug, { isDraft: i.isDraft });
  return { ok: true };
}
