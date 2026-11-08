import type { Prisma } from "@prisma/client";
import { asJson, db, type Tx } from "../db";
import { pad } from "../format";

export async function nextSeq(tx: Tx, key: string) {
  return (await tx.counter.upsert({ where: { key }, create: { key, value: 1 }, update: { value: { increment: 1 } } })).value;
}
export async function audit(tx: Tx | typeof db, actorId: string | null, action: string, entityType: string, entityId?: string | null, metadata?: unknown) {
  await tx.auditLog.create({ data: { actorId, action, entityType, entityId: entityId ?? null, metadata: metadata === undefined ? undefined : asJson(metadata) } });
}
export type BusinessCfg = { legalName: string; address: string; gstin: string | null; stateCode: string | null; email: string | null; phone: string | null; invoiceDraft: boolean };
export type ShippingCfgS = { flat: string; freeAbove: string | null; gstRate: string };
export type PaymentsCfg = { razorpay: boolean; bankTransfer: boolean; cod: boolean; creditTerms: boolean };
export const DEFAULTS = {
  business: { legalName: "", address: "", gstin: null, stateCode: null, email: null, phone: null, invoiceDraft: true } as BusinessCfg,
  shipping: { flat: "0.00", freeAbove: null, gstRate: "18" } as ShippingCfgS,
  payments: { razorpay: false, bankTransfer: true, cod: false, creditTerms: false } as PaymentsCfg,
};
export async function getSetting<K extends keyof typeof DEFAULTS>(c: Pick<Tx, "businessSetting">, key: K): Promise<(typeof DEFAULTS)[K]> {
  const r = await c.businessSetting.findUnique({ where: { key } });
  return { ...DEFAULTS[key], ...((r?.value as object) ?? {}) } as (typeof DEFAULTS)[K];
}
export const fmtAddress = (a: Prisma.JsonValue) => { const x = a as Record<string, string>; return [x.name, x.line1, x.line2, x.city, `${x.state ?? ""} ${x.pin ?? ""}`.trim()].filter(Boolean).join(", "); };
export const number = (prefix: string, year: number | string, n: number) => `${prefix}-${year}-${pad(n)}`;
import { revalidatePath } from "next/cache";
/** Refreshes cached public pages; harmless outside a request (tests, scripts). */
export function safeRevalidate(...paths: string[]) { for (const p of paths) { try { revalidatePath(p); } catch { /* not in a request scope */ } } }
