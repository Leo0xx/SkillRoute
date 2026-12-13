import { z } from 'zod'
import { eligible } from '../domain/metrics'
import type { Model } from '../domain/project'
const id = z.number().int().positive()
export const scopeSchema = z
  .object({
    department: id.optional(),
    team: id.optional(),
    certification: z.string().trim().min(2).max(110).optional(),
  })
  .strict()
export type Scope = z.infer<typeof scopeSchema>
export function currentCredential(c: Model['credentials'][number], now: number) {
  return Date.parse(c.issuedAt) <= now && (!c.expiresAt || Date.parse(c.expiresAt) > now)
}

// Keep the same population for results, gap counts and assisted alternatives.
export function scopeModel(m: Model, s: Scope, now = Date.now()): Model {
  if (!s.department && !s.team && !s.certification) return m
  const allowedTeams = new Set(
    m.teams
      .filter((t) => (!s.department || t.departmentId === s.department) && (!s.team || s.team === t.id))
      .map((t) => t.id),
  )
  const certified = new Set(
    m.credentials
      .filter((c) => c.name === s.certification && currentCredential(c, now))
      .map((c) => c.employeeId),
  )
  const people = m.people.filter(
    (p) => allowedTeams.has(p.teamId) && (!s.certification || certified.has(p.id)),
  )
  const ids = new Set(people.map((p) => p.id))
  const rows = m.rows.map((r) => {
    const grades = r.grades.filter((a) => ids.has(a.employeeId))
    return { ...r, grades, count: grades.filter((a) => eligible(a, 3, now)).length }
  })
  return {
    ...m,
    people,
    assignments: m.assignments.filter((a) => ids.has(a.employeeId)),
    rows,
    assessments: m.assessments.filter((a) => ids.has(a.employeeId)),
    credentials: m.credentials.filter((c) => ids.has(c.employeeId)),
  }
}
