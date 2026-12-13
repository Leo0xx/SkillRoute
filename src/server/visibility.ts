import { project } from '../domain/project'
import type { Json, readAll } from './repository'
import type { Prisma } from '../generated/client/client'

// Project operational records again on the server. Inactive records remain editable locally.
type Payload = Json<Awaited<ReturnType<typeof readAll>>>
export function activeOnly(input: Payload): Payload {
  const { departments, teams, people, assignments, catalog, types, rows, assessments, credentials } =
    project(input)
  const identifiers = (records: { id: number }[]) => new Set(records.map((r) => r.id))
  const visible = new Map(
    Object.entries({
      employee: identifiers(people),
      team: identifiers(teams),
      department: identifiers(departments),
      catalog: identifiers(catalog),
      skill: identifiers(rows),
      type: identifiers(types),
      assessment: identifiers(assessments),
      credential: identifiers(credentials),
    }),
  )
  return {
    departments,
    teams,
    people,
    catalog,
    types,
    assignments,
    assessments,
    credentials,
    skills: input.skills.filter((s) => visible.get('skill')!.has(s.id)),
    history: input.history,
    events: input.events.filter((e) => visible.get(e.entity)?.has(e.entityId)),
  }
}

export async function activeAssessment(tx: Prisma.TransactionClient, id: number) {
  const assessment = await tx.assessment.findFirst({
    where: {
      id,
      employee: { active: true, team: { active: true, department: { active: true } } },
      competency: { active: true, type: { active: true } },
    },
    select: { competency: { select: { catalogId: true } } },
  })
  if (!assessment) return false
  let node: number | null = assessment.competency.catalogId
  const visited = new Set<number>()
  while (node !== null) {
    if (visited.has(node)) return false
    visited.add(node)
    const item: { parentId: number | null } | null = await tx.catalog.findUnique({
      where: { id: node, active: true, inScope: true },
      select: { parentId: true },
    })
    if (!item) return false
    node = item.parentId
  }
  return true
}
