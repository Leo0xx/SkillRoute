import { scopeModel, scopeSchema } from '@/server/scope'
import { callProvider, providerConfig } from '@/server/provider'
import { z } from 'zod'
import { readCore, serialize } from '@/server/repository'
import { db } from '@/server/db'
import { project } from '@/domain/project'
import { localAnswer } from '@/server/directory-search'
import { contextSchema, recommend } from '@/server/recommend'
import { guard, fail, ok } from '@/server/policy'
export async function POST(req: Request) {
  const denied = guard(req)
  if (denied) return denied
  const input = z
    .object({
      scope: scopeSchema.optional(),
      question: z.string().trim().min(2).max(500),
      previous: contextSchema.optional(),
    })
    .safeParse(await req.json().catch(() => null))
  if (!input.success) return fail('Pergunta ou contexto inválido.')
  let m
  try {
    const data = await db.$transaction((tx) => readCore(tx), { isolationLevel: 'RepeatableRead' })
    m = scopeModel(project(serialize(data)), input.data.scope ?? {})
  } catch {
    return fail('O catálogo está indisponível. Tente novamente.', 503)
  }
  if (!m.people.length)
    return ok({
      message:
        'Nenhuma pessoa ativa corresponde aos filtros. Verifique a equipe e a validade da certificação.',
    })
  const { question, previous } = input.data
  if (
    m.directory ||
    m.assignments.length ||
    /baixa cobertura|lacunas|sem cobertura|sem t[eé]cnic|sem respons[aá]ve/i.test(question)
  )
    return ok(localAnswer(m, question, previous))
  try {
    const config = providerConfig()
    if (config) return ok(recommend(m, await callProvider(config, m, question, previous)))
  } catch {
    return ok({
      message: 'Não foi possível interpretar a demanda. Confira o produto ou consulte a Skills Matrix.',
    })
  }
  return ok(localAnswer(m, question, previous))
}
