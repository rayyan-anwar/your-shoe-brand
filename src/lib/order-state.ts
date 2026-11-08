export type OrderStatus = "PENDING" | "CONFIRMED" | "PROCESSING" | "PACKED" | "SHIPPED" | "DELIVERED" | "CANCELLED";
const T: Record<OrderStatus, OrderStatus[]> = { PENDING: ["CONFIRMED", "CANCELLED"], CONFIRMED: ["PROCESSING", "CANCELLED"], PROCESSING: ["PACKED", "CANCELLED"], PACKED: ["SHIPPED", "CANCELLED"], SHIPPED: ["DELIVERED"], DELIVERED: [], CANCELLED: [] };
export const canTransition = (from: OrderStatus, to: OrderStatus) => T[from].includes(to);
/** Buyers may cancel only an unconfirmed, unpaid order; anything else needs staff (refunds are manual). */
export const buyerCanCancel = (status: OrderStatus, paymentStatus: string) => status === "PENDING" && paymentStatus !== "PAID" && paymentStatus !== "PENDING";

export const nextStatuses = (s: OrderStatus): OrderStatus[] => T[s];
