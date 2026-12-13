import { readFileSync } from 'node:fs'
import { norm } from '../src/domain/metrics'
import { db } from '../src/server/db'
import { snapshot } from '../src/server/repository'
import { brands, brandFor } from '../src/domain/vendors'
import { monitored, parseRoster } from '../src/domain/roster'
import { activities, catalogue } from './taxonomy'
import type { Prisma } from '../src/generated/client/client'

const source = 'Diretório local'
async function initialize(tx: Prisma.TransactionClient) {
  const department = await tx.department.create({ data: { name: 'Cibersegurança' } })
  await tx.team.create({ data: { departmentId: department.id, name: 'Equipe técnica' } })
  await tx.skillType.createMany({ data: activities.map((name) => ({ name })) })
}
async function extendCatalog(tx: Prisma.TransactionClient) {
  const types = await tx.skillType.findMany()
  const current = await tx.catalog.findMany({ where: { kind: 'vendor' } })
  for (const b of brands) {
    if (current.some((v) => v.logoKey === b.file || v.name === b.name)) continue
    const inScope = monitored(b.name)
    const v = await tx.catalog.create({
      data: { name: b.name, kind: 'vendor', logoKey: b.file, aliases: b.names || [], inScope },
    })
    const products = catalogue.find(([name]) => brandFor(name)?.name === b.name)?.[1] || []
    for (const name of products) {
      const aliases =
        name === 'EDR/XDR'
          ? ['Endpoint Security', 'EDR', 'XDR']
          : name === 'Endpoint Privilege Management'
            ? ['EPM']
            : name === 'AI SIEM'
              ? ['Singularity AI SIEM']
              : []
      const item = await tx.catalog.create({ data: { name, aliases, kind: 'product', parentId: v.id } })
      if (name === 'AI Security')
        await tx.catalog.create({
          data: { name: 'Proteção de aplicações', kind: 'module', parentId: item.id },
        })
      if (inScope)
        await tx.competency.createMany({
          data: types
            .filter((t) => activities.slice(0, 7).includes(t.name))
            .map((t) => ({ catalogId: item.id, typeId: t.id, required: false })),
        })
    }
  }
}
async function main() {
  const url = new URL(process.env.DATABASE_URL!)
  if (
    !['localhost', '127.0.0.1'].includes(url.hostname) ||
    !['/skillroute_cyber', '/skillroute_lab'].includes(url.pathname) ||
    process.env.APP_MODE !== 'read-only'
  )
    throw Error('Utilize npm run cyber.')
  const [command, path] = process.argv.slice(2)
  const { records, summary } = parseRoster(readFileSync(path, 'utf8'))
  console.log('Prévia', summary)
  const identity = (name: string) => norm(name).replace(/\s+/g, ' ')
  if (command !== 'apply' && command !== 'preview') throw Error('Comando inválido.')
  const changes = await db.$transaction(
    async (tx) => {
      const setup = await tx.activity.findFirst({ where: { source } })
      if (!setup) {
        if (
          (await tx.employee.count()) ||
          (await tx.catalog.count()) ||
          (await tx.department.count()) ||
          (await tx.skillType.count())
        )
          throw Error('Base já ocupada.')
        if (command === 'preview')
          return { added: summary.people, links: summary.links, preserved: 0, unchanged: 0 }
        await initialize(tx)
      }
      const existing = await tx.employee.findMany({
        include: { assignments: { select: { vendor: { select: { name: true } } } } },
      })
      const team = await tx.team.findUniqueOrThrow({
        where: { name: 'Equipe técnica', active: true, department: { active: true } },
      })
      const catalog = await tx.catalog.findMany({ where: { kind: 'vendor' } })
      const input = new Map(records.map((row, i) => [identity(row.name), { ...row, line: i + 2 }]))
      let newPeople = 0,
        newLinks = 0,
        unchanged = 0
      for (const [key, row] of input) {
        const found = existing.filter((p) => identity(p.name) === key)
        if (
          found.length > 1 ||
          found.some(
            (p) => !p.active || p.teamId !== team.id || p.name.toLowerCase() !== row.name.toLowerCase(),
          )
        )
          throw Error('Linha ' + row.line + ' · Nome ambíguo, grafia divergente ou pessoa inativa.')
        if (!found.length) newPeople++
        for (const name of row.vendors) {
          const candidates = catalog.filter((v) => v.name === name || v.logoKey === brandFor(name)?.file)
          if (
            candidates.length > 1 ||
            candidates.some((v) => v.name !== name || !v.active || !v.inScope)
          )
            throw Error('Linha ' + row.line + ' · Fabricante indisponível ou ambíguo.')
          if (found[0]?.assignments.some((a) => a.vendor.name === name)) unchanged++
          else newLinks++
        }
      }
      const preserved = existing.reduce((sum, p) => sum + p.assignments.length, 0) - unchanged
      if (command === 'preview') return { added: newPeople, links: newLinks, unchanged, preserved }
      await extendCatalog(tx)
      const vendors = await tx.catalog.findMany({
        where: { kind: 'vendor', active: true, inScope: true },
      })
      let added = 0,
        links = 0
      for (const row of records) {
        const found = await tx.employee.findMany({
          where: { name: { equals: row.name, mode: 'insensitive' } },
        })
        if (found.length > 1 || found.some((p) => !p.active || p.teamId !== team.id))
          throw Error('Identidade ambígua ou inativa.')
        const p =
          found[0] ??
          (await tx.employee.create({ data: { name: row.name, role: 'Técnico', teamId: team.id } }))
        if (!found.length) added++
        const data = row.vendors.map((name) => {
          const v = vendors.find((v) => v.name === name)
          if (!v) throw Error('Fabricante indisponível.')
          return { employeeId: p.id, vendorId: v.id }
        })
        links += (await tx.vendorAssignment.createMany({ data, skipDuplicates: true })).count
      }
      if (added || links) {
        await tx.activity.create({
          data: {
            entity: 'team',
            entityId: team.id,
            source,
            action: 'Importação · ' + added + ' pessoas e ' + links + ' vínculos adicionados',
          },
        })
        await snapshot(tx)
      }
      return { added, links }
    },
    { isolationLevel: 'Serializable', timeout: 30000 },
  )
  console.log(command === 'preview' ? 'Diferenças previstas' : 'Alterações', changes)
}
main()
  .catch((e) => {
    console.error(
      e instanceof Error && e.name === 'Error'
        ? e.message
        : 'Falha ao importar. Confira o banco e o arquivo.',
    )
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
