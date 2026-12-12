import type { Model, Row } from '../domain/project'
import { eligible, norm } from '../domain/metrics'
import { inNode } from '../domain/search'
import { z } from 'zod'
const ids = z.array(z.number().int().positive()).max(6)
export const contextSchema = z.object({ nodes: ids, types: ids, min: z.number().int().min(0).max(4) })
export type Context = z.infer<typeof contextSchema>
const phrases: Record<string, string[]> = {
  'Apresentação técnica': ['apresentar', 'apresentacao'],
  'Prova de conceito': ['poc'],
  Demonstração: ['demo', 'demonstrar'],
  Implementação: ['implementar', 'implantar', 'implantacao'],
  'Análise de termo de referência': ['termo de referencia'],
  Integrações: ['integrar'],
  'Suporte técnico': ['suporte'],
}
export function interpret(m: Model, question: string, prev?: Context) {
  const normalized = (s: string) =>
    norm(s)
      .replace(/[^a-z0-9/]+/g, ' ')
      .trim()
  const q = ' ' + normalized(question) + ' '
  const has = (s: string) => q.includes(' ' + normalized(s) + ' ')
  const candidates = m.catalog.filter((n) => [n.name, ...n.aliases].some(has))
  const vendors = candidates.filter((n) => n.kind === 'vendor')
  let nodes = candidates.filter((n) => n.kind !== 'vendor')
  if (vendors.length && nodes.length)
    nodes = nodes.filter((n) => vendors.some((v) => m.path(n.id)[0].id === v.id))
  if (candidates.length > vendors.length && !nodes.length)
    return { error: 'Esse produto não está cadastrado no fabricante informado.' }
  if (!nodes.length) nodes = vendors
  if (
    nodes.length === 0 &&
    prev &&
    /^ (e |para |tambem |agora |quem |qual |uma |fazer |poc|demo)/.test(q)
  )
    nodes = m.catalog.filter((n) => prev.nodes.includes(n.id))
  if (!nodes.length)
    return { error: 'Informe um fabricante ou produto do catálogo, por exemplo “POC de AI Security”.' }
  if (nodes.some((n) => nodes.some((v) => v.name === n.name && n.id !== v.id)))
    return { error: 'Há produtos com o mesmo nome. Informe também o fabricante.' }
  const exact = m.types.filter((t) => has(t.name))
  const types = m.types.filter(
    (t) =>
      exact.includes(t) ||
      (!(t.name === 'Apresentação técnica' && has('Apresentação comercial')) &&
        phrases[t.name]?.some(has)),
  )
  const min = has('especialista') || has('especialistas') ? 4 : 3
  return {
    context: {
      nodes: nodes.map((n) => n.id),
      types: types.length ? types.map((t) => t.id) : prev && /^ e /.test(q) ? prev.types : [],
      min,
    },
  }
}
export function recommend(m: Model, c: Context) {
  const needs = c.nodes.flatMap((node) =>
    (c.types.length ? c.types : [0]).map((t) =>
      m.rows.filter((r) => inNode(r, node) && (!t || r.typeId === t)),
    ),
  )
  const describe = needs
    .map((rs, i) =>
      rs.length
        ? (c.types.length ? rs[0].type.name + ' · ' : '') +
          m
            .path(c.nodes[Math.floor(i / (c.types.length || 1))])
            .map((n) => n.name)
            .join(' › ')
        : 'Competência ausente',
    )
    .join(' + ')
  const matches = m.people
    .flatMap((p) => {
      const best = (rs: Row[]) =>
        rs
          .flatMap((r) =>
            r.grades
              .filter((a) => a.employeeId === p.id && eligible(a, c.min))
              .map((a) => ({ skill: r.id, level: a.level, updated: a.updatedAt })),
          )
          .sort((a, b) => b.level - a.level || b.updated.localeCompare(a.updated))[0]
      const skills = needs.map(best).filter(Boolean)
      if (!skills.length) return []
      const certs = m.credentials.filter(
        (k) =>
          p.id === k.employeeId &&
          (!k.expiresAt || Date.parse(k.expiresAt) > Date.now()) &&
          c.nodes.some((n) => m.path(k.catalogId).some((t) => t.id === n)),
      ).length
      return [{ id: p.id, skills, complete: skills.length === needs.length, certs }]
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
  return { message, describe, context: c, matches }
}
export type Answer = Partial<ReturnType<typeof recommend>> & { message: string; gaps?: number[] }
