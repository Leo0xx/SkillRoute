ALTER TABLE "Employee" ALTER COLUMN "email" DROP NOT NULL, ALTER COLUMN "upn" DROP NOT NULL;
ALTER TABLE "Catalog" ADD COLUMN IF NOT EXISTS "inScope" BOOLEAN NOT NULL DEFAULT true CONSTRAINT vendor_scope_only CHECK ("inScope" OR kind='vendor');
CREATE TABLE IF NOT EXISTS "VendorAssignment" (
  "employeeId" INT NOT NULL REFERENCES "Employee"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  "vendorId" INT NOT NULL REFERENCES "Catalog"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "VendorAssignment_pkey" PRIMARY KEY ("employeeId","vendorId")
);
CREATE INDEX IF NOT EXISTS "VendorAssignment_vendorId_idx" ON "VendorAssignment" ("vendorId");
CREATE UNIQUE INDEX "Catalog_id_kind_inScope_key" ON "Catalog" ("id",kind,"inScope");
ALTER TABLE "VendorAssignment" ADD COLUMN kind "Kind" NOT NULL DEFAULT 'vendor' CHECK (kind='vendor'),
  ADD COLUMN "inScope" BOOLEAN NOT NULL DEFAULT true CHECK ("inScope"),
  ADD CONSTRAINT "VendorAssignment_vendorId_kind_inScope_fkey"
  FOREIGN KEY ("vendorId",kind,"inScope") REFERENCES "Catalog"(id,kind,"inScope") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "VendorAssignment" DROP CONSTRAINT "VendorAssignment_vendorId_fkey";
