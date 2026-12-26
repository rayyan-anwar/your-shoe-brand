-- VAYRO automated brand and product discovery foundation.
CREATE TYPE "DiscoveryStatus" AS ENUM ('DISCOVERED','VERIFYING','VERIFIED','NEEDS_REVIEW','REJECTED','IMPORTED');
CREATE TYPE "DiscoveryRunStatus" AS ENUM ('RUNNING','SUCCEEDED','PARTIAL','FAILED');

CREATE TABLE "BrandSource" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "sourceType" TEXT NOT NULL,
  "baseUrl" TEXT NOT NULL,
  "countryCode" TEXT,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "trustLevel" TEXT NOT NULL DEFAULT 'UNVERIFIED',
  "termsUrl" TEXT,
  "permittedUse" TEXT NOT NULL DEFAULT 'METADATA_ONLY',
  "lastCheckedAt" TIMESTAMP(3),
  "lastSuccessAt" TIMESTAMP(3),
  "failureCount" INTEGER NOT NULL DEFAULT 0,
  "config" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "BrandSource_sourceType_baseUrl_key" ON "BrandSource"("sourceType","baseUrl");
CREATE INDEX "BrandSource_enabled_trustLevel_idx" ON "BrandSource"("enabled","trustLevel");

CREATE TABLE "BrandDiscoveryCandidate" (
  "id" TEXT PRIMARY KEY,
  "sourceId" TEXT NOT NULL,
  "externalKey" TEXT,
  "name" TEXT NOT NULL,
  "normalizedName" TEXT NOT NULL,
  "countryCode" TEXT,
  "officialUrl" TEXT,
  "category" TEXT NOT NULL DEFAULT 'FOOTWEAR',
  "status" "DiscoveryStatus" NOT NULL DEFAULT 'DISCOVERED',
  "confidence" INTEGER NOT NULL DEFAULT 0,
  "evidence" JSONB,
  "reviewNotes" TEXT,
  "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  "reviewedById" TEXT,
  "importedBrandId" TEXT,
  CONSTRAINT "BrandDiscoveryCandidate_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "BrandSource"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "BrandDiscoveryCandidate_sourceId_normalizedName_key" ON "BrandDiscoveryCandidate"("sourceId","normalizedName");
CREATE INDEX "BrandDiscoveryCandidate_status_discoveredAt_idx" ON "BrandDiscoveryCandidate"("status","discoveredAt");
CREATE INDEX "BrandDiscoveryCandidate_normalizedName_idx" ON "BrandDiscoveryCandidate"("normalizedName");

CREATE TABLE "ProductDiscoveryCandidate" (
  "id" TEXT PRIMARY KEY,
  "brandCandidateId" TEXT NOT NULL,
  "externalKey" TEXT,
  "sourceUrl" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "modelNumber" TEXT,
  "description" TEXT,
  "category" TEXT,
  "currency" TEXT,
  "listedPrice" DECIMAL(12,2),
  "imageUrl" TEXT,
  "imageLicense" TEXT NOT NULL DEFAULT 'UNKNOWN',
  "imageRightsUrl" TEXT,
  "status" "DiscoveryStatus" NOT NULL DEFAULT 'DISCOVERED',
  "fingerprint" TEXT NOT NULL,
  "evidence" JSONB,
  "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  "reviewedById" TEXT,
  "reviewNotes" TEXT,
  "importedProductId" TEXT,
  CONSTRAINT "ProductDiscoveryCandidate_brandCandidateId_fkey" FOREIGN KEY ("brandCandidateId") REFERENCES "BrandDiscoveryCandidate"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ProductDiscoveryCandidate_brandCandidateId_fingerprint_key" ON "ProductDiscoveryCandidate"("brandCandidateId","fingerprint");
CREATE INDEX "ProductDiscoveryCandidate_status_discoveredAt_idx" ON "ProductDiscoveryCandidate"("status","discoveredAt");
CREATE INDEX "ProductDiscoveryCandidate_fingerprint_idx" ON "ProductDiscoveryCandidate"("fingerprint");

CREATE TABLE "CatalogueDiscoveryRun" (
  "id" TEXT PRIMARY KEY,
  "sourceId" TEXT,
  "status" "DiscoveryRunStatus" NOT NULL DEFAULT 'RUNNING',
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finishedAt" TIMESTAMP(3),
  "brandsFound" INTEGER NOT NULL DEFAULT 0,
  "productsFound" INTEGER NOT NULL DEFAULT 0,
  "importedCount" INTEGER NOT NULL DEFAULT 0,
  "rejectedCount" INTEGER NOT NULL DEFAULT 0,
  "errorCount" INTEGER NOT NULL DEFAULT 0,
  "summary" JSONB,
  "errorMessage" TEXT,
  CONSTRAINT "CatalogueDiscoveryRun_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "BrandSource"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "CatalogueDiscoveryRun_startedAt_idx" ON "CatalogueDiscoveryRun"("startedAt");
CREATE INDEX "CatalogueDiscoveryRun_status_startedAt_idx" ON "CatalogueDiscoveryRun"("status","startedAt");
