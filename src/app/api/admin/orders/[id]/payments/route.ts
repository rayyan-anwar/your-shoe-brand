import { api, authed, HttpError } from "@/lib/http"; import { offlinePaymentSchema } from "@/lib/validation"; import { recordOfflinePayment } from "@/lib/services/payments";
export const POST = authed("admin:payments", {}, async (c) => recordOfflinePayment(c.user.id, c.params.id, offlinePaymentSchema.parse(await c.json())));
