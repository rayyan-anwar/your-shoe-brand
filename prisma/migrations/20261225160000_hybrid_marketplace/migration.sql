-- VAYRO hybrid marketplace foundation.
-- This migration adds seller ownership, per-seller fulfilment groups, returns/refunds and settlement ledger.
-- Existing products/orders remain intact; seller ownership must be assigned after legal seller verification.

CREATE TYPE "SellerType" AS ENUM ('FIRST_PARTY', 'THIRD_PARTY');
CREATE TYPE "SellerStatus" AS ENUM ('PENDING', 'NEEDS_INFO', 'APPROVED', 'REJECTED', 'SUSPENDED');
CREATE TYPE "SellerOrderStatus" AS ENUM ('PENDING', 'ACCEPTED', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED');
CREATE TYPE "ReturnStatus" AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED', 'PICKUP_SCHEDULED', 'RECEIVED', 'REFUND_PENDING', 'REFUNDED', 'CLOSED');
CREATE TYPE "SettlementStatus" AS ENUM ('PENDING', 'ON_HOLD', 'PROCESSING', 'PAID', 'FAILED');
CREATE TYPE "RefundStatus" AS ENUM ('PENDING', 'PROCESSED', 'FAILED');

CREATE TABLE "Seller" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "type" "SellerType" NOT NULL DEFAULT 'THIRD_PARTY',
  "status" "SellerStatus" NOT NULL DEFAULT 'PENDING',
  "legalName" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "gstin" TEXT,
  "pan" TEXT,
  "address" JSONB NOT NULL,
  "stateCode" TEXT,
  "bankAccountRef" TEXT,
  "ownerUserId" TEXT,
  "commissionBps" INTEGER NOT NULL DEFAULT 1000,
  "approvedAt" TIMESTAMP(3),
  "suspendedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Seller_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Seller_commission_bps_check" CHECK ("commissionBps" >= 0 AND "commissionBps" <= 10000)
);
CREATE UNIQUE INDEX "Seller_code_key" ON "Seller"("code");
CREATE UNIQUE INDEX "Seller_ownerUserId_key" ON "Seller"("ownerUserId");
CREATE INDEX "Seller_status_type_idx" ON "Seller"("status","type");
CREATE INDEX "Seller_email_idx" ON "Seller"("email");
ALTER TABLE "Seller" ADD CONSTRAINT "Seller_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Product" ADD COLUMN "sellerId" TEXT;
CREATE INDEX "Product_sellerId_status_idx" ON "Product"("sellerId","status");
ALTER TABLE "Product" ADD CONSTRAINT "Product_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "Seller"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "SellerOrder" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "sellerId" TEXT NOT NULL,
  "status" "SellerOrderStatus" NOT NULL DEFAULT 'PENDING',
  "subtotal" DECIMAL(12,2) NOT NULL,
  "taxTotal" DECIMAL(12,2) NOT NULL,
  "shippingTotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "commissionBps" INTEGER NOT NULL,
  "commissionTotal" DECIMAL(12,2) NOT NULL,
  "sellerPayable" DECIMAL(12,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "acceptedAt" TIMESTAMP(3),
  "shippedAt" TIMESTAMP(3),
  "deliveredAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SellerOrder_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SellerOrder_money_check" CHECK ("subtotal" >= 0 AND "taxTotal" >= 0 AND "shippingTotal" >= 0 AND "commissionTotal" >= 0 AND "sellerPayable" >= 0),
  CONSTRAINT "SellerOrder_commission_bps_check" CHECK ("commissionBps" >= 0 AND "commissionBps" <= 10000)
);
CREATE UNIQUE INDEX "SellerOrder_orderId_sellerId_key" ON "SellerOrder"("orderId","sellerId");
CREATE INDEX "SellerOrder_sellerId_status_createdAt_idx" ON "SellerOrder"("sellerId","status","createdAt");
ALTER TABLE "SellerOrder" ADD CONSTRAINT "SellerOrder_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SellerOrder" ADD CONSTRAINT "SellerOrder_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "Seller"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "OrderItem" ADD COLUMN "sellerOrderId" TEXT;
CREATE INDEX "OrderItem_sellerOrderId_idx" ON "OrderItem"("sellerOrderId");
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_sellerOrderId_fkey" FOREIGN KEY ("sellerOrderId") REFERENCES "SellerOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Shipment" ADD COLUMN "sellerOrderId" TEXT;
CREATE INDEX "Shipment_sellerOrderId_idx" ON "Shipment"("sellerOrderId");
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_sellerOrderId_fkey" FOREIGN KEY ("sellerOrderId") REFERENCES "SellerOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "ReturnRequest" (
  "id" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "sellerId" TEXT NOT NULL,
  "sellerOrderId" TEXT,
  "orderItemId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "qty" INTEGER NOT NULL,
  "reason" TEXT NOT NULL,
  "details" TEXT,
  "status" "ReturnStatus" NOT NULL DEFAULT 'REQUESTED',
  "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMP(3),
  CONSTRAINT "ReturnRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ReturnRequest_qty_check" CHECK ("qty" > 0)
);
CREATE UNIQUE INDEX "ReturnRequest_reference_key" ON "ReturnRequest"("reference");
CREATE INDEX "ReturnRequest_sellerId_status_requestedAt_idx" ON "ReturnRequest"("sellerId","status","requestedAt");
CREATE INDEX "ReturnRequest_userId_requestedAt_idx" ON "ReturnRequest"("userId","requestedAt");
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "Seller"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_sellerOrderId_fkey" FOREIGN KEY ("sellerOrderId") REFERENCES "SellerOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "OrderItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "Refund" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "paymentId" TEXT,
  "returnRequestId" TEXT,
  "amount" DECIMAL(12,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "status" "RefundStatus" NOT NULL DEFAULT 'PENDING',
  "providerRef" TEXT,
  "reason" TEXT NOT NULL,
  "processedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Refund_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Refund_amount_check" CHECK ("amount" > 0)
);
CREATE UNIQUE INDEX "Refund_returnRequestId_key" ON "Refund"("returnRequestId");
CREATE UNIQUE INDEX "Refund_providerRef_key" ON "Refund"("providerRef");
CREATE INDEX "Refund_orderId_status_idx" ON "Refund"("orderId","status");
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_returnRequestId_fkey" FOREIGN KEY ("returnRequestId") REFERENCES "ReturnRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "Settlement" (
  "id" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "sellerId" TEXT NOT NULL,
  "status" "SettlementStatus" NOT NULL DEFAULT 'PENDING',
  "grossAmount" DECIMAL(12,2) NOT NULL,
  "commission" DECIMAL(12,2) NOT NULL,
  "refundAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "reserveAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "netAmount" DECIMAL(12,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "periodStart" TIMESTAMP(3) NOT NULL,
  "periodEnd" TIMESTAMP(3) NOT NULL,
  "providerRef" TEXT,
  "failureReason" TEXT,
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Settlement_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Settlement_amounts_check" CHECK ("grossAmount" >= 0 AND "commission" >= 0 AND "refundAmount" >= 0 AND "reserveAmount" >= 0 AND "netAmount" >= 0),
  CONSTRAINT "Settlement_period_check" CHECK ("periodEnd" >= "periodStart")
);
CREATE UNIQUE INDEX "Settlement_reference_key" ON "Settlement"("reference");
CREATE INDEX "Settlement_sellerId_status_createdAt_idx" ON "Settlement"("sellerId","status","createdAt");
ALTER TABLE "Settlement" ADD CONSTRAINT "Settlement_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "Seller"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "SettlementLine" (
  "id" TEXT NOT NULL,
  "settlementId" TEXT NOT NULL,
  "sellerOrderId" TEXT NOT NULL,
  "grossAmount" DECIMAL(12,2) NOT NULL,
  "commission" DECIMAL(12,2) NOT NULL,
  "refundAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "netAmount" DECIMAL(12,2) NOT NULL,
  CONSTRAINT "SettlementLine_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SettlementLine_amounts_check" CHECK ("grossAmount" >= 0 AND "commission" >= 0 AND "refundAmount" >= 0 AND "netAmount" >= 0)
);
CREATE UNIQUE INDEX "SettlementLine_settlementId_sellerOrderId_key" ON "SettlementLine"("settlementId","sellerOrderId");
CREATE INDEX "SettlementLine_sellerOrderId_idx" ON "SettlementLine"("sellerOrderId");
ALTER TABLE "SettlementLine" ADD CONSTRAINT "SettlementLine_settlementId_fkey" FOREIGN KEY ("settlementId") REFERENCES "Settlement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SettlementLine" ADD CONSTRAINT "SettlementLine_sellerOrderId_fkey" FOREIGN KEY ("sellerOrderId") REFERENCES "SellerOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
