import { brands, brandFor } from './vendors'
import { norm } from './metrics'
import type { Model } from './project'
const infrastructure = new Set(['ExaGrid', 'Lenovo', 'Nutanix', 'Parallels', 'Veeam', 'Zadara'])
export const monitored = (name: string) => !infrastructure.has(name)
export function parseRoster(raw: string) {
  const lines = raw
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/)
  if (lines.shift() !== 'nome;fabricantes' || !lines.length || lines.length > 1000)
    throw Error('Esperado nome;fabricantes e até 1.000 pessoas.')
  const seen = new Set<string>()
  const records = lines.map((line, index) => {
    const error = (reason: string) => new Error('Linha ' + (index + 2) + ' · ' + reason)
    const [name, items, ...rest] = line.split(';').map((v) => v.trim().replace(/\s+/g, ' '))
    if (!name || !items || rest.length || name.length > 110 || !/^\p{L}[\p{L}\p{M} .’'-]+$/u.test(name))
      throw error('Nome ou formato inválido.')
    const key = norm(name)
    if (seen.has(key)) throw error('Nome duplicado ou ambíguo.')
    seen.add(key)
    const vendors = items.split(',').map((label) => {
      const brand = brandFor(label.trim())
      if (!brand) throw error('Fabricante desconhecido.')
      if (!monitored(brand.name)) throw error('Fabricante fora do escopo de cibersegurança.')
      return brand.name
    })
    if (new Set(vendors).size !== vendors.length) throw error('Fabricante repetido.')
    return { name, vendors }
  })
  const linked = new Set(records.flatMap((r) => r.vendors))
  return {
    records,
    summary: {
      people: records.length,
      links: records.reduce((sum, r) => sum + r.vendors.length, 0),
      assigned: linked.size,
      tracked: brands.filter((b) => monitored(b.name)).length,
    },
  }
}
export function peopleFor(m: Model, id: number, team?: string) {
  const set = new Set(m.assignments.filter((a) => a.vendorId === id).map((a) => a.employeeId))
  return m.people.filter((p) => set.has(p.id) && (!team || p.teamId === +team))
}
export function vendorsFor(m: Model, id: number) {
  const set = new Set(m.assignments.filter((a) => a.employeeId === id).map((a) => a.vendorId))
  return m.vendors.filter((v) => set.has(v.id))
}
