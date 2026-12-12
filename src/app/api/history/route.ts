import { db } from '@/server/db'
import { fail, ok, writable } from '@/server/policy'
import { activeAssessment } from '@/server/visibility'

const pageSize = 20
const validId = (id: number) => Number.isSafeInteger(id) && id > 0 && id <= 2147483647
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams
  const id = Number(params.get('id'))
  const before = params.has('before') ? Number(params.get('before')) : undefined
  if (!validId(id) || (before !== undefined && !validId(before))) return fail('Identificador inválido.')
  const hide = !writable(req)
  const records = await db.$transaction(
    async (tx) => {
      if (hide && !(await activeAssessment(tx, id))) return []
      return tx.revision.findMany({
        where: { assessmentId: id, ...(before ? { id: { lt: before } } : {}) },
        omit: { notes: hide, evidence: hide },
        orderBy: { id: 'desc' },
        take: pageSize + 1,
      })
    },
    { isolationLevel: 'RepeatableRead' },
  )
  const result = ok(records.slice(0, pageSize))
  if (records.length > pageSize) result.headers.set('X-Next-Cursor', String(records[pageSize - 1].id))
  return result
}
