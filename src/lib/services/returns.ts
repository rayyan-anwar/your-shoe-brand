import { randomBytes } from "node:crypto";
import { db } from "../db";
import { HttpError } from "../http";
import type { SessionUser } from "../auth/session";
import { audit } from "./common";
import type { returnRequestSchema } from "../validation";

export async function listOwnReturns(user: SessionUser) {
  return db.returnRequest.findMany({
    where: { userId: user.id },
    orderBy: { requestedAt: "desc" },
    include: { order: { select: { orderNumber: true } }, orderItem: { select: { productName: true, sku: true, size: true, color: true } }, seller: { select: { displayName: true } } },
  });
}

export async function listReturnableItems(user: SessionUser) {
  const items = await db.orderItem.findMany({
    where: { order: { userId: user.id, status: "DELIVERED" } },
    orderBy: { order: { placedAt: "desc" } },
    include: { order: { select: { id: true, orderNumber: true } }, variant: { select: { product: { select: { sellerId: true } } } }, returns: { select: { qty: true, status: true } } },
  });
  return items.filter((item) => item.variant && item.variant.product.sellerId && item.qty > item.returns.filter((r) => !["REJECTED", "CLOSED"].includes(r.status)).reduce((n, r) => n + r.qty, 0))
    .map((item) => ({ value: item.id, label: item.order.orderNumber + " · " + item.productName + " · " + item.size + " / " + item.color }));
}

export async function requestReturn(user: SessionUser, input: import("zod").infer<typeof returnRequestSchema>) {
  return db.$transaction(async (tx) => {
    const item = await tx.orderItem.findFirst({
      where: { id: input.orderItemId, order: { userId: user.id, status: "DELIVERED" } },
      include: { order: { select: { id: true, orderNumber: true } }, variant: { select: { product: { select: { sellerId: true } } } }, returns: { select: { qty: true, status: true } } },
    });
    if (!item) throw new HttpError(404, "Delivered order item not found.", "RETURN_ITEM_NOT_FOUND");
    if (!item.variant) throw new HttpError(409, "This item no longer has a product variant. Contact support.", "RETURN_VARIANT_MISSING");
    const sellerId = item.variant.product.sellerId;
    if (!sellerId) throw new HttpError(409, "This item is not linked to a seller account. Contact support to arrange a return.", "RETURN_SELLER_MISSING");
    const alreadyRequested = item.returns.filter((r) => !["REJECTED", "CLOSED"].includes(r.status)).reduce((n, r) => n + r.qty, 0);
    if (input.qty > item.qty - alreadyRequested) throw new HttpError(422, "Return quantity exceeds the quantity still eligible for return.", "RETURN_QTY_EXCEEDED");
    const sellerOrder = await tx.sellerOrder.findFirst({ where: { orderId: item.orderId, sellerId }, select: { id: true } });
    const reference = "RET-" + randomBytes(5).toString("hex").toUpperCase();
    const result = await tx.returnRequest.create({ data: { reference, orderId: item.orderId, sellerId, sellerOrderId: sellerOrder?.id, orderItemId: item.id, userId: user.id, qty: input.qty, reason: input.reason, details: input.details } });
    await audit(tx, user.id, "return.requested", "return", result.id, { reference, orderNumber: item.order.orderNumber, qty: input.qty });
    return result;
  });
}
