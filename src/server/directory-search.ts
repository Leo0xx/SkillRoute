import { normalize } from './clarify'
import { canAssign } from '../domain/assignments'
import { norm } from '../domain/metrics'
import type { Model } from '../domain/project'
import { peopleFor, vendorsFor } from '../domain/roster'
import { interpret, missingSubject, recommend, type Context, type Answer } from './recommend'

function byPerson(m: Model, question: string): Answer | undefined {
  const q = normalize(question)
  const name =
    q.match(
      /^(?:(?:quais|que) (?:sao os )?(?:fabricantes|marcas|produtos)|o que) (?:o |a )?(.+?) (?:atende|atendem)$/,
    )?.[1] ??
    q.match(
      /^(?:(?:quais|que) (?:sao )?)?(?:os )?(?:fabricantes|marcas|vinculos) (?:do|da|de) (.+)$/,
    )?.[1]
  if (!name) return
  const exact = m.people.filter((p) => normalize(p.name) === name)
  const matches = exact.length ? exact : m.people.filter((p) => normalize(p.name).split(' ')[0] === name)
  if (matches.length !== 1)
    return {
      message: matches.length
        ? 'Há mais de uma pessoa com esse nome. Informe o nome completo.'
        : 'Não encontrei essa pessoa nos filtros atuais. Confira o nome no diretório.',
    }
  const p = matches[0]
  const vendors = vendorsFor(m, p.id)
    .filter(canAssign)
    .map((v) => v.id)
  return {
    message: vendors.length
      ? vendors.length === 1
        ? '1 fabricante vinculado.'
        : vendors.length + ' fabricantes vinculados.'
      : 'Sem fabricante vinculado.',
    portfolio: { person: p.id, vendors },
  }
}

export function localAnswer(m: Model, question: string, previous?: Context): Answer {
  if (m.directory || m.assignments.length) {
    const portfolio = byPerson(m, question)
    if (portfolio) return portfolio
  }
  const q = norm(question)
  if (/baixa cobertura|lacunas|sem cobertura|sem tecnic|sem responsave/.test(q)) {
    const { context: selected, error, suggestions } = interpret(m, question)
    // A failed product lookup must never fall back to the entire directory.
    if (!selected && error && error !== missingSubject) return { message: error, suggestions }
    if (selected?.nodes.some((id) => !m.path(id)[0].inScope))
      return { message: 'Infraestrutura está fora do escopo atual de atendimento e dos alertas.' }
    const roots = selected?.nodes.map((id) => m.path(id)[0].id)
    const tracked = m.vendors.filter((v) => canAssign(v) && (!roots || roots.includes(v.id)))
    const required = m.rows.filter(
      (r) =>
        r.required &&
        (!selected ||
          (selected.pairs
            ? selected.pairs.some(
                (pair) =>
                  r.nodes.some((n) => n.id === pair.node) && (!pair.type || pair.type === r.typeId),
              )
            : selected.nodes.some((id) => r.nodes.some((n) => n.id === id)) &&
              (!selected.types.length || selected.types.includes(r.typeId)))),
    )
    if ((m.directory && !required.length && !selected) || /sem tecnic|sem responsave/.test(q)) {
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
    if (!required.length) return { message: 'Não há metas obrigatórias de cobertura para esta seleção.' }
    const gaps = required.filter((r) => r.count < r.target).sort((a, b) => a.count - b.count)
    return {
      message: gaps.length + ' competências abaixo da meta de cobertura.',
      gaps: gaps.slice(0, 6).map((r) => r.id),
    }
  }
  const result = interpret(m, question, previous)
  if (!result.context) return { message: result.error, suggestions: result.suggestions }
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
