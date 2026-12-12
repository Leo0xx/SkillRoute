import { db } from '@/server/db'
import { fail, ok, writable } from '@/server/policy'
export async function GET(req: Request) {
  const id = Number(new URL(req.url).searchParams.get('id'))
  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) return fail('Identificador inválido.')
  const hide = !writable(req)
  return ok(
    await db.revision.findMany({
      where: { assessmentId: id },
      omit: { notes: hide, evidence: hide },
      orderBy: { id: 'desc' },
    }),
  )
}
