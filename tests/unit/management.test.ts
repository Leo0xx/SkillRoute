import { it, expect } from 'vitest'
import { planAssignments, Outdated } from '../../src/domain/assignments'
import { credentialState, currentCredential, today } from '../../src/domain/credentials'
const people = [
  { id: 1, name: 'João Silva', assignments: [{ vendorId: 1 }] },
  { id: 2, name: 'Ana Costa', assignments: [{ vendorId: 2 }] },
]
const vendors = ['Arista Networks', 'Gigamon', 'Veeam', 'Outro'].map((name, i) => ({
  id: i + 1,
  name,
  aliases: [],
  logoKey: null,
  inScope: i !== 3,
}))
const csv = (text: string, replace = false) =>
  planAssignments({ kind: 'csv', csv: 'nome;fabricantes\n' + text, replace }, people, vendors)
it('concilia adição, manutenção e substituição apenas para pessoas listadas', () => {
  expect(csv('Joao Silva;Gigamon').total).toEqual({ add: 1, remove: 0, keep: 1 })
  expect(csv('João Silva;Gigamon\nAna Costa;', true).changes).toEqual([
    { id: 1, name: 'João Silva', add: [2], remove: [1], keep: [] },
  ])
  expect(csv('João Silva;Arista', true).total).toEqual({ add: 0, remove: 0, keep: 1 })
})
it('importa o modelo com BOM, CRLF, cabeçalho em outra ordem e ID que resolve homônimos', () => {
  const doubles = [...people, { ...people[0], id: 3 }]
  const selection = {
    kind: 'csv' as const,
    csv: '\ufeff"fabricantes";"id";"nome"\r\n"Arista Network,Gigamon";"3";"João Silva"\r\n',
    replace: true,
  }
  expect(planAssignments(selection, doubles, vendors).changes[0].id).toBe(3)
  expect(() =>
    planAssignments({ ...selection, csv: 'nome;fabricantes\nJoão Silva;Gigamon' }, doubles, vendors),
  ).toThrow(/ambígua/)
  expect(() =>
    planAssignments({ ...selection, csv: selection.csv.replace('"3"', '"2"') }, doubles, vendors),
  ).toThrow(/ID/)
})
it('bloqueia dados incompletos, fórmulas, marcas indevidas e duplicidades', () => {
  for (const line of [
    'Ana Costa;Veeam',
    'Ana Costa;Outro',
    'Ana Costa;Falso',
    'Ana Costa;=1+2',
    'Ana Costa;',
    'Ana Costa;Arista,Arista Networks',
    'Pessoa;Gigamon',
    'Ana Costa;Gigamon\nAna Costa;Arista',
    'Ana Costa;"Arista',
    'Ana Costa;Gigamon;mais',
  ]) {
    expect(() => csv(line)).toThrow()
  }
})
it('exige dados atuais na edição manual e permite remover todos os vínculos de uma pessoa', () => {
  const selection = { kind: 'person' as const, id: 1, before: [1], vendors: [] }
  expect(planAssignments(selection, people, vendors).total.remove).toBe(1)
  expect(() => planAssignments({ ...selection, before: [] }, people, vendors)).toThrow(Outdated)
  expect(() => planAssignments({ ...selection, vendors: [3] }, people, vendors)).toThrow(/escopo/)
})
const cred = {
  active: true,
  validated: true,
  issuedAt: '2026-11-13T12:00:00.000Z',
  expiresAt: '2026-12-13T12:00:00.000Z',
}
it('considera a validade inclusiva até meia-noite de Brasília e a janela de 30 dias', () => {
  const now = Date.parse('2026-12-14T02:59:59.999Z')
  expect(today(now)).toBe('2026-12-13')
  expect(credentialState(cred, now)).toBe('Próxima do vencimento')
  expect(currentCredential(cred, now)).toBe(true)
  expect(credentialState(cred, now + 1)).toBe('Expirada')
  expect(currentCredential(cred, now + 1)).toBe(false)
  expect(credentialState(cred, Date.parse('2026-11-13T03:00Z'))).toBe('Próxima do vencimento')
  expect(credentialState({ ...cred, issuedAt: '2026-11-01' }, Date.parse('2026-11-12T12:00Z'))).toBe(
    'Ativa',
  )
})
it('separa credenciais sem vencimento de pendentes, futuras e arquivadas', () => {
  const now = Date.parse('2026-11-15T12:00Z')
  expect(credentialState({ ...cred, expiresAt: null }, now)).toBe('Sem vencimento')
  for (const item of [
    { ...cred, validated: false },
    { ...cred, issuedAt: '2026-11-16' },
    { ...cred, active: false },
  ])
    expect(currentCredential(item, now)).toBe(false)
})
