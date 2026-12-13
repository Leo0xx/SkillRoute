import { it, expect, describe } from 'vitest'
import { coverage, eligible, risk } from '../../src/domain/metrics'
import { buildTeamsChatUrl } from '../../src/domain/teams'
import { interpret, recommend } from '../../src/server/recommend'
import { project } from '../../src/domain/project'
import { filterModel } from '../../src/domain/search'
import type { Core, Json } from '../../src/server/repository'
import { writable } from '../../src/server/policy'
const base = { active: true },
  stamp = '2026-01-01T00:00:00.000Z'
const m = project({
  directory: false,
  assignments: [],
  departments: [{ ...base, id: 1, name: 'Dept' }],
  teams: [{ ...base, id: 1, name: 'Team', departmentId: 1 }],
  people: [1, 2, 3].map((id) => ({
    id,
    name: 'Pessoa ' + id,
    role: 'Pré-vendas',
    teamId: 1,
    email: 'p' + id + '@example.com',
    upn: 'p' + id + '@example.com',
    createdAt: stamp,
    updatedAt: stamp,
    active: id !== 3,
  })),
  catalog: ['Delinea', 'Endpoint Privilege Management', 'Secret Server'].map((name, i) => ({
    ...base,
    id: i + 1,
    name,
    logoKey: null,
    inScope: true,
    kind: i ? 'product' : 'vendor',
    parentId: i ? 1 : null,
    aliases: i === 1 ? ['EPM'] : [],
    description: '',
    createdAt: stamp,
    updatedAt: stamp,
  })),
  types: [{ ...base, id: 1, name: 'Prova de conceito' }],
  skills: [1, 2].map((id) => ({
    ...base,
    id,
    catalogId: id + 1,
    typeId: 1,
    target: 2,
    required: true,
    reviewDays: 365,
  })),
  credentials: [],
  assessments: [1, 2, 3, 1].map((employeeId, i) => ({
    id: i + 1,
    competencyId: i === 3 ? 2 : 1,
    employeeId,
    status: 'validated',
    reviewAt: '2099-01-01',
    level: i === 1 ? 4 : 3,
    updatedAt: stamp,
  })),
} satisfies Json<Core>)
describe('regras de competências', () => {
  it('exclui opcionais, não transforma ausência de metas em zero', () => {
    expect(coverage([])).toBeNull()
    expect(coverage([...m.rows, { count: 0, target: 1, required: false }])).toBe(50)
    expect(risk(1, 2)).toBe('Crítica')
    expect(risk(1, 1)).toBe('Adequada')
  })
  it('não inclui inativos e permite nível mínimo combinado', () => {
    expect(m.people).toHaveLength(2)
    expect(filterModel(m, { vendor: '1', product: '2', min: '4' }).people.map((p) => p.id)).toEqual([2])
    expect(filterModel(m, { product: '3', status: 'pending' }).people).toHaveLength(0)
  })
  it('distingue nível 0 válido de uma nota ausente, pendente ou vencida', () => {
    expect(eligible({ ...m.assessments[0], level: 0 }, 0)).toBe(true)
    expect(eligible({ ...m.assessments[0], status: 'pending' })).toBe(false)
    expect(eligible({ ...m.assessments[0], reviewAt: stamp }, 3, Date.parse(stamp))).toBe(false)
  })
  it('resolve aliases, mantém contexto, diferencia requisitos parciais', () => {
    const { context } = interpret(m, 'Quem pode fazer uma POC de Delinea EPM?')
    expect(context?.nodes).toEqual([2])
    expect(context?.types).toEqual([1])
    expect(interpret(m, 'E quem faz POC?', context).context?.nodes).toEqual([2])
    expect(recommend(m, context!).matches[0].id).toBe(2)
    expect(recommend(m, { ...context!, nodes: [2, 3] }).matches.map((k) => [k.id, k.complete])).toEqual([
      [1, true],
      [2, false],
    ])
  })
})
it('codifica UPN e mensagem e recusa destinatários fictícios e parâmetros inválidos', () => {
  const msg = 'Olá! A & B? #1'
  const url = new URL(buildTeamsChatUrl('p+test@empresa.com.br', msg)!)
  expect(url.origin + url.pathname).toBe('https://teams.microsoft.com/l/chat/0/0')
  expect(url.searchParams.get('users')).toBe('p+test@empresa.com.br')
  expect(url.searchParams.get('message')).toBe(msg)
  for (const addr of ['a@example.com', 'a@sub.example.org', 'a@b.test', 'a@b.invalid', 'a?b@host.net'])
    expect(buildTeamsChatUrl(addr, msg)).toBeNull()
  expect(buildTeamsChatUrl('p@empresa.com.br', msg, 'xx')).toBeNull()
})
it('bloqueia escrita sem uma configuração local explícita', () => {
  expect(writable(new Request('http://outro.invalid', { headers: { host: 'outro.invalid' } }))).toBe(
    false,
  )
})
import { validatedCall } from '../../src/server/provider'
it('aceita uma única ferramenta de consulta com IDs e níveis permitidos', () => {
  const payload = (name: string, attributes: object) => ({
    choices: [
      { message: { tool_calls: [{ function: { name, arguments: JSON.stringify(attributes) } }] } },
    ],
  })
  const request = { nodes: [2], types: [1], min: 3 }
  expect(validatedCall(m, payload('searchAnalysts', request))).toEqual(request)
  expect(() => validatedCall(m, payload('update', request))).toThrow()
  expect(() => validatedCall(m, payload('searchAnalysts', { ...request, nodes: [999] }))).toThrow()
  expect(() => validatedCall(m, payload('searchAnalysts', { ...request, unsafe: true }))).toThrow()
})

