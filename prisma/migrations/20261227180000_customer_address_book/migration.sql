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

WITH ranked_defaults AS (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "userId" ORDER BY "createdAt" DESC, "id") AS rn
  FROM "Address"
  WHERE "isDefault" = true
)
UPDATE "Address" AS a
SET "isDefault" = false
FROM ranked_defaults AS r
WHERE a."id" = r."id" AND r.rn > 1;

CREATE INDEX "Address_userId_isDefault_idx" ON "Address"("userId", "isDefault");
CREATE UNIQUE INDEX "Address_one_default_per_user" ON "Address"("userId") WHERE "isDefault" = true;
