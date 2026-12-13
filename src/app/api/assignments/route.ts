import { AssignmentError, Outdated } from '@/domain/assignments'
import { requestSchema, reconcile } from '@/server/assignments'
import { fail, guard, ok } from '@/server/policy'

export async function POST(req: Request) {
  const blocked = guard(req, true, 128000)
  if (blocked) return blocked
  const body = requestSchema.safeParse(await req.json().catch(() => null))
  if (!body.success) return fail('Confira o formato e o tamanho dos dados enviados.')
  try {
    return ok(await reconcile(body.data))
  } catch (error) {
    if (error instanceof AssignmentError)
      return fail(error.message, error instanceof Outdated ? 409 : 400)
    return fail('A operação não foi concluída. Atualize a página e confira os vínculos.', 409)
  }
}
