import { z } from "zod";
export const GSTIN_RE = /^(0[1-9]|[12][0-9]|3[0-8])[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const normaliseMobile = (s: string) => s.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");
export const gstin = z.string().trim().transform((s) => s.toUpperCase()).refine((s) => GSTIN_RE.test(s), "Enter a valid 15-character GSTIN");
export const mobile = z.string().trim().transform(normaliseMobile).refine((s) => /^[6-9]\d{9}$/.test(s), "Enter a valid 10-digit Indian mobile number");
export const pin = z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code");
export const email = z.string().trim().toLowerCase().max(254).email("Enter a valid email address");
export const password = z.string().min(10, "Use at least 10 characters").max(128);
const txt = (max = 200, min = 1) => z.string().trim().min(min, "Required").max(max);
const opt = <T extends z.ZodTypeAny>(s: T) => z.preprocess((v) => (v === "" || v === null ? undefined : v), s.optional());

export const registerSchema = z.object({ email, name: txt(120, 2), password, phone: opt(mobile) });
export const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
export const resetSchema = z.object({ token: z.string().min(20).max(200), password });
export const setupAdminSchema = z.object({ setupToken: z.string().min(16).max(200), email, name: txt(120, 2), password });

export const applicationSchema = z.object({
  fullName: txt(120, 2), businessName: txt(160, 2), email, mobile, whatsapp: opt(mobile),
  state: txt(60), city: txt(80), address: txt(300, 5), pin,
  businessType: z.enum(["Distributor", "Wholesaler", "Retailer", "Shop owner", "Other"]),
  gstin: opt(gstin), yearsInBusiness: opt(z.coerce.number().int().min(0).max(100)),
  monthlyVolume: opt(txt(60)), categories: z.array(txt(60)).max(20).default([]), notes: opt(txt(1000)),
});
export const applicationStatusSchema = z.object({ reference: txt(30), email });
export const reviewSchema = z.object({
  action: z.enum(["under_review", "approve", "reject", "request_info"]),
  pricingGroupId: opt(z.string().min(1)), message: opt(txt(1000)),
});
export const distributorUpdateSchema = z.object({
  pricingGroupId: z.string().min(1).nullable().optional(), discountPct: z.string().regex(/^\d{1,2}(\.\d{1,2})?$/).nullable().optional(),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(), creditEnabled: z.boolean().optional(),
  creditLimit: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/).nullable().optional(),
});
export const tierSchema = z.object({ minQty: z.number().int().min(1), maxQty: z.number().int().min(1).nullable(), unitPrice: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/, "Use up to 2 decimal places") });
export const tiersBody = z.object({ groupId: z.string().min(1).nullable().default(null), tiers: z.array(tierSchema).min(1).max(12) });
export const categorySchema = z.object({ name: txt(80), slug: opt(txt(80)), description: opt(txt(500)), parentId: opt(z.string()), seoTitle: opt(txt(70)), seoDescription: opt(txt(170)) });
export const productSchema = z.object({
  sku: z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9._-]+$/, "Letters, numbers, . _ - only"),
  name: txt(160, 2), description: txt(5000, 5), categoryId: z.string().min(1),
  brand: opt(txt(80)), material: opt(txt(80)), soleMaterial: opt(txt(80)), productType: opt(txt(80)), countryOfOrigin: opt(txt(60)),
  moq: z.number().int().min(1).max(100000), packQty: z.number().int().min(1).max(1000).default(1),
  srp: opt(z.string().regex(/^\d{1,8}(\.\d{1,2})?$/)), gstRate: z.string().regex(/^\d{1,2}(\.\d{1,2})?$/), hsnCode: opt(txt(10)),
  dispatchDays: opt(z.number().int().min(0).max(365)), specs: z.record(z.string(), z.string()).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"), seoTitle: opt(txt(70)), seoDescription: opt(txt(170)),
  variants: z.array(z.object({ size: txt(10), color: txt(40), onHand: z.number().int().min(0).max(1000000).default(0) })).min(1).max(300),
  tiers: z.array(tierSchema).default([]),
});
export const productPatchSchema = productSchema.omit({ sku: true, variants: true, tiers: true }).partial();
// Sellers may submit product details but cannot set publication status themselves.
export const sellerProductSchema = productSchema.omit({ status: true });
export const stockSchema = z.object({ delta: z.number().int().min(-1000000).max(1000000).refine((n) => n !== 0, "Delta cannot be zero"), reason: z.enum(["RECEIPT", "ADJUSTMENT", "RETURN"]), note: opt(txt(300)) });
const ref = { variantId: z.string().min(1).optional(), variantSku: z.string().trim().min(1).max(80).optional() };
const oneRef = (v: { variantId?: string; variantSku?: string }) => !!v.variantId !== !!v.variantSku;
export const cartItemSchema = z.object({ ...ref, qty: z.number().int().min(0).max(100000) }).refine(oneRef, "Provide variantId or variantSku");
export const addressSchema = z.object({ name: txt(120, 2), line1: txt(200, 3), line2: opt(txt(200)), city: txt(80), state: txt(60), pin, phone: opt(mobile) });
export const checkoutSchema = z.object({
  paymentMethod: z.enum(["RAZORPAY", "BANK_TRANSFER", "COD", "CREDIT_TERMS"]),
  shippingAddress: addressSchema, billingAddress: addressSchema.optional(), gstin: opt(gstin),
  couponCode: opt(txt(40)), notes: opt(txt(1000)),
});
export const quoteRequestSchema = z.object({ items: z.array(z.object({ ...ref, qty: z.number().int().min(1).max(100000) }).refine(oneRef, "Provide variantId or variantSku")).min(1).max(100), note: opt(txt(1000)) });
export const changePasswordSchema = z.object({ current: z.string().min(1).max(128), password });
export const savedSchema = z.object({ productId: z.string().min(1), saved: z.boolean() });
export const quoteSetSchema = z.object({ validUntil: z.coerce.date(), adminNote: opt(txt(1000)), items: z.array(z.object({ itemId: z.string().min(1), quotedPrice: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/) })).min(1) });
export const statusChangeSchema = z.object({ to: z.enum(["CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"]), note: opt(txt(500)), shipment: z.object({ carrier: txt(80), trackingNumber: opt(txt(80)), trackingUrl: opt(z.string().url().max(300).refine((u) => /^https?:\/\//i.test(u), "Use an http(s) link")) }).optional() });
export const offlinePaymentSchema = z.object({ method: z.enum(["BANK_TRANSFER", "MANUAL", "COD"]), amount: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/), reference: opt(txt(100)) });
export const razorpayVerifySchema = z.object({ razorpay_order_id: z.string().min(5).max(64), razorpay_payment_id: z.string().min(5).max(64), razorpay_signature: z.string().length(64) });

export const ENQUIRY_TYPES = ["Distributor Registration", "Wholesale Pricing", "Bulk Order", "Product Availability", "Existing Order", "Custom Shoe Order", "Customer Support", "General Business Enquiry", "Brand Partnership"] as const;
export const contactSchema = z.object({
  fullName: txt(120, 2), businessName: opt(txt(160)), email, phone: mobile, state: opt(txt(60)), city: opt(txt(80)),
  type: z.enum(ENQUIRY_TYPES), estQuantity: opt(z.coerce.number().int().min(1).max(10000000)), subject: txt(160, 3), message: txt(3000, 10),
  website: z.string().max(200).optional(), // honeypot: real visitors never see or fill this
});
export const enquiryStatusSchema = z.object({ status: z.enum(["NEW", "IN_PROGRESS", "RESOLVED", "SPAM"]) });

export const docUploadSchema = z.object({ reference: txt(30), email });


export const returnRequestSchema = z.object({
  orderItemId: z.string().min(1),
  qty: z.number().int().min(1).max(1000),
  reason: txt(80, 3),
  details: opt(txt(1000)),
});


export const sellerApplicationSchema = z.object({
  legalName: txt(160, 2),
  displayName: txt(100, 2),
  phone: mobile,
  gstin: opt(gstin),
  pan: opt(z.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, "Enter a valid PAN").optional()),
  addressLine1: txt(200, 5),
  addressLine2: opt(txt(200)),
  city: txt(80, 2),
  state: txt(60, 2),
  pin,
});

export const sellerReviewSchema = z.object({
  status: z.enum(["NEEDS_INFO", "APPROVED", "REJECTED"]),
  commissionBps: z.number().int().min(0).max(5000),
  reviewNote: opt(txt(1000)),
});
