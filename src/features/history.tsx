import { useState } from 'react'
import { useApp, Select, Empty } from '@/components/shared'
import { date, day, pct } from '@/domain/metrics'
import { ChevronRight } from 'lucide-react'
const metrics = {
  coverage: 'Cobertura técnica',
  validated: 'Avaliações validadas',
  critical: 'Competências críticas',
}
type Key = keyof typeof metrics
export function Evolution() {
  const { data, go } = useApp()
  const [period, change] = useState('90'),
    [metric, set] = useState<Key>('coverage')
  const [focus, hover] = useState<number>()
  const points = data.history
    .filter((d) => d[metric] !== null && Date.parse(d.date) >= Date.now() - Number(period) * day)
    .reverse()
  const min = Math.min(...points.map((p) => p[metric]!)),
    max = Math.max(...points.map((p) => p[metric]!))
  const label = (v: number) => (metric === 'coverage' ? pct(v) : v.toLocaleString('pt-BR'))
  const series = points.map((v, i) => [
    (i * 600) / Math.max(1, points.length - 1),
    108 - (94 * (v[metric]! - min)) / Math.max(1, max - min),
  ])
  const current = points[focus ?? -1] ?? points.at(-1)
  return (
    <div className="gridCharts">
      <section className="panel stack">
        <div className="panelHead">
          <h2>Evolução</h2>
          <Select
            label="Período"
            all={false}
            items={[
              ['30', '30 dias'],
              ['90', '90 dias'],
              ['183', '6 meses'],
              ['365', '12 meses'],
            ]}
            value={period}
            onChange={(v) => {
              change(v)
              hover(undefined)
            }}
          />
        </div>
        <div className="toolbar between">
          <Select
            label="Indicador"
            all={false}
            items={Object.entries(metrics)}
            value={metric}
            onChange={(v) => set(v as Key)}
          />
          {current && (
            <span>
              {date(current.date)} · <b>{label(current[metric]!)}</b>
            </span>
          )}
        </div>
        {series.length > 1 ? (
          <>
            <svg
              className="trend"
              viewBox="0 0 600 122"
              role="img"
              aria-label={metrics[metric]}
              preserveAspectRatio="none"
              onMouseLeave={() => hover(undefined)}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                hover(Math.round(((e.clientX - rect.left) * (points.length - 1)) / rect.width))
              }}
            >
              {[14, 61, 108].map((y) => (
                <path key={y} d={'M0 ' + y + 'H600'} stroke="var(--line)" strokeDasharray="5 4" />
              ))}
              <polyline
                points={series.map((p) => p.join(',')).join(' ')}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
              />
              {series.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={focus === i ? 6 : 3.5} fill="var(--accent)">
                  <title>
                    {date(points[i].date)} · {label(points[i][metric]!)}
                  </title>
                </circle>
              ))}
            </svg>
            <div className="flex between">
              <small>{date(points[0].date)}</small>
              <small>{date(points.at(-1)!.date)}</small>
            </div>
            <small>
              {data.demo ? 'Histórico demonstrativo e alterações locais. ' : ''}Uma posição por registro
              · Empresa inteira.
            </small>
          </>
        ) : (
          <Empty>Sem histórico suficiente neste período.</Empty>
        )}
      </section>
      <section className="panel">
        <div className="panelHead">
          <h2>Atividades recentes</h2>
          <button onClick={() => go('activity')}>
            Ver todas <ChevronRight />
          </button>
        </div>
        {data.events.slice(0, 4).map((e) => (
          <div key={e.id} className="line">
            {e.action}
            <small>
              {e.source} · {date(e.date)}
            </small>
          </div>
        ))}
        {!data.events.length && <Empty />}
      </section>
    </div>
  )
}
