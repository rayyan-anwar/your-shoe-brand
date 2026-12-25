import { z } from "zod";
import { authed } from "@/lib/http";
import { bookShiprocketShipment } from "@/lib/services/shipping";

const schema = z.object({
  pickupGroupKey: z.string().min(1).max(100),
  weight: z.coerce.number().positive().max(100),
  length: z.coerce.number().positive().max(300),
  breadth: z.coerce.number().positive().max(300),
  height: z.coerce.number().positive().max(300),
});
export const POST = authed("admin:orders", { limit: { name: "shipment-booking", max: 10, windowMs: 60_000 } }, async (c) => {
  const input = schema.parse(await c.json());
  return bookShiprocketShipment(c.params.id, input.pickupGroupKey, { weight: input.weight, length: input.length, breadth: input.breadth, height: input.height });
});
