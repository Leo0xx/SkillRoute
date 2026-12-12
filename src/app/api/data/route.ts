import { providerConfig } from '@/server/provider'
import { readAll } from '@/server/repository'
import { writable, guard, fail, ok, demo } from '@/server/policy'
import { write, Invalid } from '@/server/write'
export async function GET(req: Request) {
  try {
    return ok({
      ...(await readAll()),
      provider: !!providerConfig(),
      write: writable(req),
      demo: demo(),
      teamsEnabled: !demo() && process.env.TEAMS_ENABLED === 'true',
      tenant: process.env.TEAMS_TENANT_ID,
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
