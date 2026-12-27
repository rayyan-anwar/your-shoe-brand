import { z } from "zod";
import { authed } from "@/lib/http";
import { db } from "@/lib/db";
import { addressSchema } from "@/lib/validation";

const schema = addressSchema.extend({
  label: z.string().trim().min(2).max(40).default("Home"),
  isDefault: z.boolean().default(false),
});

export const GET = authed(true, {}, async ({ user }) =>
  db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] })
);

export const POST = authed(true, {}, async ({ user, json }) => {
  const input = schema.parse(await json());
  const count = await db.address.count({ where: { userId: user.id } });
  const makeDefault = input.isDefault || count === 0;
  return db.$transaction(async (tx) => {
    if (makeDefault) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    return tx.address.create({
      data: {
        userId: user.id, type: "SHIPPING", label: input.label, name: input.name, phone: input.phone,
        line1: input.line1, line2: input.line2, city: input.city, state: input.state, pin: input.pin,
        isDefault: makeDefault,
      },
    });
  });
});
