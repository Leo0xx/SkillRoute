import type { Prisma } from '../src/generated/client/client'
import { brands, brandFor } from '../src/domain/vendors'

// Extend only a demonstration catalog. Never replace user edits or reactivate a vendor.
export async function seedVendors(tx: Prisma.TransactionClient) {
  const existing = await tx.catalog.findMany({ where: { kind: 'vendor' } })
  const found = new Set<string>()
  for (const node of existing) {
    const brand = brandFor(node.name)
    if (node.logoKey) found.add(node.logoKey)
    if (!brand) continue
    found.add(brand.file)
    if (node.logoKey === null)
      await tx.catalog.update({ where: { id: node.id }, data: { logoKey: brand.file } })
  }
  const missing = brands.filter((b) => !found.has(b.file))
  if (missing.length) {
    const added = await tx.catalog.createManyAndReturn({
      data: missing.map((b) => ({ name: b.name, kind: 'vendor', logoKey: b.file })),
    })
    await tx.activity.createMany({
      data: added.map((v) => ({
        entity: 'catalog',
        entityId: v.id,
        source: 'Demonstração',
        action: 'Fabricante cadastrado · ' + v.name,
      })),
    })
  }
  return missing.length
}
