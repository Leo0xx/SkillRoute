// Synthetic, in-memory observations. No database, browser or remote calls.
import { performance } from 'node:perf_hooks'
import { strict as assert } from 'node:assert'
import { planAssignments } from '../src/domain/assignments'
import { brands } from '../src/domain/vendors'
import { project } from '../src/domain/project'
import { filterModel } from '../src/domain/search'
const sequence = <T>(n: number, make: (id: number) => T) =>
  Array.from({ length: n }, (_, i) => make(i + 1))
function observe(label: string, run: () => void) {
  run()
  const times = sequence(5, () => {
    const start = performance.now()
    run()
    return performance.now() - start
  }).sort((a, b) => a - b)
  console.log(label, '· mediana de cinco execuções', times[2].toFixed(1), 'ms')
}
const now = new Date().toISOString()
const timestamps = { active: true, createdAt: now, updatedAt: now }
const people = sequence(1000, (id) => ({
  ...timestamps,
  id,
  name: 'Analista ' + id,
  role: 'Técnico',
  email: null,
  upn: null,
  teamId: 1,
  assignments: [],
}))
const vendors = brands.map((b, i) => ({
  ...timestamps,
  id: i + 1,
  name: b.name,
  logoKey: b.file,
  aliases: b.names || [],
  kind: 'vendor' as const,
  inScope: true,
  parentId: null,
  description: '',
}))
const csv = [
  'id;nome;fabricantes',
  ...people.map((p) => [p.id, p.name, 'Arista,Gigamon,SentinelOne'].join(';')),
].join('\n')
observe('Prévia de 1.000 pessoas e 3.000 vínculos', () => {
  const plan = planAssignments({ kind: 'csv', csv, replace: false }, people, vendors)
  assert.equal(plan.total.add, 3000)
})
const input = {
  directory: false,
  assignments: [],
  departments: [{ id: 1, name: 'Área', active: true }],
  teams: [{ id: 1, name: 'Equipe', active: true, departmentId: 1 }],
  people,
  catalog: vendors,
  types: sequence(10, (id) => ({ id, name: 'Atividade ' + id, active: true })),
  skills: sequence(200, (id) => ({
    id,
    active: true,
    typeId: ((id - 1) % 10) + 1,
    catalogId: Math.ceil(id / 10),
    target: 3,
    required: true,
    reviewDays: 365,
  })),
  assessments: sequence(50000, (id) => ({
    id,
    employeeId: ((id - 1) % 250) + 1,
    competencyId: Math.ceil(id / 250),
    status: 'validated' as const,
    level: id % 5,
    reviewAt: '2099-01-01',
    updatedAt: now,
  })),
  credentials: [],
}
observe('Projeção de 50.000 avaliações', () => assert.equal(project(input).rows.length, 200))
const model = project(input)
observe('Filtro por equipe, nível e status', () =>
  assert.equal(filterModel(model, { team: '1', min: '3', status: 'validated' }).people.length, 100),
)
