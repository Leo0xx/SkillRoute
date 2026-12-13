import { createHash } from 'node:crypto'
import { z } from 'zod'
import { maxBytes, maxEntries, planGrades } from '@/domain/assessment-import'
import { project } from '@/domain/project'
import { db } from '@/server/db'
import { fail, guard, ok } from '@/server/policy'
import { readCore, serialize, snapshot } from '@/server/repository'
import { saveBatch } from '@/server/import-grades'

const field = z.string().max(500)
const request = z
  .object({
    batch: z
      .object({
        format: z.enum(['csv', 'xlsx']),
        policy: z.enum(['create', 'update', 'both']),
        entries: z
          .array(
            z
              .object({
                line: z.number().int().min(1).max(1048576),
                person: field,
                skill: field,
                level: field,
              })
              .strict(),
          )
          .min(1)
          .max(maxEntries),
      })
      .strict(),
    confirm: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    replace: z.boolean().optional(),
  })
  .strict()

export async function POST(req: Request) {
  const blocked = guard(req, true, maxBytes)
  if (blocked) return blocked
  const body = request.safeParse(await req.json().catch(() => null))
  if (!body.success) return fail('Confira as colunas, o formato e o tamanho do lote.')
  const { batch, confirm, replace } = body.data
  try {
    return await db.$transaction(
      async (tx) => {
        const model = project(serialize(await readCore(tx)))
        const plan = planGrades(model, batch)
        const token = createHash('sha256')
          .update(JSON.stringify([batch, plan]))
          .digest('hex')
        if (!confirm) return ok({ ...plan, token })
        if (token !== confirm) return fail('Os registros mudaram. Volte e confira uma nova prévia.', 409)
        if (plan.counts.invalid || !(plan.counts.create + plan.counts.update))
          return fail('Não há um lote válido para gravar.')
        if (plan.counts.update && !replace) return fail('Confirme a atualização das notas existentes.')
        const source = batch.format === 'csv' ? 'Matriz CSV' : 'Matriz XLSX'
        await saveBatch(tx, plan.decisions, source)
        await snapshot(tx)
        return ok({ counts: plan.counts })
      },
      { isolationLevel: 'Serializable', timeout: 60000 },
    )
  } catch {
    return fail('A importação foi cancelada. Confira a base e reduza o lote antes de repetir.', 409)
  }
}
