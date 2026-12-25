ALTER TABLE "Shipment" ADD COLUMN "pickupGroupKey" TEXT;
UPDATE "Shipment" SET "pickupGroupKey" = 'LEGACY-' || "id";
ALTER TABLE "Shipment" ALTER COLUMN "pickupGroupKey" SET DEFAULT 'VAYRO';
ALTER TABLE "Shipment" ALTER COLUMN "pickupGroupKey" SET NOT NULL;
ALTER TABLE "Shipment" ADD COLUMN "pickupOwnerName" TEXT;
CREATE UNIQUE INDEX "Shipment_orderId_pickupGroupKey_key" ON "Shipment"("orderId","pickupGroupKey");
