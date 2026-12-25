import { db } from "../db";
import { HttpError } from "../http";
import type { SessionUser } from "../auth/session";
import type { sellerReviewSchema } from "../validation";
import type { z } from "zod";
import { audit } from "./common";

export async function reviewSeller(actor: SessionUser, sellerId: string, input: z.infer<typeof sellerReviewSchema>) {
  const current = await db.seller.findUnique({ where: { id: sellerId }, select: { id: true, status: true, code: true } });
  if (!current) throw new HttpError(404, "Seller application not found.", "SELLER_NOT_FOUND");
  if (current.status === "SUSPENDED") throw new HttpError(409, "Suspended seller profiles require a separate reinstatement process.", "SELLER_SUSPENDED");
  const updated = await db.seller.update({
    where: { id: sellerId },
    data: {
      status: input.status,
      commissionBps: input.commissionBps,
      ...(input.status === "APPROVED" ? { approvedAt: new Date(), suspendedAt: null } : {}),
    },
    select: { id: true, code: true, status: true, displayName: true, commissionBps: true },
  });
  await audit(db, actor.id, "seller.application_reviewed", "seller", sellerId, { status: input.status, commissionBps: input.commissionBps, reviewNote: input.reviewNote ?? null });
  return updated;
}