import { scopeModel } from '../../src/server/scope'
import { contextSchema } from '../../src/server/recommend'
it('mantém células vazias para a primeira avaliação e aplica o recorte por coluna', () => {
  const selection = filterModel(m, { person: '2' })
  expect(selection.rows).toHaveLength(2)
  expect(selection.rows[1].grades).toHaveLength(0)
  expect(filterModel(m, { columns: '2' }).people.map((p) => p.id)).toEqual([2])
})
it('separa atividades por produto e identifica quando dividir a demanda', () => {
  const model = {
    ...m,
    types: [...m.types, { id: 2, name: 'Demonstração', active: true }],
    rows: [
      { ...m.rows[0], grades: m.rows[0].grades.filter((a) => a.employeeId === 2) },
      { ...m.rows[1], typeId: 2, type: { id: 2, name: 'Demonstração', active: true } },
    ],
  }
  const c = interpret(model, 'POC de EPM e demonstração de Secret Server').context!
  expect(c.pairs).toEqual([
    { node: 2, type: 1 },
    { node: 3, type: 2 },
  ])
  const answer = recommend(model, c)
  expect(answer.split).toBe(true)
  expect(answer.matches.map((x) => x.missing.length)).toEqual([1, 1])
  expect(answer.matches.every((x) => !x.complete)).toBe(true)
  expect(contextSchema.safeParse({ ...c, pairs: [{ node: 999, type: 1 }] }).success).toBe(false)
  expect(contextSchema.safeParse({ ...c, min: 1 }).success).toBe(false)
  expect(interpret(model, 'POC de EPM e conhecimento em Secret Server').context?.pairs?.[1].type).toBe(0)
  expect(interpret(model, 'E uma POC de outro produto?', c).error).toBeTruthy()
  expect(interpret(model, 'POC de EPM e demo de Desconhecido').error).toBeTruthy()
})
it('filtra o conjunto de candidatos por equipe, departamento e vigência sem inferir nível da certificação', () => {
  const cert = {
    ...base,
    id: 1,
    name: 'Curso',
    validated: true,
    identifier: null,
    evidence: null,
    verificationUrl: null,
    updatedAt: stamp,
    employeeId: 1,
    catalogId: 2,
    issuedAt: stamp,
    expiresAt: '2027-01-01',
  }
  const model = { ...m, credentials: [cert] }
  const now = Date.parse('2026-10-01')
  const filtered = scopeModel(model, { team: 1, department: 1, certification: 'Curso' }, now)
  expect(filtered.people.map((p) => p.id)).toEqual([1])
  expect(filtered.rows[0].count).toBe(1)
  expect(recommend(filtered, { nodes: [2], types: [1], min: 4 }).matches).toEqual([])
  for (const other of [Date.parse('2028-01-01'), Date.parse('2025-01-01')]) {
    expect(scopeModel(model, { certification: 'Curso' }, other).people).toHaveLength(0)
  }
  expect(scopeModel(model, { department: 2, team: 1 }, now).people).toHaveLength(0)
})

