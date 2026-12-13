import { useEffect, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Minus, Plus, ArrowDownUp, ChevronDown, ChevronRight, Pencil } from 'lucide-react'
import { useApp, Select, GradeBadge } from '@/components/shared'
import { VendorMark } from '@/components/vendor-mark'
import { GradeEditor } from './matrix-tools'
import { eligible, levels, statuses, date } from '@/domain/metrics'
import type { Person, Row, Item } from '@/domain/project'
export function Table({ rows, people }: { rows: Row[]; people: Person[] }) {
  const { open, go, m, data, params } = useApp()
  const group = params.group || 'vendor'
  const [collapsed, collapse] = useState<Set<number>>(new Set())
  const [quick, toggleQuick] = useState(false)
  const [selected, choose] = useState<{ person: Person; row: Row } | null>(null)
  const edit =
    quick &&
    data.write &&
    selected &&
    people.some((p) => p.id === selected.person.id) &&
    rows.some((r) => r.id === selected.row.id)
      ? selected
      : null
  const all = new Set(m.assessments.map((a) => a.employeeId + '-' + a.competencyId))
  const ref = useRef<HTMLDivElement>(null)
  const [dense, compact] = useState(false),
    [sort, order] = useState(false),
    [size, set] = useState(110)
  const sorted = sort ? rows.slice().sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')) : rows
  const groups = new Map<number, { node: Item; rows: Row[] }>()
  for (const row of sorted) {
    const node =
      group === 'product' ? (row.nodes.find((n) => n.kind === 'product') ?? row.item) : row.root
    if (!groups.has(node.id)) groups.set(node.id, { node, rows: [] })
    groups.get(node.id)!.rows.push(row)
  }
  const items: (Row | { node: Item; rows: Row[] })[] = []
  if (group === 'none') items.push(...sorted)
  else
    for (const bucket of groups.values()) {
      items.push(bucket)
      if (!collapsed.has(bucket.node.id)) items.push(...bucket.rows)
    }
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
        <div className="flex wrap">
          <Select
            label="Agrupamento"
            all={false}
            value={group}
            items={[
              ['vendor', 'Por fabricante'],
              ['product', 'Por produto'],
              ['none', 'Sem agrupamento'],
            ]}
            onChange={(v) => {
              collapse(new Set())
              go('skills', { ...params, group: v }, true)
            }}
          />
          {group !== 'none' && (
            <button
              className="link"
              onClick={() => collapse(collapsed.size ? new Set() : new Set(groups.keys()))}
            >
              {collapsed.size ? 'Expandir grupos' : 'Recolher grupos'}
            </button>
          )}
        </div>
        {data.write && (
          <button
            className={'btn ' + (quick ? 'chosen' : '')}
            aria-pressed={quick}
            onClick={() => {
              toggleQuick(!quick)
              choose(null)
            }}
          >
            <Pencil />
            Edição rápida
          </button>
        )}
      </div>
      {quick &&
        data.write &&
        (edit ? (
          <GradeEditor
            key={edit.row.id + '-' + edit.person.id}
            p={edit.person}
            row={edit.row}
            grade={m.assessments.find(
              (a) => a.employeeId === edit.person.id && a.competencyId === edit.row.id,
            )}
            close={() => choose(null)}
          />
        ) : (
          <small>Selecione uma célula para editar o nível e o status aqui.</small>
        ))}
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
        aria-rowcount={items.length + 1}
      >
        <div style={{ minWidth: 'max-content' }}>
          <div className="matrixRow fixed" role="row" aria-rowindex={1}>
            <div className="first" role="columnheader" aria-sort={sort ? 'ascending' : 'none'}>
              <button onClick={() => order(!sort)}>
                Competência <ArrowDownUp />
              </button>
            </div>
            {people.map((p) => (
              <div role="columnheader" style={{ width: size }} key={p.id}>
                <button
                  onClick={() =>
                    go('people', {
                      id: String(p.id),
                      ...(rows.length === 1 ? { skill: String(rows[0].id) } : {}),
                    })
                  }
                >
                  {p.name}
                </button>
              </div>
            ))}
          </div>
          <div style={{ height: virt.getTotalSize(), position: 'relative' }}>
            {virt.getVirtualItems().map((v) => {
              const r = items[v.index]
              if ('node' in r) {
                const id = r.node.id,
                  closed = collapsed.has(id)
                return (
                  <div
                    key={'g' + id}
                    aria-rowindex={v.index + 2}
                    className="matrixGroup"
                    role="row"
                    style={{ position: 'absolute', top: v.start, height }}
                  >
                    <div role="cell" aria-colspan={people.length + 1}>
                      <button
                        aria-expanded={!closed}
                        onClick={() => {
                          const next = new Set(collapsed)
                          if (closed) next.delete(id)
                          else next.add(id)
                          collapse(next)
                        }}
                      >
                        {closed ? <ChevronRight /> : <ChevronDown />}
                        <VendorMark node={r.rows[0].root} />
                        {group === 'product' && r.node.parentId ? r.rows[0].root.name + ' · ' : ''}
                        {r.node.name}
                        <small>{r.rows.length}</small>
                      </button>
                    </div>
                  </div>
                )
              }
              return (
                <div
                  aria-rowindex={v.index + 2}
                  className="matrixRow"
                  key={r.id}
                  role="row"
                  style={{ position: 'absolute', top: v.start, height }}
                >
                  <div role="rowheader" className="first">
                    <button title={r.label} onClick={() => open({ kind: 'details', row: r })}>
                      {dense ? (
                        r.item.name + ' · ' + r.type.name
                      ) : (
                        <span>
                          {r.item.name}
                          <small>
                            {group === 'none' ? r.root.name + ' · ' : ''}
                            {r.type.name}
                          </small>
                        </span>
                      )}
                    </button>
                  </div>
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
                      <div role="cell" key={p.id} style={{ width: size }}>
                        <button
                          title={tip}
                          aria-label={
                            (a
                              ? String(a.level) + (eligible(a, 0) ? '' : '•')
                              : filtered
                                ? '···'
                                : '—') +
                            ' · ' +
                            tip
                          }
                          className={edit?.person.id === p.id && edit.row.id === r.id ? 'editing' : ''}
                          onClick={() =>
                            quick && data.write
                              ? choose({ person: p, row: r })
                              : open({ kind: 'grade', person: p, row: r })
                          }
                        >
                          {filtered ? (
                            <span aria-label="Fora dos filtros">···</span>
                          ) : (
                            <GradeBadge a={a} />
                          )}
                          {a && !eligible(a, 0) && <sup>•</sup>}
                        </button>
                      </div>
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
