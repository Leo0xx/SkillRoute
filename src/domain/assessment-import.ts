import type { Model } from './project'
import { norm, levels } from './metrics'

export type Sheet = { name: string; header: string[]; lines: { line: number; cells: string[] }[] }
export type Mapping = { layout: 'matrix' | 'table'; skill: number; person: number; level: number }
export type Entry = { line: number; skill: string; person: string; level: string }
export type Policy = 'create' | 'update' | 'both'
export type Batch = { entries: Entry[]; policy: Policy; format: 'csv' | 'xlsx' }
export const maxEntries = 5000
export const maxBytes = 2000000
export class SheetError extends Error {}
const key = (v: string) => norm(v).replace(/\s+/g, ' ')
export function guessMapping(sheet: Sheet): Mapping {
  const find = (names: string[]) => sheet.header.findIndex((h) => names.includes(key(h)))
  const person = find(['colaborador', 'tecnico', 'nome', 'pessoa', 'analista', 'email', 'e-mail'])
  const level = find(['nivel', 'nota', 'grau'])
  const skill = find(['competencia', 'atividade', 'skill'])
  return {
    layout: person >= 0 && level >= 0 ? 'table' : 'matrix',
    skill: Math.max(0, skill),
    person,
    level,
  }
}

export function entriesFor({ header, lines }: Sheet, mapping: Mapping) {
  const { layout, skill, person, level } = mapping
  const columns = layout === 'table' ? [skill, person, level] : [skill]
  if (new Set(columns).size !== columns.length || columns.some((n) => !header[n]))
    throw new SheetError('Escolha uma coluna diferente para cada campo.')
  const entries: Entry[] = []
  const push = (line: number, skill: string, person: string, level: string) => {
    if (entries.length >= maxEntries)
      throw new SheetError('Divida o arquivo em lotes de até 5.000 notas.')
    entries.push({ line, skill, person, level })
  }
  for (const { line, cells } of lines) {
    if (layout === 'table') {
      if (cells[level]) push(line, cells[skill], cells[person], cells[level])
    } else {
      header.forEach((name, index) => {
        if (index !== skill && cells[index]) push(line, cells[skill], name, cells[index])
      })
    }
  }
  if (!entries.length) throw new SheetError('Não há níveis preenchidos nas colunas selecionadas.')
  return entries
}

const skillKey = (v: string) => key(v).replace(/\s*[>›·]\s*/g, ' › ')
export function parseLevel(v: string) {
  const value = key(v)
  return levels.findIndex(
    (label, n) => value === String(n) || value === norm(label) || value === n + ' · ' + norm(label),
  )
}

function index<T>(values: T[], names: (v: T) => string[]) {
  const map = new Map<string, T | null>()
  for (const value of values)
    for (const name of new Set(names(value))) {
      map.set(name, map.has(name) ? null : value)
    }
  return map
}

export const outcomes = {
  create: 'Criar',
  update: 'Atualizar',
  same: 'Sem alteração',
  skip: 'Ignorada',
  invalid: 'Corrigir',
}
export type Outcome = keyof typeof outcomes
export type Decision = {
  action: Outcome
  reason?: string
  employeeId?: number
  competencyId?: number
  assessmentId?: number
  reviewDays?: number
  previous?: string | null
  before?: number
  status?: string
  next?: number
  name?: string
  label?: string
}
export type Review = { decisions: Decision[]; counts: Record<Outcome, number>; token: string }

export function planGrades(m: Model, { entries, policy }: Batch) {
  const people = index(m.people, (p) => [key(p.name), '#' + p.id, ...(p.email ? [key(p.email)] : [])])
  const skills = index(m.rows, (r) => [skillKey(r.label), '#' + r.id])
  const current = new Map(m.assessments.map((a) => [a.employeeId + '-' + a.competencyId, a]))
  const seen = new Map<string, { line: number; level: number }>()
  const decisions = entries.map(({ line, person, skill, level }): Decision => {
    const invalid = (reason: string): Decision => ({ action: 'invalid', reason })
    if ([person, skill, level].some((v) => /^[=+@-]|[\x00-\x1f]/.test(v.trim())))
      return invalid('Conteúdo inválido ou fórmula.')
    const p = people.get(key(person))
    const r = skills.get(skillKey(skill))
    if (p === null) return invalid('Nome ambíguo. Use o e-mail ou #ID.')
    if (!p) return invalid('Pessoa ausente ou inativa.')
    if (!r) return invalid('Competência ausente, inativa ou ambígua. Confira o caminho do catálogo.')
    const next = parseLevel(level)
    if (next < 0) return invalid('Nível desconhecido. Use de 0 a 4 ou o nome do nível.')
    const id = p.id + '-' + r.id
    const old = current.get(id)
    const change = {
      employeeId: p.id,
      competencyId: r.id,
      name: p.name,
      label: r.label,
      assessmentId: old?.id,
      reviewDays: r.reviewDays,
      previous: old?.updatedAt ?? null,
      before: old?.level,
      status: old?.status,
      next,
    }
    const dup = seen.get(id)
    if (dup)
      return dup.level === next
        ? { ...change, action: 'skip', reason: 'Repetida na linha ' + dup.line + '.' }
        : invalid('Nível conflitante com a linha ' + dup.line + '.')
    seen.set(id, { line, level: next })
    if (old?.level === next) return { ...change, action: 'same' }
    if (old && policy === 'create') return { ...change, action: 'skip', reason: 'Avaliação existente.' }
    if (!old && policy === 'update')
      return { ...change, action: 'skip', reason: 'Sem registro anterior.' }
    return { ...change, action: old ? 'update' : 'create' }
  })
  const counts = { create: 0, update: 0, skip: 0, same: 0, invalid: 0 }
  for (const d of decisions) counts[d.action]++
  return { decisions, counts }
}
