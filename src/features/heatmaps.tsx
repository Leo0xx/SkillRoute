import { MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { useApp, Select, GradeBadge, Empty, PersonLink, Modal } from '@/components/shared'
import { eligible, levels, statuses } from '@/domain/metrics'
import type { Person, Row } from '@/domain/project'
import { VendorMark } from '@/components/vendor-mark'
import { Heatmap } from './dashboard'

export function MatrixHeatmap({ rows, people }: { rows: Row[]; people: Person[] }) {
  const { params, go, page, open } = useApp()
  const axis = params.axis || 'products'
  const [selected, select] = useState<{ person: Person; group: Row[] } | null>(null)
  const groupByVendor = axis === 'vendors'
  const vendors = new Map<number, Row[]>()
  for (const r of rows) {
    if (!vendors.has(r.root.id)) vendors.set(r.root.id, [])
    vendors.get(r.root.id)!.push(r)
  }
  const groups = groupByVendor ? [...vendors.values()] : rows.map((r) => [r])
  const detail = selected?.group.flatMap((r) =>
    r.grades.filter((a) => a.employeeId === selected.person.id).map((a) => ({ a, r })),
  )
  return (
    <>
      <div className="flex wrap between">
        <Select
          label="Eixos do mapa"
          all={false}
          value={axis}
          onChange={(v) => go(page, { ...params, axis: v }, true)}
          items={[
            ['products', 'Produtos × atividades'],
            ['skills', 'Competências × pessoas'],
            ['vendors', 'Fabricantes × pessoas'],
          ]}
        />
        <small>
          {axis === 'products'
            ? rows.some((r) => r.required)
              ? 'Profissionais aptos · Cor indica cumprimento da meta quando definida'
              : 'Profissionais aptos · Sem metas de cobertura'
            : groupByVendor
              ? 'Atividades com autonomia validada por pessoa'
              : 'Níveis de 0 a 4 · Traço indica ausência de nota nos filtros atuais'}
        </small>
      </div>
      {axis === 'products' ? (
        <Heatmap rows={rows} />
      ) : (
        <div className="scroll heatGrid">
          <table className="heat">
            <thead>
              <tr>
                <th>{groupByVendor ? 'Fabricante ou área' : 'Competência'}</th>
                {people.map((p) => (
                  <th key={p.id}>
                    <button
                      className="link"
                      title={'Ver ' + p.name}
                      onClick={() => go('people', { id: String(p.id) })}
                    >
                      {p.name}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => {
                const r = group[0]
                return (
                  <tr key={r.id}>
                    <td>
                      <div className="flex">
                        <VendorMark node={r.root} />
                        <span>
                          {groupByVendor ? r.root.name : r.item.name}
                          {!groupByVendor && (
                            <small>
                              {r.root.name} · {r.type.name}
                            </small>
                          )}
                        </span>
                      </div>
                    </td>
                    {people.map((p) => {
                      const grades = group.flatMap((r) => r.grades.filter((a) => a.employeeId === p.id))
                      const a = grades[0],
                        count = grades.filter((a) => eligible(a)).length
                      const summary = groupByVendor
                        ? count + ' de ' + group.length + ' atividades com autonomia validada'
                        : a
                          ? levels[a.level] + ' · ' + statuses[a.status]
                          : 'Sem nota nesta seleção'
                      const label =
                        p.name + ' · ' + (groupByVendor ? r.root.name : r.label) + ' · ' + summary
                      return (
                        <td key={p.id}>
                          <button
                            className={
                              groupByVendor
                                ? 'heatCell h' + Math.ceil((4 * count) / group.length)
                                : 'gradeCell'
                            }
                            title={label}
                            aria-label={label}
                            onClick={() =>
                              groupByVendor
                                ? select({ person: p, group })
                                : open({ kind: 'grade', row: r, person: p })
                            }
                          >
                            {groupByVendor ? count : <GradeBadge a={a} />}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {selected && (
        <Modal title={selected.group[0].root.name} drawer close={() => select(null)}>
          <PersonLink p={selected.person} />
          <small>Competências avaliadas nos filtros atuais</small>
          {detail?.map(({ r, a }) => (
            <div className="line flex" key={r.id}>
              <button
                className="result"
                onClick={() => {
                  select(null)
                  open({ kind: 'grade', row: r, person: selected.person })
                }}
              >
                <span>
                  {r.item.name} · {r.type.name}
                  <small>{eligible(a) ? 'Autonomia validada' : statuses[a.status]}</small>
                </span>
                <GradeBadge a={a} />
              </button>
              {selected.person.upn && (
                <button
                  className="icon"
                  title="Contatar pelo Teams"
                  onClick={() => {
                    select(null)
                    open({ kind: 'contact', person: selected.person, row: r })
                  }}
                >
                  <MessageCircle />
                </button>
              )}
            </div>
          ))}
          {!detail?.length && <Empty />}
        </Modal>
      )}
    </>
  )
}
