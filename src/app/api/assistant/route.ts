import { scopeModel, scopeSchema } from '@/server/scope'
import { callProvider, providerConfig } from '@/server/provider'
import { z } from 'zod'
import { readCore, serialize } from '@/server/repository'
import { db } from '@/server/db'
import { project } from '@/domain/project'
import { norm } from '@/domain/metrics'
import { interpret, contextSchema, recommend } from '@/server/recommend'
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
  const m = scopeModel(project(serialize(await readCore(db))), input.data.scope ?? {})
  if (!m.people.length)
    return ok({
      message:
        'Nenhuma pessoa ativa corresponde aos filtros. Verifique a equipe e a validade da certificação.',
    })
  const { question, previous } = input.data
  if (/baixa cobertura|lacunas|sem cobertura/.test(norm(question))) {
    const gaps = m.rows.filter((r) => r.required && r.count < r.target).sort((a, b) => a.count - b.count)
    return ok({
      message: gaps.length + ' competências abaixo da meta de cobertura.',
      gaps: gaps.slice(0, 6).map((r) => r.id),
    })
  }
  try {
    const config = providerConfig()
    if (config) return ok(recommend(m, await callProvider(config, m, question, previous)))
  } catch {
    return ok({
      message: 'Não foi possível interpretar a demanda. Confira o produto ou consulte a Skills Matrix.',
    })
  }
  const result = interpret(m, question, previous)
  if (!result.context) return ok({ message: result.error })
  const c = contextSchema.safeParse(result.context)
  if (
    !c.success ||
    !c.data.nodes.length ||
    c.data.nodes.some((id) => !m.catalog.some((n) => n.id === id))
  )
    return ok({ message: 'Refine a busca com um produto do catálogo.' })
  return ok(recommend(m, c.data))
}
