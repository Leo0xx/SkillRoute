import type { Core, Json } from '../server/repository'
import { eligible } from './metrics'
type Input = Json<Core>
export type Person = Input['people'][number]
export type Item = Input['catalog'][number]
export type Grade = Input['assessments'][number]
export function project(data: Input) {
  const departments = data.departments.filter((d) => d.active)
  const activeDepartments = new Set(departments.map((d) => d.id))
  const teams = data.teams.filter((t) => t.active && activeDepartments.has(t.departmentId))
  const activeTeams = new Set(teams.map((t) => t.id))
  const people = data.people.filter((p) => p.active && activeTeams.has(p.teamId))
  const activePeople = new Set(people.map((p) => p.id))
  const byId = new Map(data.catalog.map((c) => [c.id, c]))
  function path(id: number) {
    const list: Item[] = []
    let node = byId.get(id)
    while (node && !list.includes(node)) {
      list.unshift(node)
      node = node.parentId ? byId.get(node.parentId) : undefined
    }
    return list
  }
  const catalog = data.catalog.filter((n) => path(n.id).every((n) => n.active))
  const types = data.types.filter((t) => t.active)
  const activeCatalog = new Set(catalog.filter((n) => path(n.id)[0].inScope).map((n) => n.id))
  const assignments = data.assignments.filter(
    (a) =>
      activePeople.has(a.employeeId) &&
      activeCatalog.has(a.vendorId) &&
      byId.get(a.vendorId)?.kind === 'vendor',
  )
  const activeTypes = new Map(types.map((t) => [t.id, t]))
  const skills = data.skills.filter(
    (s) => s.active && activeCatalog.has(s.catalogId) && activeTypes.has(s.typeId),
  )
  const bySkill = new Map(skills.map((s) => [s.id, [] as Grade[]]))
  const assessments = data.assessments.filter((a) => {
    const bucket = bySkill.get(a.competencyId)
    if (!bucket || !activePeople.has(a.employeeId)) return false
    bucket.push(a)
    return true
  })
  const credentials = data.credentials.filter(
    (c) => c.active && activePeople.has(c.employeeId) && activeCatalog.has(c.catalogId),
  )
  const rows = skills.map((s) => {
    const nodes = path(s.catalogId),
      item = nodes.at(-1)!,
      root = nodes[0],
      type = activeTypes.get(s.typeId)!
    const grades = bySkill.get(s.id)!
    return {
      ...s,
      nodes,
      item,
      root,
      type,
      grades,
      count: grades.filter((a) => eligible(a)).length,
      label: nodes.map((n) => n.name).join(' › ') + ' · ' + type.name,
    }
  })
  return {
    directory: data.directory,
    assignments,
    departments,
    people,
    catalog,
    credentials,
    types,
    teams,
    assessments,
    rows,
    path,
    vendors: catalog.filter((c) => c.kind === 'vendor'),
    products: catalog.filter((c) => c.kind === 'product'),
  }
}
export type Model = ReturnType<typeof project>
export type Row = Model['rows'][number]
