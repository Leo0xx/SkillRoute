import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, History } from 'lucide-react'
import { useApp, Select, Empty } from '@/components/shared'
import { resources, sources, personResources } from '@/domain/activity'
import { date } from '@/domain/metrics'
import type { Data } from '@/server/repository'

type Result = { items: Data['events']; next: number | null }
export function Log({ person }: { person?: number }) {
  const { data, m, go, open } = useApp()
  const [target, choose] = useState(''),
    [entity, filter] = useState(''),
    [source, origin] = useState('')
  const [pages, jump] = useState<number[]>([])
  const [result, set] = useState<Result>()
  const [error, fail] = useState(false),
    [retry, reload] = useState(0)
  const employee = person ? String(person) : target
  const cursor = pages.at(-1)
  useEffect(() => {
    const query = new URLSearchParams()
    if (source) query.set('source', source)
    if (entity) query.set('entity', entity)
    if (employee) query.set('person', employee)
    if (cursor) query.set('before', String(cursor))
    const abort = new AbortController()
    set(undefined)
    fail(false)
    fetch('/api/activity?' + query, { signal: abort.signal, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw Error()
        const page: Result = await response.json()
        if (!abort.signal.aborted) set(page)
      })
      .catch(() => {
        if (!abort.signal.aborted) fail(true)
      })
    return () => abort.abort()
  }, [source, entity, employee, cursor, retry, data])
  return (
    <div className="stack">
      {!person && (
        <div>
          <h1>Atividades</h1>
          <p>Histórico de operações por ordem de registro · Horário de Brasília</p>
        </div>
      )}
      <div className={person ? 'stack' : 'panel stack'}>
        <div className="toolbar">
          {!person && (
            <Select
              label="Colaborador"
              items={data.people.map((p) => [p.id, p.name])}
              value={target}
              onChange={(id) => {
                choose(id)
                if (id && !personResources.includes(entity)) filter('')
                jump([])
              }}
            />
          )}
          <Select
            label="Tipo de registro"
            items={Object.entries(resources).filter(
              ([key]) => !employee || personResources.includes(key),
            )}
            value={entity}
            onChange={(value) => {
              filter(value)
              jump([])
            }}
          />
          <Select
            label="Origem"
            items={sources.map((s) => [s, s])}
            value={source}
            onChange={(value) => {
              origin(value)
              jump([])
            }}
          />
          {(target || entity || source) && (
            <button
              className="link"
              onClick={() => {
                choose('')
                filter('')
                origin('')
                jump([])
              }}
            >
              Limpar filtros
            </button>
          )}
        </div>
        {error ? (
          <div role="alert">
            Não foi possível carregar o histórico.{' '}
            <button className="link" onClick={() => reload(retry + 1)}>
              Tentar novamente
            </button>
          </div>
        ) : !result ? (
          <p role="status">Carregando atividades…</p>
        ) : (
          <>
            {!result.items.length ? (
              <Empty>Sem atividades para esta seleção.</Empty>
            ) : (
              <div>
                {result.items.map((e) => {
                  const assessment =
                    e.entity === 'assessment' ? data.assessments.find((a) => a.id === e.entityId) : null
                  const credential =
                    e.entity === 'credential' ? data.credentials.find((c) => c.id === e.entityId) : null
                  const employeeId =
                    e.entity === 'employee'
                      ? e.entityId
                      : (assessment?.employeeId ?? credential?.employeeId)
                  const p = m.people.find((p) => p.id === employeeId)
                  const row = m.rows.find((r) => r.id === assessment?.competencyId)
                  const label = resources[e.entity as keyof typeof resources] ?? e.entity
                  return (
                    <article key={e.id} className="line activityItem">
                      <div className="flex between wrap">
                        <span className="flex">
                          <span className="pill">{label}</span>
                          <small>{e.source}</small>
                        </span>
                        <small>
                          <time dateTime={e.date}>
                            {date(e.date)} ·{' '}
                            {new Date(e.date).toLocaleTimeString('pt-BR', {
                              timeZone: 'America/Sao_Paulo',
                            })}
                          </time>{' '}
                          · #{e.id}
                        </small>
                      </div>
                      <strong>{e.action}</strong>
                      {p ? (
                        <button
                          className="link"
                          onClick={() =>
                            row
                              ? open({ kind: 'grade', person: p, row })
                              : go('people', { id: String(p.id) })
                          }
                        >
                          {p.name}
                          {row ? ' · ' + row.label : ''}
                        </button>
                      ) : employeeId ? (
                        <small>Colaborador #{employeeId}</small>
                      ) : null}
                    </article>
                  )
                })}
              </div>
            )}
            {(pages.length > 0 || result.next) && (
              <div className="flex between wrap">
                <button
                  className="btn"
                  disabled={!pages.length}
                  onClick={() => jump(pages.slice(0, -1))}
                >
                  <ChevronLeft />
                  Anterior
                </button>
                <small className="flex" aria-live="polite">
                  <History />
                  Página {pages.length + 1}
                </small>
                <button
                  className="btn"
                  disabled={!result.next}
                  onClick={() => jump([...pages, result.next!])}
                >
                  Próxima
                  <ChevronRight />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
