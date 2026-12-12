import type { Core, Json } from '../server/repository'
import { eligible } from './metrics'
type Input = Json<Core>
export type Person = Input['people'][number]
export type Item = Input['catalog'][number]
export type Grade = Input['assessments'][number]
export function project(data: Input) {
  const teams = data.teams.filter(
    (t) => t.active && data.departments.some((d) => d.id === t.departmentId && d.active),
  )
  const people = data.people.filter((p) => p.active && teams.some((t) => t.id === p.teamId))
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
  const skills = data.skills.filter(
    (s) => s.active && catalog.some((n) => n.id === s.catalogId) && types.some((t) => t.id === s.typeId),
  )
  const assessments = data.assessments.filter(
    (a) => people.some((p) => p.id === a.employeeId) && skills.some((s) => s.id === a.competencyId),
  )
  const credentials = data.credentials.filter(
    (c) =>
      c.active && people.some((p) => p.id === c.employeeId) && catalog.some((n) => n.id === c.catalogId),
  )
  const rows = skills.map((s) => {
    const nodes = path(s.catalogId),
      item = nodes.at(-1)!,
      root = nodes[0],
      type = types.find((t) => t.id === s.typeId)!
    const grades = assessments.filter((a) => a.competencyId === s.id)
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
