import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parseRoster, monitored } from '../../src/domain/roster'
import { brandFor, brands } from '../../src/domain/vendors'

it('normaliza nomes e aliases e aceita CSV do Windows', () => {
  const result = parseRoster('\uFEFFnome;fabricantes\r\nAna  Costa;Arista Network, gigamon, CATO\r\n')
  expect(result.records).toEqual([
    { name: 'Ana Costa', vendors: ['Arista Networks', 'Gigamon', 'Cato Networks'] },
  ])
  expect(result.summary).toEqual({ people: 1, links: 3, assigned: 3, tracked: 21 })
  expect(brandFor('Arista')?.file).toBe('Arista.png')
  expect(brandFor('Arista Networks')?.file).toBe('Arista.png')
  expect(brandFor('Gigamon')?.file).toBe('Gigamon.png')
})
it('rejeita importações ambíguas, incompletas e fora do escopo', () => {
  for (const input of [
    '',
    'Ana Costa;',
    'Ana Costa;Arista,Arista Networks',
    'Ana Costa;RSA\nÁna   Costa;F5',
    'Ana Costa;Inexistente',
    'Ana Costa;RSA;F5',
    '=Ana;RSA',
  ]) {
    expect(() => parseRoster('nome;fabricantes\n' + input)).toThrow()
  }
  const excluded = brands.filter((b) => !monitored(b.name)).map((b) => b.name)
  expect(excluded).toEqual(['ExaGrid', 'Lenovo', 'Nutanix', 'Parallels', 'Veeam', 'Zadara'])
  for (const name of excluded)
    expect(() => parseRoster('nome;fabricantes\nAna Costa;' + name)).toThrow(/fora do escopo/)
})
it('mantém a amostra sintética do laboratório reproduzível', () => {
  const sample = parseRoster(readFileSync('tests/fixtures/directory.csv', 'utf8'))
  expect(sample.summary).toEqual({ people: 8, links: 27, assigned: 20, tracked: 21 })
})
