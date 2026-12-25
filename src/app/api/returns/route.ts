import { api, authed } from "@/lib/http";
import { returnRequestSchema } from "@/lib/validation";
import { listOwnReturns, requestReturn } from "@/lib/services/returns";

export const GET = authed(true, {}, async (c) => listOwnReturns(c.user));
export const POST = authed(true, {}, async (c) => requestReturn(c.user, returnRequestSchema.parse(await c.json())));
