import { db } from "../db";
import { HttpError } from "../http";
import type { SessionUser } from "../auth/session";
import { audit } from "./common";

export async function acceptSellerOrder(user: SessionUser, sellerOrderId: string) {
  return db.$transaction(async (tx) => {
    const sellerOrder = await tx.sellerOrder.findFirst({
      where: { id: sellerOrderId, seller: { ownerUserId: user.id, status: "APPROVED" } },
      select: { id: true, status: true, order: { select: { orderNumber: true } } },
    });
    if (!sellerOrder) throw new HttpError(404, "Seller order not found for this approved seller account.", "SELLER_ORDER_NOT_FOUND");
    if (sellerOrder.status !== "PENDING") throw new HttpError(409, "Only pending seller orders can be accepted.", "SELLER_ORDER_NOT_PENDING");
    const updated = await tx.sellerOrder.update({ where: { id: sellerOrder.id }, data: { status: "ACCEPTED", acceptedAt: new Date() }, select: { id: true, status: true, acceptedAt: true } });
    await audit(tx, user.id, "seller.order_accepted", "sellerOrder", sellerOrder.id, { orderNumber: sellerOrder.order.orderNumber });
    return updated;
  }, { isolationLevel: "Serializable" });
}
