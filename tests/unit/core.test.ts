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
