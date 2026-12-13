import { DirectoryDashboard } from './roster'
import { Evolution } from './history'
import { useState } from 'react'
import {
  Users,
  ArrowUpRight,
  ArrowRight,
  ShieldCheck,
  ChartPie,
  TriangleAlert,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Info,
} from 'lucide-react'
import { useApp, Empty, Select, type Params } from '@/components/shared'
import { coverage, levels, number, pct, eligible, date } from '@/domain/metrics'
import { VendorMark } from '@/components/vendor-mark'
import type { Row } from '@/domain/project'
import { filterModel, inNode } from '@/domain/search'
function Waves() {
  return (
    <svg className="waves" viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="mesh">
          <stop stopColor="#9e96ff" stopOpacity="0" />
          <stop offset=".32" stopColor="#9983fc" />
          <stop offset=".65" stopColor="#6848ff" />
          <stop offset="1" stopColor="#6eafff" />
        </linearGradient>
      </defs>
      {Array.from({ length: 43 }, (_, i) => (
        <path
          key={i}
          d={`M-10 ${88 + i * 1.1} C 123 ${108 - i * 2.9},148 ${-65 + i * 4.6},275 ${52 + i * 1.7} S 450 ${142 - i * 5},620 ${5 + i * 3}`}
          fill="none"
          stroke="url(#mesh)"
          strokeWidth=".9"
          opacity=".54"
        />
      ))}
    </svg>
  )
}
export function Spark({ points, id }: { points: number[]; id: string }) {
  const min = Math.min(...points),
    range = Math.max(...points) - min || 1
  const pts = points.map((n, i) => [(i * 100) / (points.length - 1), 33 - (28 * (n - min)) / range])
  const line = pts
    .map(([x, y], i) =>
      i
        ? 'C' + (x - 3) + ' ' + pts[i - 1][1] + ' ' + (x - 4) + ' ' + y + ' ' + x + ' ' + y
        : 'M' + x + ' ' + y,
    )
    .join(' ')
  return (
    <svg className="spark" viewBox="0 0 100 40" aria-hidden>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".25" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
        </linearGradient>
      </defs>
      <path d={line + 'L100 40H0Z'} fill={'url(#' + id + ')'} />
      <path d={line} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  )
}
export function Distribution({ rows }: { rows: Row[] }) {
  const grades = rows.flatMap((r) => r.grades),
    total = grades.length
  let acc = 0
  const slices = [4, 3, 2, 1, 0].map((level) => {
    const n = grades.filter((a) => a.level === level).length,
      share = (100 * n) / (total || 1),
      start = acc
    acc += share
    return { n, level, share, start }
  })
  return (
    <div className="donutBox">
      <div className="donut">
        <svg viewBox="0 0 120 120">
          {slices.map((s) => (
            <circle
              key={s.level}
              cx="60"
              cy="60"
              r="51"
              pathLength={100}
              fill="none"
              stroke={'var(--l' + s.level + ')'}
              strokeWidth="15"
              strokeDasharray={Math.max(0.001, s.share - 0.68) + ' 100'}
              strokeDashoffset={-s.start}
              transform="rotate(-90 60 60)"
            >
              <title>
                {levels[s.level]} · {s.n}
              </title>
            </circle>
          ))}
        </svg>
        <div>
          <b>{number(total)}</b>
          <small>Avaliações</small>
        </div>
      </div>
      <div className="legend">
        {slices.map((s) => (
          <div key={s.level} title={s.n + ' avaliações'}>
            <i style={{ background: 'var(--l' + s.level + ')' }} />
            {levels[s.level]}
            <b>{Math.round(s.share)}%</b>
          </div>
        ))}
      </div>
    </div>
  )
}
export function Heatmap({ rows, small = false }: { rows: Row[]; small?: boolean }) {
  const { m, open } = useApp()
  const items = m.catalog
    .filter((n) => rows.some((r) => r.catalogId === n.id))
    .slice(0, small ? 6 : undefined)
  const types = m.types
    .filter((t) => rows.some((r) => r.typeId === t.id))
    .slice(0, small ? 4 : undefined)
  return items.length ? (
    <div className="scroll">
      <table className="heat">
        <thead>
          <tr>
            <th>Produto</th>
            {types.map((t) => (
              <th key={t.id}>
                {(
                  {
                    'Apresentação técnica': 'Apresent.',
                    'Prova de conceito': 'POC',
                    Demonstração: 'Demo',
                    Implementação: 'Implant.',
                  } as Record<string, string>
                )[t.name] || t.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((n) => (
            <tr key={n.id}>
              <td
                title={m
                  .path(n.id)
                  .map((x) => x.name)
                  .join(' › ')}
              >
                {n.name}
                {!small && n.parentId && <small>{m.path(n.id)[0].name}</small>}
              </td>
              {types.map((t) => {
                const r = rows.find((r) => r.typeId === t.id && r.catalogId === n.id)
                return (
                  <td key={t.id}>
                    {r ? (
                      <button
                        className={
                          'heatCell h' +
                          (r.required ? Math.min(Math.floor((3 * r.count) / r.target), 4) : 0)
                        }
                        aria-label={
                          r.label +
                          ' · ' +
                          r.count +
                          ' aptos · ' +
                          (r.required ? 'Meta ' + r.target : 'Sem meta')
                        }
                        title={r.label + ' · ' + (r.required ? 'Meta ' + r.target : 'Sem meta')}
                        onClick={() => open({ kind: 'details', row: r })}
                      >
                        {r.count}
                      </button>
                    ) : (
                      '—'
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty />
  )
}
export function Dashboard() {
  const { m, data, go, open, ask } = useApp()
  const [team, select] = useState(''),
    [q, set] = useState('')
  const directory = m.assignments.length > 0
  const { people, rows } = filterModel(m, { team })
  const grades = rows.flatMap((r) => r.grades)
  const critical = rows.filter((r) => r.required && r.count < r.target && r.count <= 1)
  const cards = [
    [
      'Colaboradores ativos',
      number(people.length),
      Users,
      'employees',
      'people',
      { team },
      'Pessoas ativas das equipes ativas',
    ],
    [
      'Avaliações validadas',
      number(grades.filter((a) => eligible(a, 0)).length),
      ShieldCheck,
      'validated',
      'skills',
      { status: 'validated', valid: '1', team },
      'Todas as avaliações validadas e vigentes',
    ],
    [
      'Cobertura técnica',
      pct(coverage(rows)),
      ChartPie,
      'coverage',
      'coverage',
      { team },
      'Competências obrigatórias que atingem a meta',
    ],
    [
      'Competências críticas',
      critical.length,
      TriangleAlert,
      'critical',
      'gaps',
      { gap: 'critical', team },
      'Abaixo da meta, com até uma pessoa apta',
    ],
  ] as const
  return (
    <div className="home">
      <div className="heading">
        <div>
          <h1>{directory ? 'Cibersegurança' : 'Visão geral de competências'}</h1>
          <p>
            {directory
              ? 'Encontre os técnicos que atendem cada fabricante. Os vínculos não atribuem níveis de competência.'
              : 'Explore as competências da equipe e encontre especialistas.'}
          </p>
        </div>
        {directory ? (
          <button className="btn" onClick={() => go('products')}>
            <ArrowUpRight />
            Ver catálogo
          </button>
        ) : (
          <label className="teamFilter">
            <Users />
            <Select
              label="Todas as equipes"
              value={team}
              onChange={select}
              items={m.teams.map((t) => [t.id, t.name])}
            />
            <ChevronDown />
          </label>
        )}
      </div>
      <form
        className="prompt"
        onSubmit={(e) => {
          e.preventDefault()
          ask(q.trim())
        }}
      >
        <Waves />
        <span className="star">
          <Sparkles />
        </span>
        <input
          maxLength={500}
          aria-label="Perguntar ao assistente"
          placeholder={
            directory
              ? 'Quem atende Gigamon?'
              : data.provider
                ? 'Perguntar ao provedor de IA configurado…'
                : 'Qual especialista você está procurando?'
          }
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        <button aria-label="Abrir AI Assistant">
          <ArrowRight />
        </button>
      </form>
      {directory ? (
        <DirectoryDashboard />
      ) : (
        <>
          <div className="kpis">
            {cards.map(([name, value, Icon, key, page, params, tip], i) => {
              const series = data.history
                .slice(0, 16)
                .reverse()
                .map((d) => d[key])
                .filter((v) => v != null)
              return (
                <button
                  className={'panel kpi tone' + i}
                  key={name}
                  title={
                    tip +
                    (!team && data.history.length
                      ? ' · Histórico desde ' +
                        date(data.history[Math.min(15, data.history.length - 1)].date)
                      : '')
                  }
                  onClick={() => go(page, params as Params)}
                >
                  <div className="flex">
                    <span className="tile">
                      <Icon />
                    </span>
                    {name}
                    <ArrowUpRight className="up" />
                  </div>
                  <div className="flex between">
                    <strong>{value}</strong>
                    {!team && series.length > 2 && <Spark id={key} points={series} />}
                  </div>
                </button>
              )
            })}
          </div>
          <div className="gridCharts">
            <section className="panel">
              <div className="panelHead">
                <h2>Cobertura por fabricante</h2>
                <button onClick={() => go('products', { team })}>
                  Ver todos <ChevronRight />
                </button>
              </div>
              <div className="bars">
                {m.vendors.slice(0, 6).map((v) => {
                  const val = coverage(rows.filter((r) => r.root.id === v.id))
                  return (
                    <button
                      key={v.id}
                      onClick={() => go('products', { id: String(v.id), team })}
                      title={v.name + ' · ' + pct(val)}
                    >
                      <VendorMark node={v} />
                      <span>{v.name}</span>
                      <div className="track">
                        <div style={{ width: (val || 0) + '%' }} />
                      </div>
                      <b>{val === null ? '—' : pct(val)}</b>
                    </button>
                  )
                })}
                {!m.vendors.length && <Empty />}
              </div>
            </section>
            <section className="panel">
              <div className="panelHead">
                <h2>Distribuição de conhecimento</h2>
                <button
                  className="icon"
                  title="Consultar avaliações"
                  onClick={() => go('skills', { team })}
                >
                  <ArrowUpRight />
                </button>
              </div>
              {grades.length ? <Distribution rows={rows} /> : <Empty />}
              <small className="footnote">
                <Info /> {number(rows.length * people.length - grades.length)} combinações sem avaliação
              </small>
            </section>
            <section className="panel">
              <div className="panelHead">
                <h2>Mapa de cobertura</h2>
                <button onClick={() => go('skills', { view: 'heat', team })}>
                  Ver matriz <ChevronRight />
                </button>
              </div>
              <Heatmap rows={rows} small />
            </section>
            <section className="panel">
              <div className="panelHead">
                <h2>Pontos de atenção</h2>
                <button onClick={() => go('gaps', { team })}>
                  Ver todos <ChevronRight />
                </button>
              </div>
              {critical.slice(0, 4).map((r) => (
                <button
                  className="alert line"
                  key={r.id}
                  onClick={() => open({ kind: 'details', row: r })}
                >
                  <span className={r.count ? 'warn' : 'danger'}>
                    <TriangleAlert />
                  </span>
                  <div>
                    {r.item.name} · {r.type.name}
                    <small>
                      {r.count ? 'Apenas um profissional apto' : 'Sem profissional autônomo validado'}
                    </small>
                  </div>
                  <ChevronRight />
                </button>
              ))}
              {!critical.length && <Empty>Sem alertas críticos.</Empty>}
            </section>
          </div>
          <div className="panel quick">
            {[
              ['Fabricantes', m.vendors.length, 'products'],
              ['Produtos e módulos', m.catalog.filter((n) => n.parentId).length, 'products'],
              ['Competências mapeadas', rows.length, 'skills'],
              [
                'Produtos sem cobertura',
                m.products.filter(
                  (p) =>
                    rows.some((r) => inNode(r, p.id) && r.required) &&
                    !rows.some((r) => inNode(r, p.id) && r.count && r.required),
                ).length,
                'coverage',
              ],
            ].map(([n, v, k]) => (
              <button
                key={n}
                onClick={() => go(String(k), { team, ...(k === 'coverage' ? { uncovered: '1' } : {}) })}
              >
                <b>{v}</b> {n} <ArrowUpRight />
              </button>
            ))}
          </div>
          {!team && <Evolution />}
        </>
      )}
    </div>
  )
}
