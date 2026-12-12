ALTER TABLE "Catalog" ADD COLUMN "logoKey" TEXT;
ALTER TABLE "Catalog" ADD CONSTRAINT "vendor_logo_only"
  CHECK ("logoKey" IS NULL OR (kind='vendor' AND length("logoKey") BETWEEN 1 AND 80));
