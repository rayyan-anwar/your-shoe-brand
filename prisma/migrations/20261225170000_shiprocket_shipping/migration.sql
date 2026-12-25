-- Shiprocket shipment booking and tracking metadata. Credentials remain in server environment only.
ALTER TABLE "Shipment"
  ADD COLUMN "provider" TEXT,
  ADD COLUMN "providerOrderId" TEXT,
  ADD COLUMN "providerShipmentId" TEXT,
  ADD COLUMN "awbCode" TEXT,
  ADD COLUMN "courierId" INTEGER,
  ADD COLUMN "pickupLocation" TEXT,
  ADD COLUMN "labelUrl" TEXT,
  ADD COLUMN "shippingCharge" DECIMAL(12,2),
  ADD COLUMN "shipmentStatus" TEXT;
CREATE UNIQUE INDEX "Shipment_providerShipmentId_key" ON "Shipment"("providerShipmentId");
CREATE UNIQUE INDEX "Shipment_awbCode_key" ON "Shipment"("awbCode");
CREATE INDEX "Shipment_orderId_provider_idx" ON "Shipment"("orderId","provider");
