import { randomBytes } from "node:crypto";
import { db } from "../db";
import { HttpError } from "../http";
import type { SessionUser } from "../auth/session";
import type { sellerApplicationSchema } from "../validation";
import type { z } from "zod";
import { audit } from "./common";

export async function applyAsSeller(user: SessionUser, input: z.infer<typeof sellerApplicationSchema>) {
  const existing = await db.seller.findUnique({ where: { ownerUserId: user.id }, select: { id: true, status: true } });
  if (existing) throw new HttpError(409, "A seller profile is already linked to this account. Contact support if you need to update or appeal it.", "SELLER_PROFILE_EXISTS");
  const seller = await db.seller.create({
    data: {
      code: "VYS-" + randomBytes(4).toString("hex").toUpperCase(),
      type: "THIRD_PARTY",
      status: "PENDING",
      legalName: input.legalName,
      displayName: input.displayName,
      email: user.email,
      phone: input.phone,
      gstin: input.gstin,
      pan: input.pan,
      address: { line1: input.addressLine1, line2: input.addressLine2 ?? null, city: input.city, state: input.state, pin: input.pin },
      ownerUserId: user.id,
    },
    select: { id: true, code: true, status: true, displayName: true },
  });
  await audit(db, user.id, "seller.application_submitted", "seller", seller.id, { code: seller.code });
  return seller;
}