import { activeOnly } from '../../src/server/visibility'
it('leitura exclui descendentes e eventos de um fabricante desativado', () => {
  const d = {
    departments: m.departments,
    directory: false,
    assignments: m.assignments,
    teams: m.teams,
    people: m.people,
    types: m.types,
    assessments: m.assessments,
    credentials: m.credentials,
    skills: m.rows,
    history: [],
    catalog: m.catalog.map((n) => ({ ...n, active: n.id !== 1 })),
    events: [
      { id: 1, date: stamp, source: 'Teste', entity: 'assessment', entityId: 1, action: 'Registro' },
    ],
  }
  const visible = activeOnly(d)
  expect(visible.catalog).toHaveLength(0)
  expect(visible.skills).toHaveLength(0)
  expect(visible.assessments).toHaveLength(0)
  expect(visible.events).toHaveLength(0)
  expect(visible.people).toHaveLength(2)
})

import { localAnswer } from '../../src/server/directory-search'
it('distingue o vínculo de atendimento da recomendação de um especialista', () => {
  const directory = { ...m, assignments: [{ employeeId: 1, vendorId: 1 }], rows: [], assessments: [] }
  expect(localAnswer(directory, 'Quem atende Delinea?').contacts).toEqual([{ vendor: 1, people: [1] }])
  expect(localAnswer(directory, 'Quem faz POC de Delinea?').matches).toEqual([])
  expect(localAnswer(directory, 'POC de Delinea ProdutoDesconhecido').contacts).toBeUndefined()
  expect(localAnswer(directory, 'Delinea está sem técnico?').unassigned).toEqual([])
  expect(scopeModel(directory, { team: 99 }).assignments).toEqual([])
})
it('mantém o catálogo sem contar vínculos de inativos ou competências fora do escopo', () => {
  const data = {
    ...m,
    skills: m.rows,
    assignments: [
      { employeeId: 1, vendorId: 1 },
      { employeeId: 3, vendorId: 1 },
    ],
    people: [...m.people, { ...m.people[0], id: 3, active: false }],
  }
  expect(project(data).assignments).toEqual([{ employeeId: 1, vendorId: 1 }])
  const filtered = project({ ...data, catalog: m.catalog.map((c) => ({ ...c, inScope: c.id !== 1 })) })
  expect(filtered.catalog).toHaveLength(3)
  expect(filtered.rows).toEqual([])
  expect(filtered.assignments).toEqual([])
  expect(filtered.assessments).toEqual([])
  expect(localAnswer(filtered, 'Delinea está sem técnico?').message).toMatch(/fora do escopo/)
})

it('recusa termos extras, inclusive antes do fabricante, depois do produto e em lacunas', () => {
  const d = { ...m, directory: true, assignments: [{ employeeId: 1, vendorId: 1 }] }
  for (const q of [
    'POC de Xpto da Delinea',
    'Quem atende Delinea EPM Xpto?',
    'Xpto está sem técnico?',
    'Lacunas de Xpto da Delinea',
    'Quem não conhece Delinea?',
  ]) {
    const answer = localAnswer(d, q)
    expect(answer.contacts, q).toBeUndefined()
    expect(answer.matches, q).toBeUndefined()
    expect(answer.unassigned, q).toBeUndefined()
    expect(answer.gaps, q).toBeUndefined()
  }
  expect(localAnswer(d, 'Quem atende Delinea hoje?').contacts?.[0].people).toEqual([1])
  expect(localAnswer(d, 'Quem faz POC de Xpto da Delinea?').suggestions).toHaveLength(2)
  expect(localAnswer(m, 'Lacunas de Delinea EPM').gaps).toEqual([])
  expect(localAnswer(m, 'Lacunas de Secret Server').gaps).toEqual([2])
})

