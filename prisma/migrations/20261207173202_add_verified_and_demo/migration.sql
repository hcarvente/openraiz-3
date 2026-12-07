-- AlterTable
ALTER TABLE "Opportunity" ADD COLUMN     "isDemo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "verifiedAt" DATE;

-- The 10 seeded sample listings are the only rows that have a legacyId; they are fictional, so mark them as demo.
UPDATE "Opportunity" SET "isDemo" = true WHERE "legacyId" IS NOT NULL;
