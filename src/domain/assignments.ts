import { norm } from './metrics'
import { monitored } from './roster'
import { brandFor } from './vendors'

type Vendor = { id: number; name: string; aliases: string[]; inScope: boolean; logoKey: string | null }
export const canAssign = (v: Vendor) => v.inScope && monitored(brandFor(v.name)?.name ?? v.name)
type Person = { id: number; name: string; assignments: { vendorId: number }[] }
export type Selection =
  | { kind: 'person'; id: number; before: number[]; vendors: number[] }
  | { kind: 'csv'; csv: string; replace: boolean }
export type Change = { id: number; name: string; add: number[]; remove: number[]; keep: number[] }
export type Preview = {
  changes: Change[]
  token: string
  total: { add: number; remove: number; keep: number }
}
export class AssignmentError extends Error {}
export class Outdated extends AssignmentError {}
const key = (s: string) => norm(s).replace(/\s+/g, ' ')
const sorted = (ids: number[]) => [...ids].sort((a, b) => a - b)
const reject = (reason: string): never => {
  throw new AssignmentError(reason)
}
function parseCSV(text: string, people: Person[], vendors: Vendor[]) {
  const rows = text
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/)
  // Restricted, single-line, semicolon-separated dialect. Allows the template's quoted fields.
  const fields = (line: string, lineNumber: number) =>
    line.split(';').map((value) => {
      const v = value.trim()
      if (!/^("[^"]*"|[^"]*)$/.test(v)) return reject('Linha ' + lineNumber + ' · Aspas inválidas.')
      const field = v.replace(/^"|"$/g, '').trim()
      if (/^[=+@-]|[\x00-\x1f]/.test(field))
        return reject('Linha ' + lineNumber + ' · Conteúdo inválido.')
      return field
    })
  const header = fields(rows.shift()!, 1).map(key)
  const idCol = header.indexOf('id'),
    nameCol = header.indexOf('nome'),
    vendorCol = header.indexOf('fabricantes')
  if (
    nameCol < 0 ||
    vendorCol < 0 ||
    header.length !== (idCol < 0 ? 2 : 3) ||
    rows.length > 1000 ||
    !rows.length
  )
    return reject(
      'Use as colunas nome e fabricantes, separadas por ponto e vírgula. O ID é opcional. Limite de 1.000 linhas.',
    )
  const byName = new Map<string, Person[]>()
  for (const p of people) {
    const name = key(p.name)
    const list = byName.get(name) ?? []
    list.push(p)
    byName.set(name, list)
  }
  const byBrand = new Map<string, Set<number>>()
  for (const v of vendors) {
    for (const alias of [v.name, ...v.aliases, ...(brandFor(v.name)?.names ?? [])]) {
      const name = key(alias)
      const ids = byBrand.get(name) ?? new Set<number>()
      ids.add(v.id)
      byBrand.set(name, ids)
    }
  }
  const seen = new Set<number>()
  const result = []
  for (const [i, line] of rows.entries()) {
    const err = (reason: string) => reject('Linha ' + (i + 2) + ' · ' + reason)
    const row = fields(line, i + 2)
    if (row.length !== header.length || !row[nameCol]) return err('Confira as colunas e o nome.')
    if (!row[vendorCol]) continue // blank rows of the exported template never remove links
    const id = row[idCol]
    if (id && !/^[1-9]\d*$/.test(id)) return err('ID inválido.')
    const matches = (byName.get(key(row[nameCol])) ?? []).filter((p) => !id || p.id === Number(id))
    if (matches.length !== 1)
      return err('Pessoa ausente, inativa ou ambígua. Confira o ID e o nome em Cadastros.')
    const person = matches[0]
    if (seen.has(person.id)) return err('Pessoa repetida. Agrupe os fabricantes em uma linha.')
    seen.add(person.id)
    const ids = row[vendorCol].split(',').map((label) => {
      const matches = [...(byBrand.get(key(label)) ?? [])]
      if (!label.trim() || matches.length !== 1)
        return err('Fabricante desconhecido, ambíguo ou fora do escopo.')
      return matches[0]
    })
    result.push({ person, ids, line: i + 2 })
  }
  if (!result.length) return reject('Preencha ao menos uma linha com fabricantes.')
  return result
}
export function planAssignments(selection: Selection, people: Person[], catalog: Vendor[]) {
  const vendors = catalog.filter(canAssign)
  const valid = new Set(vendors.map((v) => v.id))
  const selected =
    selection.kind === 'csv'
      ? parseCSV(selection.csv, people, vendors)
      : [
          {
            person: people.find((p) => p.id === selection.id) ?? reject('Colaborador indisponível.'),
            ids: selection.vendors,
            line: 0,
          },
        ]
  const changes: Change[] = selected.map(({ person, ids, line }) => {
    if (ids.some((id) => !valid.has(id))) return reject('Fabricante inválido ou fora do escopo.')
    if (ids.length !== new Set(ids).size)
      return reject((line ? 'Linha ' + line + ' · ' : '') + 'Fabricante repetido.')
    const before = sorted(person.assignments.map((a) => a.vendorId).filter((id) => valid.has(id)))
    if (selection.kind === 'person' && before.join() !== sorted(selection.before).join())
      throw new Outdated('Os vínculos mudaram. Recarregue a página antes de editar.')
    const replace = selection.kind === 'person' || selection.replace
    return {
      id: person.id,
      name: person.name,
      add: sorted(ids.filter((id) => !before.includes(id))),
      remove: before.filter((id) => replace && !ids.includes(id)),
      keep: before.filter((id) => !replace || ids.includes(id)),
    }
  })
  const total = changes.reduce(
    (s, r) => ({
      add: s.add + r.add.length,
      remove: s.remove + r.remove.length,
      keep: s.keep + r.keep.length,
    }),
    { add: 0, remove: 0, keep: 0 },
  )
  return { changes, total }
}
