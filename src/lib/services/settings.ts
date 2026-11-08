import { z } from "zod";
import { asJson, db } from "../db";
import { HttpError } from "../http";
import { audit, DEFAULTS, getSetting, safeRevalidate } from "./common";
import { gstin } from "../validation";

const money = z.string().regex(/^\d{1,8}(\.\d{1,2})?$/);
export const settingSchemas = {
  business: z.object({ legalName: z.string().trim().min(2).max(160), address: z.string().trim().min(5).max(400), gstin: gstin.nullable().optional(), stateCode: z.string().regex(/^(0[1-9]|[12]\d|3[0-8])$/), email: z.string().email().nullable().optional(), phone: z.string().max(20).nullable().optional(), invoiceDraft: z.boolean().default(true) }),
  shipping: z.object({ flat: money, freeAbove: money.nullable(), gstRate: z.string().regex(/^\d{1,2}(\.\d{1,2})?$/) }),
  payments: z.object({ razorpay: z.boolean(), bankTransfer: z.boolean(), cod: z.boolean(), creditTerms: z.boolean() }),
} as const;
export type SettingKey = keyof typeof settingSchemas;
export const isSettingKey = (k: string): k is SettingKey => k in settingSchemas;
export const readSetting = <K extends SettingKey>(k: K) => getSetting(db, k);
export async function writeSetting(actorId: string, k: SettingKey, body: unknown) {
  const v = settingSchemas[k].parse(body);
  await db.businessSetting.upsert({ where: { key: k }, create: { key: k, value: asJson(v) }, update: { value: asJson(v) } });
  await audit(db, actorId, "settings.update", "setting", k, v); if (k === "business") safeRevalidate("/");
  return { ...DEFAULTS[k], ...v };
}
export const couponSchema = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/), type: z.enum(["PERCENT", "FIXED"]), value: money, minOrder: money.nullable().optional(), maxUses: z.number().int().min(1).nullable().optional(), startsAt: z.coerce.date().nullable().optional(), endsAt: z.coerce.date().nullable().optional() })
  .refine((c) => c.type !== "PERCENT" || Number(c.value) <= 100, "A percentage coupon cannot exceed 100.");
export async function createCoupon(actorId: string, i: z.infer<typeof couponSchema>) {
  const c = await db.coupon.create({ data: i }); await audit(db, actorId, "coupon.create", "coupon", c.id); return c;
}
export const listCoupons = () => db.coupon.findMany({ orderBy: { code: "asc" } });
export const requireBusiness = async (c: Parameters<typeof getSetting>[0]) => {
  const b = await getSetting(c, "business");
  if (!b.legalName || !b.address || !b.stateCode) throw new HttpError(409, "The seller business profile (legal name, address, state) must be configured first.", "BUSINESS_NOT_CONFIGURED");
  return b;
};
