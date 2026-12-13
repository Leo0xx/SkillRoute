import {
  normalize,
  remainingTerms,
  choices,
  productsFor,
  type Suggestion,
  type Clarification,
} from './clarify'
import type { Model, Row } from '../domain/project'
import { eligible, norm } from '../domain/metrics'
import { inNode } from '../domain/search'
import { currentCredential } from './scope'
import { z } from 'zod'
const ids = z.array(z.number().int().positive()).max(6)
export const querySchema = z.object({
  nodes: ids.min(1),
  types: ids,
  min: z.number().int().min(3).max(4),
})
const pair = z.object({ node: z.number().int().positive(), type: z.number().int().nonnegative() })
type Pair = z.infer<typeof pair>
export const contextSchema = querySchema
  .extend({ pairs: z.array(pair).min(1).max(12).optional() })
  .refine(
    (c) =>
      !c.pairs ||
      c.pairs.every((p) => c.nodes.includes(p.node) && (!p.type || c.types.includes(p.type))),
  )
export type Context = z.infer<typeof contextSchema>
const phrases: Record<string, string[]> = {
  'Apresentação técnica': ['apresentar', 'apresentacao'],
  'Prova de conceito': ['poc', 'prova conceito'],
  Demonstração: ['demo', 'demonstrar'],
  Implementação: ['implementar', 'implantar', 'implantacao'],
  'Análise de termo de referência': ['termo de referencia'],
  Integrações: ['integrar', 'integração'],
  'Suporte técnico': ['suporte'],
}
function clause(m: Model, input: string, vendorHint?: number) {
  const q = ' ' + normalize(input) + ' '
  const has = (s: string) => !!normalize(s) && q.includes(' ' + normalize(s) + ' ')
  const candidates = m.catalog.filter((n) => [n.name, ...n.aliases].some(has))
  const vendors = candidates.filter((n) => n.kind === 'vendor')
  const items = candidates.filter((n) => n.kind !== 'vendor')
  let nodes = items.filter(
    (n) => !items.some((child) => child.id !== n.id && m.path(child.id).some((v) => v.id === n.id)),
  )
  if (vendors.length) {
    const belongs = (n: (typeof nodes)[number]) =>
      n.kind === 'area' || vendors.some((v) => m.path(n.id)[0].id === v.id)
    if (
      nodes.some((n) => !belongs(n) && !nodes.some((x) => belongs(x) && norm(x.name) === norm(n.name)))
    )
      return { error: 'Esse produto não está cadastrado no fabricante informado.' }
    nodes = nodes.filter(belongs)
    if (!nodes.length) nodes = vendors
  } else if (vendorHint) {
    nodes = nodes.filter(
      (n) =>
        m.path(n.id)[0].id === vendorHint ||
        !nodes.some(
          (other) => norm(other.name) === norm(n.name) && m.path(other.id)[0].id === vendorHint,
        ),
    )
  }
  const types = m.types.filter(
    (t) =>
      has(t.name) ||
      (!(t.name === 'Apresentação técnica' && has('Apresentação comercial')) &&
        phrases[t.name]?.some(has)),
  )
  const typeIds = types.map((t) => t.id)
  const duplicate = nodes.find((n) => nodes.some((v) => norm(v.name) === norm(n.name) && v.id !== n.id))
  if (duplicate)
    return {
      error: 'Há produtos com o mesmo nome. Escolha o fabricante para continuar.',
      suggestions: choices(
        m,
        nodes.filter((n) => norm(n.name) === norm(duplicate.name)),
        typeIds,
        input,
      ),
    }
  if (
    remainingTerms(m, input, candidates, phrases).length &&
    (nodes.length || /sem tecnic|sem responsave|baixa cobertura|sem cobertura|lacunas/.test(q))
  ) {
    const root = nodes.length ? m.path(nodes[0].id)[0] : undefined
    return {
      error: 'Não reconheci todos os termos. Confira o produto e a atividade no catálogo.',
      suggestions: root && root.kind === 'vendor' ? productsFor(m, root, typeIds, input) : undefined,
    }
  }
  return { nodes: nodes.map((n) => n.id), types: typeIds }
}
const unique = (values: number[]) => [...new Set(values)]
export const missingSubject =
  'Informe um fabricante ou produto do catálogo, por exemplo “POC de AI Security”.'
