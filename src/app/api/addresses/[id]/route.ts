import { z } from "zod";
import { authed, HttpError } from "@/lib/http";
import { db } from "@/lib/db";
import { addressSchema } from "@/lib/validation";

const patchSchema = addressSchema.partial().extend({
  label: z.string().trim().min(2).max(40).optional(),
  isDefault: z.boolean().optional(),
});

export const PATCH = authed(true, {}, async ({ user, params, json }) => {
  const input = patchSchema.parse(await json());
  const existing = await db.address.findFirst({ where: { id: params.id, userId: user.id }, select: { id: true } });
  if (!existing) throw new HttpError(404, "Address not found.", "NOT_FOUND");
  return db.$transaction(async (tx) => {
    if (input.isDefault) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    return tx.address.update({ where: { id: existing.id }, data: input });
  });
});

export const DELETE = authed(true, {}, async ({ user, params }) => {
  const existing = await db.address.findFirst({ where: { id: params.id, userId: user.id }, select: { id: true, isDefault: true } });
  if (!existing) throw new HttpError(404, "Address not found.", "NOT_FOUND");
  await db.address.delete({ where: { id: existing.id } });
  if (existing.isDefault) {
    const next = await db.address.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { id: true } });
    if (next) await db.address.update({ where: { id: next.id }, data: { isDefault: true } });
  }
  return { ok: true };
});
