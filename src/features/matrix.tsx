import { useEffect, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Download, SlidersHorizontal, Share2, Bookmark, Plus, Minus, ArrowDownUp } from 'lucide-react'
import {
  useApp,
  Modal,
  Select,
  Empty,
  Contact,
  PersonLink,
  GradeBadge,
  SearchBox,
  download,
  type Params,
} from '@/components/shared'
import type { Person, Row } from '@/domain/project'
import { date, statuses, levels, eligible, coverage, pct, risk } from '@/domain/metrics'
import { filterModel, inNode } from '@/domain/search'
import { Heatmap } from './dashboard'
export function GradeModal({ p, row }: { p: Person; row: Row }) {
  const { save, data } = useApp()
  const a = data.assessments.find((a) => a.competencyId === row.id && a.employeeId === p.id)
  const [history, set] = useState<
    {
      level: number
      status: keyof typeof statuses
      date: string
      notes: string
      evidence: string
      source: string
    }[]
  >([])
  const [error, fail] = useState(''),
    [busy, wait] = useState(false)
  useEffect(() => {
    if (a)
      fetch('/api/history?id=' + a.id)
        .then((r) => {
          if (!r.ok) throw Error()
          return r.json()
        })
        .then(set)
        .catch(() => fail('Histórico indisponível.'))
  }, [a])
  return (
    <Modal drawer title="Avaliação de competência">
      <PersonLink p={p} row={row} />
      <p>{row.label}</p>
      <div className="flex">
        <GradeBadge a={a} />
        {a ? levels[a.level] + ' · ' + statuses[a.status] : 'Não avaliado'}
      </div>
      {a && (
        <small>
          Atualizada em {date(a.updatedAt)} · Revisão em {date(a.reviewAt)}
        </small>
      )}
      <Contact p={p} row={row} />
      {error && <p role="alert">{error}</p>}
      {data.write && (!a || history.length > 0) && (
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault()
            wait(true)
            const form = Object.fromEntries(new FormData(e.currentTarget))
            try {
              await save({
                ...form,
                level: Number(form.level),
                entity: 'assessment',
                employeeId: p.id,
                competencyId: row.id,
                previous: a?.updatedAt || null,
              })
            } catch (err) {
              fail((err as Error).message)
              wait(false)
            }
          }}
        >
          <label>
            Nível
            <select name="level" required defaultValue={a?.level ?? ''}>
              <option value="" disabled>
                Selecione o nível
              </option>
              {levels.map((v, i) => (
                <option key={v} value={i}>
                  {i} · {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select name="status" defaultValue={a?.status || 'pending'}>
              {Object.entries(statuses).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Observações
            <textarea name="notes" maxLength={800} defaultValue={history[0]?.notes} />
          </label>
          <label>
            Evidência
            <input name="evidence" maxLength={400} defaultValue={history[0]?.evidence} />
          </label>
          <button className="btn primary" disabled={busy}>
            Salvar avaliação
          </button>
        </form>
      )}
      <h3>Histórico</h3>
      {history.map((h, i) => (
        <div className="line" key={i}>
          {levels[h.level]} · {statuses[h.status]}
          <small>
            {date(h.date)} · {h.source}
          </small>
          {h.notes && <p>{h.notes}</p>}
          {h.evidence && <small>{h.evidence}</small>}
        </div>
      ))}
      {!a && <small>Sem avaliações anteriores.</small>}
    </Modal>
  )
}
export function Matrix() {
  const { m, params: f, page, go, notify, data } = useApp()
  const gaps = page === 'gaps',
    analytics = page !== 'skills'
  const [more, toggle] = useState(false)
  const [saved, store] = useState('')
  useEffect(() => store(localStorage.getItem('filters') || ''), [])
  const { people, rows: filteredRows } = filterModel(m, { ...f, gap: gaps ? f.gap || 'all' : f.gap })
  const rows = f.uncovered
    ? filteredRows.filter(
        (r) =>
          r.required &&
          r.nodes.some(
            (n) =>
              n.kind === 'product' &&
              !filteredRows.some((x) => x.required && x.count && inNode(x, n.id)),
          ),
      )
    : filteredRows
  function change(o: Params) {
    go(page, { ...f, ...o }, true)
  }
  const products = m.products.filter((n) => !f.vendor || String(n.parentId) === f.vendor)
  const view = f.view || (analytics ? 'coverage' : 'table')
  function select(key: string, label: string, items: [number | string, string][], reset: Params = {}) {
    return (
      <Select
        value={f[key]}
        label={label}
        items={items}
        onChange={(v) => change({ [key]: v, ...reset })}
      />
    )
  }
  const named = (items: { id: number; name: string }[]): [number, string][] =>
    items.map((n) => [n.id, n.name])
  const exportData = () =>
    download(
      page,
      analytics
        ? [
            ['Competência', 'Aptos', 'Meta', 'Situação'],
            ...rows.map((r) => [r.label, r.count, r.target, risk(r.count, r.target)]),
          ]
        : [
            ['Competência', ...people.map((p) => p.name)],
            ...rows.map((r) => [
              r.label,
              ...people.map((p) => r.grades.find((a) => a.employeeId === p.id)?.level ?? ''),
            ]),
          ],
    )
  return (
    <>
      <div className="heading">
        <div>
          <h1>{gaps ? 'Lacunas de conhecimento' : analytics ? 'Cobertura técnica' : 'Skills Matrix'}</h1>
          <p>
            {gaps
              ? 'Priorize atividades abaixo da meta de profissionais autônomos.'
              : analytics
                ? 'Avaliações validadas e vigentes de profissionais ativos.'
                : 'Compare competências e encontre quem pode atender à demanda.'}
          </p>
        </div>
        <div className="flex">
          <button
            className="btn"
            onClick={() =>
              navigator.clipboard.writeText(location.href).then(() => notify('Link copiado.'))
            }
          >
            <Share2 />
            Compartilhar
          </button>
          <button className="btn primary" onClick={exportData}>
            <Download />
            Exportar CSV
          </button>
        </div>
      </div>
      <section className="panel stack">
        <div className="toolbar">
          <SearchBox placeholder="Buscar competência" value={f.q || ''} change={(q) => change({ q })} />
          {select('vendor', 'Fabricante', named(m.vendors), { product: '', module: '' })}
          {select('product', 'Produto', named(products), { module: '' })}
          {select('type', 'Competência', named(m.types))}
          {!analytics &&
            select(
              'min',
              'Nível mínimo',
              levels.map((v, i) => [i, v]),
            )}
          <button className={'btn ' + (more ? 'chosen' : '')} onClick={() => toggle(!more)}>
            <SlidersHorizontal />
            Filtros
          </button>
          <button
            className="icon"
            title="Salvar filtros neste navegador"
            onClick={() => {
              const v = JSON.stringify(f)
              localStorage.filters = v
              store(v)
              notify('Filtros salvos neste navegador.')
            }}
          >
            <Bookmark />
          </button>
          {saved && (
            <button className="link" onClick={() => go(page, JSON.parse(saved), true)}>
              Restaurar
            </button>
          )}
        </div>
        {(more || f.team || f.status || f.person || f.department || f.module || f.cert || f.updated) && (
          <div className="toolbar">
            {select('department', 'Departamento', named(data.departments.filter((d) => d.active)), {
              team: '',
              person: '',
            })}
            {select(
              'team',
              'Equipe',
              named(m.teams.filter((t) => !f.department || String(t.departmentId) === f.department)),
              { person: '' },
            )}
            {select(
              'person',
              'Colaborador',
              named(m.people.filter((p) => !f.team || String(p.teamId) === f.team)),
            )}
            {select(
              'module',
              'Módulo',
              named(
                m.catalog.filter(
                  (n) =>
                    n.kind === 'module' &&
                    (!f.product || m.path(n.id).some((x) => String(x.id) === f.product)),
                ),
              ),
            )}
            {!analytics && select('status', 'Validação', Object.entries(statuses), { valid: '' })}
            {select(
              'cert',
              'Certificação',
              [...new Set(m.credentials.map((c) => c.name))].map((n) => [n, n]),
            )}
            {!analytics && (
              <label className="flex">
                Desde{' '}
                <input
                  aria-label="Atualizado desde"
                  type="date"
                  value={f.updated || ''}
                  onChange={(e) => change({ updated: e.target.value })}
                />
              </label>
            )}
          </div>
        )}
        <div className="flex between wrap">
          <div className="tabs">
            {(analytics
              ? [
                  ['coverage', 'Detalhes'],
                  ['heat', 'Mapa de calor'],
                ]
              : [
                  ['table', 'Tabela'],
                  ['tree', 'Árvore'],
                  ['heat', 'Mapa de calor'],
                ]
            ).map(([k, v]) => (
              <button key={k} className={view === k ? 'chosen' : ''} onClick={() => change({ view: k })}>
                {v}
              </button>
            ))}
          </div>
          <small>
            {rows.length} {rows.length === 1 ? 'competência' : 'competências'} · {people.length}{' '}
            {people.length === 1 ? 'pessoa' : 'pessoas'}{' '}
            {analytics && !gaps && ' · ' + pct(coverage(rows))}
          </small>
          {f.uncovered && <span className="pill">Produtos sem cobertura</span>}
          {f.valid && (
            <button className="link" onClick={() => change({ valid: '' })}>
              Somente vigentes ×
            </button>
          )}
          {Object.keys(f).some((k) => k !== 'view') && (
            <button className="link" onClick={() => go(page, { view }, true)}>
              Limpar filtros
            </button>
          )}
        </div>
        {(f.skill || f.node || f.gap === 'critical') && (
          <p className="hint">
            {f.skill
              ? m.rows.find((r) => String(r.id) === f.skill)?.label
              : f.node
                ? m.catalog.find((n) => String(n.id) === f.node)?.name
                : 'Somente competências críticas'}
          </p>
        )}
        {!rows.length || !people.length ? (
          <Empty />
        ) : view === 'heat' ? (
          <Heatmap rows={rows} />
        ) : view === 'tree' ? (
          <Tree rows={rows} />
        ) : analytics ? (
          <Coverage rows={rows} />
        ) : (
          <Table rows={rows} people={people} />
        )}
      </section>
    </>
  )
}
function Table({ rows, people }: { rows: Row[]; people: Person[] }) {
  const { open, go, m } = useApp()
  const all = new Set(m.assessments.map((a) => a.employeeId + '-' + a.competencyId))
  const ref = useRef<HTMLDivElement>(null)
  const [dense, compact] = useState(false),
    [sort, order] = useState(false),
    [size, set] = useState(110)
  const items = sort ? rows.slice().sort((a, b) => a.label.localeCompare(b.label)) : rows
  const height = dense ? 40 : 58
  const virt = useVirtualizer({
    count: items.length,
    getScrollElement: () => ref.current,
    estimateSize: () => height,
    overscan: 6,
  })
  useEffect(() => {
    virt.measure()
  }, [height, virt])
  return (
    <>
      <div className="flex between wrap">
        <div className="levelLegend">
          {levels.map((v, i) => (
            <span key={v}>
              <i style={{ background: 'var(--l' + i + ')' }} />
              {i} {v}
            </span>
          ))}
          <span>— Não avaliado</span>
        </div>
        <div className="flex">
          <button className="icon" title="Reduzir colunas" onClick={() => set(Math.max(84, size - 12))}>
            <Minus />
          </button>
          <button className="icon" title="Ampliar colunas" onClick={() => set(Math.min(210, size + 12))}>
            <Plus />
          </button>
          <button className="link" onClick={() => compact(!dense)}>
            {dense ? 'Confortável' : 'Compactar'}
          </button>
        </div>
      </div>
      <div
        ref={ref}
        className="matrix"
        role="table"
        aria-label="Matriz de competências"
        aria-rowcount={rows.length + 1}
      >
        <div style={{ minWidth: 'max-content' }}>
          <div className="matrixRow fixed" role="row">
            <button className="first" role="columnheader" onClick={() => order(!sort)}>
              Competência <ArrowDownUp />
            </button>
            {people.map((p) => (
              <button
                role="columnheader"
                style={{ width: size }}
                key={p.id}
                onClick={() =>
                  go('people', {
                    id: String(p.id),
                    ...(rows.length === 1 ? { skill: String(rows[0].id) } : {}),
                  })
                }
              >
                {p.name}
              </button>
            ))}
          </div>
          <div style={{ height: virt.getTotalSize(), position: 'relative' }}>
            {virt.getVirtualItems().map((v) => {
              const r = items[v.index]
              return (
                <div
                  className="matrixRow"
                  key={r.id}
                  role="row"
                  style={{ position: 'absolute', top: v.start, height }}
                >
                  <button
                    className="first"
                    title={r.label}
                    onClick={() => open({ kind: 'details', row: r })}
                  >
                    {dense ? (
                      r.item.name + ' · ' + r.type.name
                    ) : (
                      <span>
                        {r.item.name}
                        <small>
                          {r.root.name} · {r.type.name}
                        </small>
                      </span>
                    )}
                  </button>
                  {people.map((p) => {
                    const a = r.grades.find((a) => a.employeeId === p.id)
                    const filtered = !a && all.has(p.id + '-' + r.id)
                    const tip =
                      p.name +
                      ' · ' +
                      r.label +
                      ' · ' +
                      (a
                        ? levels[a.level] + ' · ' + statuses[a.status] + ' · ' + date(a.updatedAt)
                        : filtered
                          ? 'Fora dos filtros'
                          : 'Não avaliado')
                    return (
                      <button
                        title={tip}
                        aria-label={tip}
                        key={p.id}
                        style={{ width: size }}
                        onClick={() => open({ kind: 'grade', person: p, row: r })}
                      >
                        {filtered ? (
                          <span aria-label="Fora dos filtros">···</span>
                        ) : (
                          <GradeBadge a={a} />
                        )}
                        {a && !eligible(a, 0) && <sup>•</sup>}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <small>
        • Avaliação sem validação vigente. ··· Fora dos filtros. Selecione uma célula para ver detalhes e
        histórico.
      </small>
    </>
  )
}
function Tree({ rows }: { rows: Row[] }) {
  const { m, open } = useApp()
  const [expanded, set] = useState(false)
  function node(id: number) {
    const n = m.catalog.find((n) => n.id === id)!
    return (
      <details key={id} open={expanded}>
        <summary>{n.name}</summary>
        {m.catalog
          .filter((x) => x.parentId === id && rows.some((r) => inNode(r, x.id)))
          .map((x) => node(x.id))}
        {rows
          .filter((r) => r.catalogId === id)
          .map((r) => (
            <details key={r.id} open={expanded}>
              <summary>
                {r.type.name} · {r.grades.length}
              </summary>
              {r.grades.map((a) => {
                const p = m.people.find((p) => p.id === a.employeeId)!
                return (
                  <div className="line flex between" key={a.id}>
                    <PersonLink p={p} row={r} />
                    <button onClick={() => open({ kind: 'grade', person: p, row: r })}>
                      <GradeBadge a={a} /> {levels[a.level]}
                    </button>
                    <Contact p={p} row={r} compact />
                  </div>
                )
              })}
            </details>
          ))}
      </details>
    )
  }
  return (
    <div className="tree">
      <button className="link" onClick={() => set(!expanded)}>
        {expanded ? 'Recolher todos' : 'Expandir todos'}
      </button>
      {[...new Set(rows.map((r) => r.root.id))].map(node)}
    </div>
  )
}
function Coverage({ rows }: { rows: Row[] }) {
  const { m, open } = useApp()
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>Competência</th>
            <th>Aptos / meta</th>
            <th>Situação</th>
            <th>Autônomos e especialistas</th>
            <th>Assistidos</th>
          </tr>
        </thead>
        <tbody>
          {rows
            .slice()
            .sort((a, b) => a.count - b.count)
            .map((r) => {
              const list = (min: number) =>
                r.grades
                  .filter((a) => eligible(a, min) && (min !== 2 || a.level === 2))
                  .map((a) => m.people.find((p) => p.id === a.employeeId)?.name)
                  .join(', ') || '—'
              return (
                <tr key={r.id}>
                  <td>
                    <button className="link" onClick={() => open({ kind: 'details', row: r })}>
                      {r.label}
                    </button>
                  </td>
                  <td>
                    {r.count} / {r.target}
                  </td>
                  <td>
                    <span
                      className={'pill ' + (r.count >= r.target ? 'good' : r.count ? 'warn' : 'danger')}
                    >
                      {r.required ? risk(r.count, r.target) : 'Opcional'}
                    </span>
                  </td>
                  <td>{list(3)}</td>
                  <td>{list(2)}</td>
                </tr>
              )
            })}
        </tbody>
      </table>
    </div>
  )
}