export function interpret(
  m: Model,
  question: string,
  prev?: Context,
): { context: Context; error?: never; suggestions?: never } | (Clarification & { context?: never }) {
  const q = normalize(question)
  const follow = /^(e |para |tambem |agora |quem |qual |uma |fazer |poc\b|demo\b)/.test(q)
  const min = /\bespecialistas?\b|\bnivel 4\b/.test(q)
    ? 4
    : prev && /^e /.test(q) && !/nivel 3|autonom/.test(q)
      ? prev.min
      : 3
  const parts = question.split(/\s+e\s+|[,;+]/i).filter((s) => s.trim())
  if (parts.length > 1) {
    const clauses = []
    let hint: number | undefined
    for (const part of parts) {
      const result = clause(m, part, hint)
      if (!result.nodes?.length) {
        if (result.error) return { error: result.error }
        if (clauses.length && (!result.types?.length || /\b(de|em|para)\s+\S+/.test(normalize(part))))
          return { error: 'Informe o produto do catálogo para cada atividade.' }
        break
      }
      const roots = unique(result.nodes.map((id) => m.path(id)[0].id))
      hint = roots.length === 1 ? roots[0] : undefined
      clauses.push({
        ...result,
        general: /\b(conhecimento|conhece|conheca|saiba|dominio)\b/.test(normalize(part)),
      })
    }
    if (clauses.length === parts.length) {
      const nodes = unique(clauses.flatMap((c) => c.nodes))
      const types = unique(clauses.flatMap((c) => c.types))
      const pairs: Pair[] = []
      for (const c of clauses) {
        if (!c.types.length && !c.general && types.length > 1)
          return { error: 'Indique a atividade para cada produto.' }
        for (const node of c.nodes)
          for (const type of c.types.length ? c.types : c.general ? [0] : types.length ? types : [0]) {
            if (!pairs.some((p) => p.node === node && p.type === type)) pairs.push({ node, type })
          }
      }
      return { context: { nodes, types, min, pairs } }
    }
  }
  const result = clause(m, question)
  if (!result.nodes) return { error: result.error!, suggestions: result.suggestions }
  const { nodes, types } = result
  const continuation = prev && /^e /.test(q)
  if (continuation && nodes.length === 1 && prev.nodes.length === 1 && !types.length) {
    const destination = m.path(nodes[0])
    const origin = m.path(prev.nodes[0])
    if (
      destination.length === 1 &&
      destination[0]?.kind === 'vendor' &&
      destination[0].inScope &&
      origin.length > 1 &&
      destination[0].id !== origin[0].id
    ) {
      const item = origin.at(-1)!
      const matches = m.catalog.filter(
        (n) =>
          n.kind === item.kind && norm(n.name) === norm(item.name) && m.path(n.id)[0].id === nodes[0],
      )
      if (matches.length !== 1)
        return {
          error: 'Não encontrei o mesmo item nesse fabricante. Escolha outro produto para continuar.',
          suggestions: productsFor(m, destination[0], prev.types, q, min),
        }
      nodes[0] = matches[0].id
    }
  }
  if (
    !nodes.length &&
    prev &&
    follow &&
    types.length &&
    !remainingTerms(m, question, [], phrases).length &&
    !/\b(de|em|para)\s+\S+/.test(q)
  ) {
    nodes.push(...prev.nodes)
  }
  if (!nodes.length) return { error: missingSubject }
  return {
    context: { nodes, types: types.length ? types : prev && /^e /.test(q) ? prev.types : [], min },
  }
}
export function recommend(m: Model, c: Context) {
  const pairs =
    c.pairs ??
    c.nodes.flatMap((node) => (c.types.length ? c.types : [0]).map((type) => ({ node, type })))
  const needs = pairs.map(({ node, type }) =>
    m.rows.filter((r) => inNode(r, node) && (!type || r.typeId === type)),
  )
  const labels = pairs.map(
    ({ node, type }) =>
      (type ? (m.types.find((t) => t.id === type)?.name ?? 'Atividade ausente') + ' · ' : '') +
      m
        .path(node)
        .map((n) => n.name)
        .join(' › '),
  )
  const describe = labels.join(' + ')
  const now = Date.now()
  const matches = m.people
    .flatMap((p) => {
      const best = (rs: Row[], requirement: number) =>
        rs
          .flatMap((r) =>
            r.grades
              .filter((a) => a.employeeId === p.id && eligible(a, c.min))
              .map((a) => ({ requirement, skill: r.id, level: a.level, updated: a.updatedAt })),
          )
          .sort((a, b) => b.level - a.level || b.updated.localeCompare(a.updated))[0]
      const skills = needs.map(best).filter(Boolean)
      if (!skills.length) return []
      const certs = m.credentials.filter(
        (k) =>
          p.id === k.employeeId &&
          currentCredential(k, now) &&
          c.nodes.some((n) => m.path(k.catalogId).some((t) => t.id === n)),
      ).length
      return [
        {
          id: p.id,
          skills,
          complete: skills.length === needs.length,
          certs,
          missing: labels.filter((_, i) => !skills.some((s) => s.requirement === i)),
        },
      ]
    })
    .sort(
      (a, b) =>
        b.skills.length - a.skills.length ||
        Math.min(...b.skills.map((s) => s.level)) - Math.min(...a.skills.map((s) => s.level)) ||
        b.skills[0].updated.localeCompare(a.skills[0].updated) ||
        b.certs - a.certs ||
        a.id - b.id,
    )
  const count = matches.filter((p) => p.complete).length,
    all = needs.flat().flatMap((r) => r.grades)
  const assisted = new Set(all.filter((a) => a.level === 2 && eligible(a, 2)).map((a) => a.employeeId))
    .size
  const reason = needs.some((rs) => !rs.length)
    ? 'Competência não cadastrada.'
    : !all.length
      ? 'Não há avaliações.'
      : !all.some((a) => eligible(a, 0))
        ? 'Sem avaliações validadas e vigentes.'
        : 'Nenhuma pessoa atende a todos os critérios.'
  const message = count
    ? count + ' ' + (count === 1 ? 'profissional atende' : 'profissionais atendem') + ' à demanda.'
    : reason +
      (assisted ? ' Pessoas no nível Assistido que precisam de acompanhamento: ' + assisted + '.' : '')
  const covered = new Set(matches.flatMap((p) => p.skills.map((s) => s.requirement)))
  const split = !count && needs.length > 1 && covered.size === needs.length
  return { message, describe, context: c, matches, split }
}
export type Answer = Partial<ReturnType<typeof recommend>> & {
  message: string
  gaps?: number[]
  contacts?: { vendor: number; people: number[] }[]
  unassigned?: number[]
  suggestions?: Suggestion[]
  portfolio?: { person: number; vendors: number[] }
}
