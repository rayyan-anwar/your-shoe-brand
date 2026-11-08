import { api } from "@/lib/http";
import { contactSchema } from "@/lib/validation";
import { submitEnquiry } from "@/lib/services/enquiries";
export const POST = api({ limit: { name: "contact", max: 5, windowMs: 3600_000 } }, async (c) => Response.json(await submitEnquiry(contactSchema.parse(await c.json()), c.ip), { status: 201 }));
