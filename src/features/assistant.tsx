import { useEffect, useState, useRef } from 'react'
import { useApp, Contact, PersonLink, Select } from '@/components/shared'
import { Sparkles, ArrowUp, Square, Copy, Plus, ChevronRight, SlidersHorizontal } from 'lucide-react'
import type { Answer } from '@/server/recommend'
import { VendorMark } from '@/components/vendor-mark'
import { levels, date } from '@/domain/metrics'
const examples = [
  'Quem pode apresentar SentinelOne AI Security?',
  'Quem pode conduzir uma POC de Picus?',
  'Preciso de uma implementação de Delinea EPM.',
  'Quais produtos possuem baixa cobertura técnica?',
]
export function Assistant({ initial, clear }: { initial: string; clear: () => void }) {
  const { m, open, go, notify, data } = useApp()
  const [department, setDepartment] = useState('')
  const [team, setTeam] = useState('')
  const [certification, setCert] = useState('')
  const activeFilters = [
    m.departments.find((d) => d.id === +department)?.name,
    m.teams.find((t) => t.id === +team)?.name,
    certification,
  ]
    .filter(Boolean)
    .join(' · ')
  function resetScope() {
    setDepartment('')
    setTeam('')
    setCert('')
  }
  const [chat, update] = useState<{ question: string; answer: Answer; filters: string }[]>([]),
    [question, set] = useState(''),
    [busy, wait] = useState('')
  const abort = useRef<AbortController | null>(null)
  const bottom = useRef<HTMLDivElement>(null)
  async function submit(q: string) {
    if (!q.trim() || busy) return
    const task = new AbortController()
    abort.current = task
    wait(q)
    set('')
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: task.signal,
        body: JSON.stringify({
          question: q,
          scope: {
            department: Number(department) || undefined,
            team: Number(team) || undefined,
            certification: certification || undefined,
          },
          previous: chat.at(-1)?.answer.context,
        }),
      })
      const answer = await res.json()
      if (task.signal.aborted) return
      update((prev) => [
        ...prev,
        { question: q, filters: activeFilters, answer: res.ok ? answer : { message: answer.error } },
      ])
    } catch {
      if (!task.signal.aborted) notify('Consulta indisponível. Tente novamente.')
    } finally {
      if (abort.current === task) wait('')
    }
  }
  useEffect(() => {
    if (initial) {
      const t = setTimeout(() => {
        submit(initial)
        clear()
      }, 0)
      return () => clearTimeout(t)
    }
  }, [initial])
  useEffect(() => {
    if (chat.length && !busy) bottom.current?.scrollIntoView({ block: 'start' })
  }, [chat.length, busy])
  return (
    <div className="assistant stack">
      <div className="flex between">
        <span className="pill">
          {data.provider
            ? 'IA configurada · Interpretação externa'
            : data.demo
              ? 'Demonstração local · Sem LLM'
              : 'Consulta local · Sem LLM'}
        </span>
        <button
          className="btn"
          onClick={() => {
            abort.current?.abort()
            update([])
            resetScope()
            set('')
          }}
        >
          <Plus />
          Nova conversa
        </button>
      </div>
      {!chat.length && !busy && (
        <div className="intro">
          <span className="star">
            <Sparkles />
          </span>
          <h1>Encontre a expertise certa.</h1>
          <p>
            {m.directory
              ? 'Consulte os responsáveis por fabricante ou os vínculos de um técnico.'
              : 'Descreva a demanda para consultar as competências validadas da equipe.'}
          </p>
          <div className="examples">
            {(m.directory
              ? [
                  'Quem atende Gigamon?',
                  'Quem atende Arista Network?',
                  m.people.length
                    ? 'Quais fabricantes ' + m.people[0].name + ' atende?'
                    : 'Quem atende SentinelOne e Picus?',
                  'Quais fabricantes estão sem técnico?',
                ]
              : examples
            ).map((q) => (
              <button className="panel" key={q} onClick={() => submit(q)}>
                {q}
                <ChevronRight />
              </button>
            ))}
          </div>
        </div>
      )}
      {chat.map(({ question, answer: a, filters }, i) => (
        <div key={i} className="stack" ref={i === chat.length - 1 ? bottom : undefined}>
          <div className="bubble">
            {question}
            {filters && <small>{filters}</small>}
          </div>
          <div className="flex between">
            <b>{a.message}</b>
            <button
              className="icon"
              title="Copiar resposta"
              onClick={() =>
                navigator.clipboard
                  .writeText(
                    [
                      filters,
                      a.message,
                      a.describe,
                      ...(a.portfolio
                        ? [
                            m.people.find((p) => p.id === a.portfolio!.person)?.name,
                            ...a.portfolio.vendors.map((id) => m.vendors.find((v) => v.id === id)?.name),
                          ]
                        : []),
                      ...(a.suggestions?.map((s) => s.question) ?? []),
                      ...(a.gaps?.map((id) => m.rows.find((r) => r.id === id)?.label) ?? []),
                      ...(a.contacts?.map(
                        (c) =>
                          m.vendors.find((v) => v.id === c.vendor)?.name +
                          ' · ' +
                          (c.people.map((id) => m.people.find((p) => p.id === id)?.name).join(', ') ||
                            'Sem técnico indicado') +
                          ' (vínculos de atendimento)',
                      ) || []),
                      ...(a.unassigned?.map((id) => m.vendors.find((v) => v.id === id)?.name) || []),
                      ...(a.matches?.map(
                        (k) =>
                          m.people.find((p) => p.id === k.id)?.name +
                          ' · ' +
                          (k.complete ? 'Completa' : 'Parcial'),
                      ) || []),
                    ]
                      .filter(Boolean)
                      .join('\n'),
                  )
                  .then(() => notify('Resposta copiada.'))
              }
            >
              <Copy />
            </button>
          </div>
          {!!a.suggestions?.length && (
            <section className="clarify" aria-label="Consultas sugeridas">
              {a.suggestions.map(({ vendor, question }, index) => {
                const brand = m.vendors.find((v) => v.id === vendor)
                return (
                  <button
                    className="panel"
                    key={index}
                    disabled={!!busy}
                    onClick={() => submit(question)}
                  >
                    {brand && <VendorMark node={brand} />}
                    <span>{question}</span>
                    <ArrowUp />
                  </button>
                )
              })}
            </section>
          )}
          {a.portfolio &&
            m.people
              .filter((p) => p.id === a.portfolio!.person)
              .map((p) => (
                <section className="panel stack" key={p.id}>
                  <PersonLink p={p} />
                  <div className="flex wrap brandLinks">
                    {a.portfolio!.vendors.map((id) => {
                      const v = m.vendors.find((v) => v.id === id)
                      return (
                        v && (
                          <button
                            key={id}
                            className="vendorLink"
                            onClick={() => go('products', { id: String(id) })}
                          >
                            <VendorMark node={v} />
                            {v.name}
                          </button>
                        )
                      )
                    })}
                  </div>
                  <small>
                    Vínculos de atendimento por fabricante. Para conferir o nível por atividade, consulte
                    o perfil.
                  </small>
                </section>
              ))}
          {a.describe && (
            <>
              <p>{a.describe}</p>
              <small>
                Nível mínimo {levels[a.context!.min]} · Validação vigente · Ordem por nível, atualização
                e certificações relevantes.
              </small>
            </>
          )}
          {a.unassigned?.map((id) => {
            const v = m.vendors.find((v) => v.id === id)
            return (
              v && (
                <button
                  className="panel flex"
                  key={id}
                  onClick={() => go('products', { id: String(id) })}
                >
                  <VendorMark node={v} />
                  {v.name}
                  <ChevronRight />
                </button>
              )
            )
          })}
          {a.contacts?.map((c) => {
            const v = m.vendors.find((v) => v.id === c.vendor)
            return (
              v && (
                <section key={v.id} className="panel stack">
                  <button className="vendorName" onClick={() => go('products', { id: String(v.id) })}>
                    <VendorMark node={v} />
                    {v.name}
                    <ChevronRight />
                  </button>
                  <small>
                    Vínculos de atendimento · Consulte o perfil para verificar as competências avaliadas.
                  </small>
                  {c.people.map((id) => {
                    const p = m.people.find((p) => p.id === id)
                    return p && <PersonLink p={p} key={id} />
                  })}
                  {!c.people.length && <small>Sem técnico indicado nos filtros atuais.</small>}
                </section>
              )
            )
          })}
          {a.split && (
            <p className="hint">
              A equipe pode dividir a demanda. Em conjunto, os profissionais abaixo cobrem todos os
              requisitos.
            </p>
          )}
          {a.gaps?.map((id) => {
            const row = m.rows.find((r) => r.id === id)
            if (!row) return null
            return (
              <button className="result" key={id} onClick={() => open({ kind: 'details', row })}>
                {row.label}
                <ChevronRight />
              </button>
            )
          })}
          {a.matches?.map((k) => {
            const p = m.people.find((p) => p.id === k.id)
            const row = m.rows.find((r) => r.id === k.skills[0].skill)
            if (!p || !row)
              return (
                <small key={k.id}>
                  Cadastro atualizado. Recarregue a página para consultar novamente.
                </small>
              )
            return (
              <div key={p.id} className="panel stack">
                <div className="flex between wrap">
                  <PersonLink p={p} row={row} />
                  <span className={'pill ' + (k.complete ? 'good' : 'warn')}>
                    {k.complete ? 'Atende à demanda' : 'Atende parcialmente'}
                  </span>
                </div>
                {k.skills.map((s) => (
                  <div key={s.requirement}>
                    {m.rows.find((r) => r.id === s.skill)?.label}
                    <small>
                      {levels[s.level]} · Validada · {date(s.updated)}
                    </small>
                  </div>
                ))}
                {k.missing.length > 0 && (
                  <small>Sem comprovação nos critérios atuais · {k.missing.join(' + ')}</small>
                )}
                <Contact p={p} row={row} />
              </div>
            )
          })}
          {(a.matches?.length || 0) > 1 && (
            <button
              className="link"
              onClick={() =>
                go('people', {
                  compare: a
                    .matches!.slice(0, 4)
                    .map((p) => p.id)
                    .join(','),
                  node: a.context!.nodes.length === 1 ? String(a.context!.nodes[0]) : '',
                })
              }
            >
              Comparar até quatro profissionais <ChevronRight />
            </button>
          )}
        </div>
      ))}
      {busy && (
        <div className="hint" role="status">
          Consultando competências…
        </div>
      )}
      <details className="scope">
        <summary>
          <SlidersHorizontal /> Filtros da consulta{activeFilters && ' · ' + activeFilters}
        </summary>
        <div className="flex wrap">
          <Select
            label="Departamento"
            items={m.departments.map((d) => [d.id, d.name])}
            value={department}
            onChange={(v) => {
              setDepartment(v)
              setTeam('')
            }}
          />
          <Select
            label="Equipe"
            items={m.teams
              .filter((t) => !department || t.departmentId === +department)
              .map((t) => [t.id, t.name])}
            value={team}
            onChange={setTeam}
          />
          <Select
            label="Certificação vigente"
            items={[...new Set(m.credentials.map((c) => c.name))].sort().map((name) => [name, name])}
            value={certification}
            onChange={setCert}
          />
          {activeFilters && (
            <button className="link" onClick={resetScope}>
              Limpar filtros
            </button>
          )}
        </div>
      </details>
      <div className="composer">
        <textarea
          value={question}
          maxLength={500}
          rows={2}
          placeholder="Descreva sua demanda…"
          aria-label="Demanda"
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit(question)
            }
          }}
        />
        <button
          className="btn primary"
          aria-label={busy ? 'Interromper' : 'Enviar pergunta'}
          disabled={!busy && question.trim().length < 2}
          onClick={() => (busy ? abort.current?.abort() : submit(question))}
        >
          {busy ? <Square /> : <ArrowUp />}
        </button>
      </div>
      <small>
        {data.provider
          ? 'A pergunta é enviada ao interpretador configurado. Evite dados confidenciais.'
          : 'Pesquisa por termos e aliases do catálogo.'}{' '}
        A conversa é temporária.
      </small>
    </div>
  )
}
