import { z } from 'zod'
import { db } from '@/server/db'
import { fail, ok, writable } from '@/server/policy'
import { readCore, serialize } from '@/server/repository'
import { visibleResources } from '@/server/visibility'
import { project } from '@/domain/project'
import { resources, sources, pageSize } from '@/domain/activity'
import type { Prisma } from '@/generated/client/client'

const id = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.number().int().max(2147483647))
  .optional()
const filters = z
  .object({
    before: id,
    person: id,
    entity: z
      .string()
      .refine((e) => Object.hasOwn(resources, e))
      .optional(),
    source: z
      .string()
      .refine((s) => sources.includes(s))
      .optional(),
  })
  .strict()
export async function GET(req: Request) {
  const input = filters.safeParse(Object.fromEntries(new URL(req.url).searchParams))
  if (!input.success) return fail('Filtro ou cursor inválido.')
  const { before, person, entity, source } = input.data
  try {
    const events = await db.$transaction(
      async (tx) => {
        let allowed: Prisma.ActivityWhereInput[] | undefined
        if (!writable(req)) {
          const model = project(serialize(await readCore(tx)))
          allowed = [...visibleResources(model, person)]
            .filter(([key]) => !entity || key === entity)
            .map(([key, ids]) => ({ entity: key, entityId: { in: [...ids] } }))
        } else if (person) {
          const [assessments, credentials] = await Promise.all([
            tx.assessment.findMany({ where: { employeeId: person }, select: { id: true } }),
            tx.credential.findMany({ where: { employeeId: person }, select: { id: true } }),
          ])
          allowed = [
            { entity: 'employee', entityId: person },
            { entity: 'assessment', entityId: { in: assessments.map((a) => a.id) } },
            { entity: 'credential', entityId: { in: credentials.map((c) => c.id) } },
          ]
        }
        return tx.activity.findMany({
          where: { entity, source, id: before ? { lt: before } : undefined, OR: allowed },
          take: pageSize + 1,
          orderBy: { id: 'desc' },
        })
      },
      { isolationLevel: 'RepeatableRead' },
    )
    return ok({
      items: events.slice(0, pageSize),
      next: events.length > pageSize ? events[pageSize - 1].id : null,
    })
  } catch {
    return fail('Não foi possível consultar as atividades.', 503)
  }
}
