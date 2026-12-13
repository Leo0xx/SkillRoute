import { createHash } from 'node:crypto'
import { z } from 'zod'
import { AssignmentError, Outdated, planAssignments } from '../domain/assignments'
import { db } from './db'
import { snapshot } from './repository'

const id = z.number().int().positive().max(2147483647)
const ids = z.array(id).max(500)
export const requestSchema = z
  .object({
    selection: z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('person'), id, before: ids, vendors: ids }).strict(),
      z
        .object({ kind: z.literal('csv'), csv: z.string().min(1).max(100000), replace: z.boolean() })
        .strict(),
    ]),
    confirm: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    remove: z.boolean().optional(),
  })
  .strict()

export async function reconcile({ selection, confirm, remove }: z.infer<typeof requestSchema>) {
  return db.$transaction(
    async (tx) => {
      const people = await tx.employee.findMany({
        where: { active: true, team: { active: true, department: { active: true } } },
        select: { id: true, name: true, assignments: { select: { vendorId: true } } },
      })
      const vendors = await tx.catalog.findMany({
        where: { active: true, kind: 'vendor', inScope: true },
        orderBy: { id: 'asc' },
        select: { id: true, name: true, inScope: true, aliases: true, logoKey: true },
      })
      const plan = planAssignments(selection, people, vendors)
      const token = createHash('sha256')
        .update(JSON.stringify([plan, vendors, selection.kind]))
        .digest('hex')
      if (confirm) {
        if (token !== confirm)
          throw new Outdated('A prévia mudou. Recarregue a página e revise os vínculos.')
        if (plan.total.remove && !remove)
          throw new AssignmentError('Confirme as remoções para continuar.')
        const source = selection.kind === 'csv' ? 'Importação CSV' : 'Gestão de vínculos'
        const labels = new Map(vendors.map((v) => [v.id, v.name]))
        for (const change of plan.changes) {
          const { id: employeeId, add, remove } = change
          if (!add.length && !remove.length) continue
          if (remove.length)
            await tx.vendorAssignment.deleteMany({ where: { employeeId, vendorId: { in: remove } } })
          if (add.length)
            await tx.vendorAssignment.createMany({
              data: add.map((vendorId) => ({ employeeId, vendorId })),
            })
          const action = [
            add.length ? 'Inclusão de ' + add.map((id) => labels.get(id)).join(', ') : '',
            remove.length ? 'Remoção de ' + remove.map((id) => labels.get(id)).join(', ') : '',
          ]
            .filter(Boolean)
            .join(' · ')
          await tx.activity.create({
            data: { entity: 'employee', entityId: employeeId, source, action },
          })
        }
        if (plan.total.add || plan.total.remove) await snapshot(tx)
      }
      return { ...plan, token }
    },
    { isolationLevel: 'Serializable', timeout: 30000 },
  )
}