it('mantém o nível e só reaproveita o produto se existir no outro fabricante', () => {
  const d = project({
    ...m,
    skills: m.rows,
    catalog: [
      ...m.catalog,
      { ...m.catalog[0], id: 10, name: 'Outro' },
      { ...m.catalog[2], parentId: 10, id: 11 },
    ],
  })
  const answer = localAnswer(d, 'Especialista em POC de Secret Server')
  expect(answer.matches).toBeUndefined()
  expect(answer.suggestions).toHaveLength(2)
  const first = localAnswer(d, answer.suggestions![0].question)
  expect(first.context).toMatchObject({ nodes: [3], min: 4, types: [1] })
  expect(localAnswer(d, 'E na Outro?', first.context).context).toMatchObject({
    nodes: [11],
    min: 4,
    types: [1],
  })
  const c = interpret(d, 'POC de Delinea EPM').context!
  expect(localAnswer(d, 'E na Outro?', c).context).toBeUndefined()
  expect(localAnswer(d, 'E na Outro?', c).suggestions).toHaveLength(1)
  expect(localAnswer(d, 'E uma POC Xpto?', c).context).toBeUndefined()
})

it('busca inversa só retorna vínculos de uma pessoa inequívoca nos filtros', () => {
  const d = { ...m, directory: true, assignments: [{ employeeId: 1, vendorId: 1 }] }
  expect(localAnswer(d, 'Quais fabricantes Pessoa atende?').message).toMatch(/nome completo/)
  expect(localAnswer(d, 'Quais fabricantes Pessoa 1 atende?').portfolio).toEqual({
    person: 1,
    vendors: [1],
  })
  expect(localAnswer(d, 'Vínculos de Pessoa 2').portfolio?.vendors).toEqual([])
  expect(localAnswer(d, 'O que Pessoa 3 atende?').portfolio).toBeUndefined()
  expect(localAnswer(scopeModel(d, { team: 900 }), 'O que Pessoa 1 atende?').portfolio).toBeUndefined()
})

import { planGrades } from '../../src/domain/assessment-import'
it('concilia nomes, IDs, e-mail, duplicatas e políticas de substituição', () => {
  const entries = [
    { line: 2, person: '#1', skill: '#1', level: '0' },
    { line: 3, person: 'p1@example.com', skill: '#1', level: 'Sem conhecimento' },
    { line: 4, person: 'Pessoa 2', skill: m.rows[1].label, level: 'Especialista' },
    { line: 5, person: 'Pessoa 2', skill: '#1', level: '4' },
  ]
  const batch = { entries, format: 'csv' as const, policy: 'create' as const }
  expect(planGrades(m, batch).counts).toEqual({ create: 1, update: 0, skip: 2, same: 1, invalid: 0 })
  expect(planGrades(m, { ...batch, policy: 'both' }).counts).toEqual({
    create: 1,
    update: 1,
    skip: 1,
    same: 1,
    invalid: 0,
  })
  expect(planGrades(m, { ...batch, policy: 'update' }).counts).toEqual({
    create: 0,
    update: 1,
    skip: 2,
    same: 1,
    invalid: 0,
  })
  const invalid = [
    { ...entries[0], level: '1' },
    { ...entries[0], level: '6' },
    { ...entries[0], person: 'Pessoa 3' },
    { ...entries[0], person: '=1' },
    { ...entries[0], skill: 'Outra' },
  ]
  expect(planGrades(m, { ...batch, entries: [...entries, ...invalid] }).counts.invalid).toBe(5)
})
