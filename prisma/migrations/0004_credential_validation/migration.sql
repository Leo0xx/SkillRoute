ALTER TABLE "Credential"
  ADD COLUMN "identifier" TEXT,
  ADD COLUMN "verificationUrl" TEXT,
  ADD COLUMN "evidence" TEXT,
  ADD COLUMN "validated" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Only the original synthetic training records have a demonstration validation state.
UPDATE "Credential" c SET "validated" = true
FROM "Employee" p
WHERE p.id = c."employeeId" AND p.email LIKE '%@example.com'
  AND c.name LIKE '% • Formação %' AND c.name NOT LIKE '% • Formação 3'
  AND EXISTS (SELECT 1 FROM "Activity" WHERE source='Demonstração');
