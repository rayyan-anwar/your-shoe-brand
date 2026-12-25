ALTER TABLE "Shipment"
  ADD COLUMN "pickupGroupKey" TEXT NOT NULL DEFAULT 'VAYRO',
  ADD COLUMN "pickupOwnerName" TEXT;
CREATE UNIQUE INDEX "Shipment_orderId_pickupGroupKey_key" ON "Shipment"("orderId","pickupGroupKey");
