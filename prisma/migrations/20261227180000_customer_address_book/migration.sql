ALTER TABLE "Address"
  ADD COLUMN "label" TEXT NOT NULL DEFAULT 'Home',
  ADD COLUMN "name" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "phone" TEXT,
  ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "Address" AS a
SET "name" = u."name", "phone" = u."phone"
FROM "User" AS u
WHERE a."userId" = u."id" AND a."name" = '';

ALTER TABLE "Address" ALTER COLUMN "name" DROP DEFAULT;
ALTER TABLE "Address" ALTER COLUMN "type" SET DEFAULT 'SHIPPING';

CREATE INDEX "Address_userId_isDefault_idx" ON "Address"("userId", "isDefault");
CREATE UNIQUE INDEX "Address_one_default_per_user" ON "Address"("userId") WHERE "isDefault" = true;
