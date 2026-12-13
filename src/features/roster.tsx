import { useState } from 'react'
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  ChevronRight,
  Download,
  Grid2x2,
  Link2,
  Package,
  UserRoundSearch,
  Users,
} from 'lucide-react'
import { useApp, Avatar, SearchBox, Empty, download } from '@/components/shared'
import { VendorMark } from '@/components/vendor-mark'
import { peopleFor, vendorsFor } from '@/domain/roster'
import { contains } from '@/domain/search'
import type { Item, Person } from '@/domain/project'

export function AssignedVendors({ p }: { p: Person }) {
  const { m, go } = useApp()
  return (
    <div className="flex wrap brandLinks">
      {vendorsFor(m, p.id).map((v) => (
        <button key={v.id} className="vendorLink" onClick={() => go('products', { id: String(v.id) })}>
          <VendorMark node={v} />
          {v.name}
        </button>
      ))}
    </div>
  )
}
function VendorName({ v }: { v: Item }) {
  const { go } = useApp()
  return (
    <button className="vendorName" onClick={() => go('products', { id: String(v.id) })}>
      <VendorMark node={v} />
      {v.name}
    </button>
  )
}
function PersonTag({ p }: { p: Person }) {
  const { go } = useApp()
  return (
    <button className="personTag" onClick={() => go('people', { id: String(p.id) })}>
      <Avatar p={p} />
      {p.name}
    </button>
  )
}
function directoryRows(m: ReturnType<typeof useApp>['m']) {
  return m.vendors
    .filter((v) => v.inScope)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map((v) => ({ v, people: peopleFor(m, v.id) }))
}
export function DirectoryDashboard() {
  const { m, go } = useApp()
  const [q, set] = useState('')
  const all = directoryRows(m)
  const pending = all.filter((r) => !r.people.length)
  const staffed = all.length - pending.length
  const rows = all.filter(({ v, people }) =>
    contains([v.name, ...v.aliases, ...people.map((p) => p.name)].join(' '), q),
  )
  const cards = [
    ['Técnicos', m.people.length, Users, 'people', {}],
    ['Fabricantes atendidos', staffed, Package, 'coverage', {}],
    ['Vínculos', m.assignments.length, Link2, 'skills', { view: 'assignments' }],
    ['Sem técnico', pending.length, UserRoundSearch, 'gaps', {}],
  ] as const
  return (
    <>
      <div className="kpis">
        {cards.map(([title, value, Icon, page, params], i) => (
          <button className={'panel kpi tone' + i} key={title} onClick={() => go(page, params)}>
            <div className="flex">
              <span className="tile">
                <Icon />
              </span>
              {title}
              <ArrowUpRight className="up" />
            </div>
            <div className="flex between">
              <strong>
                {value}
                {i === 1 && <span className="denominator"> / {all.length}</span>}
              </strong>
              {i === 1 && (
                <div className="track">
                  <div style={{ width: (100 * staffed) / all.length + '%' }} />
                </div>
              )}
            </div>
          </button>
        ))}
      </div>
      <div className="directoryLayout">
        <section className="panel">
          <div className="panelHead wrap">
            <h2>Atendimento por fabricante</h2>
            <button onClick={() => go('skills', { view: 'assignments' })}>
              <Grid2x2 /> Ver matriz
            </button>
          </div>
          <SearchBox value={q} change={set} placeholder="Buscar fabricante ou técnico" />
          <div className="rosterRows">
            {rows.map(({ v, people }) => (
              <div className="rosterRow" key={v.id}>
                <VendorName v={v} />
                <div className="flex wrap">
                  {people.map((p) => (
                    <PersonTag p={p} key={p.id} />
                  ))}
                  {!people.length && <span className="pill warn">Sem técnico</span>}
                </div>
              </div>
            ))}
            {!rows.length && <Empty />}
          </div>
        </section>
        <div className="rosterSide stack">
          <section className="panel">
            <div className="panelHead">
              <h2>Equipe técnica</h2>
              <button onClick={() => go('people')}>
                Ver todos <ChevronRight />
              </button>
            </div>
            {m.people.map((p) => {
              const count = vendorsFor(m, p.id).length
              return (
                <button
                  className="result line"
                  key={p.id}
                  onClick={() => go('people', { id: String(p.id) })}
                >
                  <span className="flex">
                    <Avatar p={p} />
                    <span>
                      {p.name}
                      <small>
                        {count} {count === 1 ? 'fabricante' : 'fabricantes'}
                      </small>
                    </span>
                  </span>
                  <ChevronRight />
                </button>
              )
            })}
          </section>
          <section className="panel">
            <div className="panelHead">
              <h2>Atribuições pendentes</h2>
              <button onClick={() => go('gaps')}>
                Ver <ArrowRight />
              </button>
            </div>
            {pending.map(({ v }) => (
              <VendorName v={v} key={v.id} />
            ))}
            {!pending.length && <small>Todos os fabricantes em escopo têm técnico.</small>}
          </section>
        </div>
      </div>
    </>
  )
}
export function RosterView() {
  const { m, page, go, params: f } = useApp()
  const matrix = page === 'skills'
  const gaps = page === 'gaps'
  const all = directoryRows(m)
  const rows = all.filter(
    ({ v, people }) =>
      (!gaps || !people.length) &&
      (!f.vendor || v.id === +f.vendor) &&
      contains([v.name, ...v.aliases, ...people.map((p) => p.name)].join(' '), f.q),
  )
  const people = m.people
  const title = matrix ? 'Skills Matrix' : gaps ? 'Fabricantes sem técnico' : 'Cobertura por fabricante'
  return (
    <div className="stack">
      <div className="heading">
        <div>
          <h1>{title}</h1>
          <p>
            Cibersegurança · {rows.length} de {all.length} fabricantes no escopo
          </p>
        </div>
        <button
          className="btn primary"
          disabled={!rows.length}
          onClick={() =>
            download('vinculos', [
              ['Fabricante', ...people.map((p) => p.name)],
              ...rows.map((r) => [
                r.v.name,
                ...people.map((p) => (r.people.includes(p) ? 'Vinculado' : '')),
              ]),
            ])
          }
        >
          <Download />
          Exportar CSV
        </button>
      </div>
      <section className="panel stack">
        <div className="flex wrap between">
          <div className="tabs">
            <button className="chosen" aria-current="page" disabled>
              Vínculos
            </button>
            <button onClick={() => go(page, { view: matrix ? 'table' : 'coverage' })}>
              Competências
            </button>
          </div>
          <SearchBox
            placeholder="Buscar fabricante ou técnico"
            value={f.q || ''}
            change={(q) => go(page, { ...f, view: 'assignments', q }, true)}
          />
        </div>
        <small>
          Vínculos indicam atendimento ao fabricante. O nível técnico depende de uma avaliação por
          competência.
        </small>
        {rows.length ? (
          matrix ? (
            <div className="scroll assignments">
              <table aria-label="Técnicos por fabricante">
                <thead>
                  <tr>
                    <th>Fabricante</th>
                    {people.map((p) => (
                      <th key={p.id}>
                        <button onClick={() => go('people', { id: String(p.id) })}>
                          <Avatar p={p} />
                          {p.name}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ v, people: linked }) => (
                    <tr key={v.id}>
                      <th>
                        <VendorName v={v} />
                      </th>
                      {people.map((p) => (
                        <td key={p.id}>
                          {linked.includes(p) ? (
                            <button
                              className="assigned"
                              title={p.name + ' · ' + v.name}
                              onClick={() => go('people', { id: String(p.id) })}
                            >
                              <Check />
                            </button>
                          ) : (
                            <span className="unassigned" aria-label="Sem vínculo">
                              —
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div>
              {rows.map(({ v, people }) => (
                <div key={v.id} className="rosterRow">
                  <VendorName v={v} />
                  <div className="flex wrap">
                    {people.map((p) => (
                      <PersonTag key={p.id} p={p} />
                    ))}
                    {!people.length && <span className="pill warn">Sem técnico indicado</span>}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <Empty>
            {gaps && !f.q
              ? 'Todos os fabricantes do escopo têm técnico.'
              : 'Nenhum resultado para esta seleção.'}
          </Empty>
        )}
      </section>
    </div>
  )
}
