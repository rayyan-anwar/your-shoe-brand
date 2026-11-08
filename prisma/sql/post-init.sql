-- Append to the first migration (prisma/migrations/<ts>_init/migration.sql) before applying it. Prisma cannot express these.
ALTER TABLE "ProductVariant" ADD CONSTRAINT "stock_non_negative" CHECK ("onHand" >= 0 AND "reserved" >= 0 AND "reserved" <= "onHand");
ALTER TABLE "PriceTier" ADD CONSTRAINT "tier_sane" CHECK ("minQty" >= 1 AND ("maxQty" IS NULL OR "maxQty" >= "minQty") AND "unitPrice" > 0);
CREATE UNIQUE INDEX "PriceTier_default_min_uq" ON "PriceTier" ("productId", "minQty") WHERE "groupId" IS NULL;
CREATE UNIQUE INDEX "PriceTier_group_min_uq" ON "PriceTier" ("productId", "groupId", "minQty") WHERE "groupId" IS NOT NULL;
CREATE UNIQUE INDEX "Application_open_email_uq" ON "DistributorApplication" (lower("email")) WHERE "status" IN ('PENDING','UNDER_REVIEW','INFO_REQUIRED');
ALTER TABLE "Order" ADD CONSTRAINT "order_totals_sane" CHECK ("grandTotal" >= 0 AND "subtotal" >= 0);
ALTER TABLE "OrderItem" ADD CONSTRAINT "order_item_qty" CHECK ("qty" > 0);
