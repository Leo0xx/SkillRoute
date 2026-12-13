import { currentCredential } from './credentials'
import { norm, eligible } from './metrics'
import type { Model, Row, Person } from './project'
export type Filters = Partial<
  Record<
    | 'columns'
    | 'valid'
    | 'department'
    | 'team'
    | 'person'
    | 'vendor'
    | 'product'
    | 'module'
    | 'type'
    | 'min'
    | 'status'
    | 'updated'
    | 'cert'
    | 'q'
    | 'skill'
    | 'gap'
    | 'node',
    string
  >
>
export const match = (v: string | undefined, n: number | string | undefined) => !v || v === String(n)
export function inNode(r: Row, id: number) {
  return r.nodes.some((n) => n.id === id)
}
export function contains(str: string, q = '') {
  return norm(str).includes(norm(q))
}
export function filterModel(m: Model, f: Filters) {
  const columns = f.columns ? new Set(f.columns.split(',').map(Number)) : null
  const people = m.people.filter(
    (p) =>
      (!columns || columns.has(p.id)) &&
      match(f.team, p.teamId) &&
      match(f.person, p.id) &&
      match(f.department, m.teams.find((t) => t.id === p.teamId)?.departmentId) &&
      (!f.cert ||
        m.credentials.some((c) => c.employeeId === p.id && c.name === f.cert && currentCredential(c))),
  )
  const personIds = new Set(people.map((p) => p.id))
  const restricted = f.min || f.status || f.updated
  const rows = m.rows
    .filter(
      (r) =>
        match(f.vendor, r.root.id) &&
        match(f.type, r.typeId) &&
        match(f.skill, r.id) &&
        [f.product, f.module, f.node].every((n) => !n || inNode(r, Number(n))) &&
        contains(r.label + ' ' + r.nodes.flatMap((n) => n.aliases).join(' '), f.q),
    )
    .map((r) => {
      const grades = r.grades.filter(
        (a) =>
          personIds.has(a.employeeId) &&
          (!f.valid || eligible(a, 0)) &&
          a.level >= Number(f.min || 0) &&
          match(f.status, a.status) &&
          (!f.updated || a.updatedAt >= f.updated),
      )
      return { ...r, grades, count: grades.filter((a) => eligible(a)).length }
    })
    .filter(
      (r) =>
        (!restricted || r.grades.length) &&
        (!f.gap || (r.required && r.count < r.target && (f.gap !== 'critical' || r.count <= 1))),
    )
  if (!restricted) return { rows, people }
  const matching = new Set<number>()
  for (const row of rows) for (const grade of row.grades) matching.add(grade.employeeId)
  return { rows, people: people.filter((p) => matching.has(p.id)) }
}
export function titleFor(p: Person, m: Model) {
  return m.teams.find((t) => t.id === p.teamId)?.name
}
