import { canAssign } from '../domain/assignments'
import { norm } from '../domain/metrics'
import type { Model } from '../domain/project'
import { peopleFor } from '../domain/roster'
import { interpret, missingSubject, recommend, type Context, type Answer } from './recommend'

export function localAnswer(m: Model, question: string, previous?: Context): Answer {
  const q = norm(question)
  if (/baixa cobertura|lacunas|sem cobertura|sem tecnic|sem responsavel/.test(q)) {
    const { context: selected, error } = interpret(m, question)
    // A failed product lookup must never fall back to the entire directory.
    if (!selected && error && error !== missingSubject) return { message: error }
    if (selected?.nodes.some((id) => !m.path(id)[0].inScope))
      return { message: 'Infraestrutura está fora do escopo atual de atendimento e dos alertas.' }
    const roots = selected?.nodes.map((id) => m.path(id)[0].id)
    const tracked = m.vendors.filter((v) => canAssign(v) && (!roots || roots.includes(v.id)))
    const required = m.rows.filter((r) => r.required && (!roots || roots.includes(r.root.id)))
    if ((m.directory && !required.length) || /sem tecnic|sem responsavel/.test(q)) {
      const unassigned = tracked.filter((v) => !peopleFor(m, v.id).length).map((v) => v.id)
      return {
        message: unassigned.length
          ? unassigned.length === 1
            ? '1 fabricante sem técnico indicado.'
            : unassigned.length + ' fabricantes sem técnico indicado.'
          : 'Todos os fabricantes da seleção têm técnico indicado.',
        unassigned,
      }
    }
    const gaps = required.filter((r) => r.count < r.target).sort((a, b) => a.count - b.count)
    return {
      message: gaps.length + ' competências abaixo da meta de cobertura.',
      gaps: gaps.slice(0, 6).map((r) => r.id),
    }
  }
  const result = interpret(m, question, previous)
  if (!result.context) return { message: result.error! }
  const c = result.context
  if (
    c.nodes.length > 6 ||
    c.types.length > 6 ||
    (c.pairs?.length ?? 0) > 12 ||
    c.nodes.some((id) => !m.catalog.some((n) => n.id === id)) ||
    c.types.some((id) => !m.types.some((t) => t.id === id))
  )
    return { message: 'Refine a busca com um produto do catálogo.' }
  const roots = Array.from(new Set(c.nodes.map((id) => m.path(id)[0])))
  if (roots.some((v) => !v.inScope))
    return {
      message:
        'Infraestrutura está fora do escopo atual de atendimento e dos alertas. Consulte o catálogo para ver os produtos.',
    }
  const answer = recommend(m, c)
  if (!m.directory && !m.assignments.length) return answer
  const contacts = roots.map((v) => ({ vendor: v.id, people: peopleFor(m, v.id).map((p) => p.id) }))
  const activity = !!c.types.length || c.min === 4 || c.nodes.some((id) => m.path(id).length > 1)
  if (!m.directory && !/atende|atendimento|vinculad|responsavel/.test(q)) return { ...answer, contacts }
  if (activity)
    return {
      ...answer,
      contacts,
      message: answer.matches.length
        ? answer.message
        : 'Não há avaliação que confirme os requisitos desta consulta.',
    }
  const total = new Set(contacts.flatMap((v) => v.people)).size
  return {
    context: c,
    contacts,
    message:
      total === 0
        ? 'Sem técnico vinculado nesta seleção.'
        : total === 1
          ? '1 técnico vinculado à seleção.'
          : total + ' técnicos vinculados à seleção.',
  }
}
