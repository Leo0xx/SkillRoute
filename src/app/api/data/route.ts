import { providerConfig } from '@/server/provider'
import { activeOnly } from '@/server/visibility'
import { readAll, serialize } from '@/server/repository'
import { writable, guard, fail, ok, demo } from '@/server/policy'
import { write, Invalid } from '@/server/write'
export async function GET(req: Request) {
  try {
    const canWrite = writable(req)
    const teamsEnabled = !demo() && process.env.TEAMS_ENABLED === 'true'
    const data = await readAll()
    return ok({
      ...(canWrite ? data : activeOnly(serialize(data), teamsEnabled)),
      provider: !!providerConfig(),
      write: canWrite,
      demo: demo(),
      teamsEnabled,
      tenant: teamsEnabled ? process.env.TEAMS_TENANT_ID : undefined,
    })
  } catch {
    return fail('Banco indisponível. Verifique a conexão e as migrações.', 503)
  }
}
export async function POST(req: Request) {
  const denied = guard(req, true)
  if (denied) return denied
  try {
    return ok({ id: await write(await req.json()) })
  } catch (error) {
    if (error instanceof Invalid) return fail(error.message)
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002')
      return fail('Já existe um registro com esses dados.', 409)
    return fail('Não foi possível gravar. Confira os vínculos e tente novamente.', 409)
  }
}
