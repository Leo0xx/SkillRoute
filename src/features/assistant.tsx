import { useEffect, useState, useRef } from 'react'
import { useApp, Contact, PersonLink } from '@/components/shared'
import { Sparkles, ArrowUp, Square, Copy, Plus, ChevronRight } from 'lucide-react'
import type { Answer } from '@/server/recommend'
import { levels, date } from '@/domain/metrics'
const examples = [
  'Quem pode apresentar SentinelOne AI Security?',
  'Quem pode conduzir uma POC de Picus?',
  'Preciso de uma implementação de Delinea EPM.',
  'Quais produtos possuem baixa cobertura técnica?',
]
export function Assistant({ initial, clear }: { initial: string; clear: () => void }) {
  const { m, open, go, notify, data } = useApp()
  const [chat, update] = useState<{ question: string; answer: Answer }[]>([]),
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
        body: JSON.stringify({ question: q, previous: chat.at(-1)?.answer.context }),
      })
      const answer = await res.json()
      update((prev) => [...prev, { question: q, answer: res.ok ? answer : { message: answer.error } }])
    } catch {
      if (!task.signal.aborted) notify('Consulta indisponível. Tente novamente.')
    } finally {
      wait('')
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
          {data.provider ? 'IA configurada · Interpretação externa' : 'Demonstração local · Sem LLM'}
        </span>
        <button
          className="btn"
          onClick={() => {
            abort.current?.abort()
            update([])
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
          <p>Descreva a demanda para consultar as competências validadas da equipe.</p>
          <div className="examples">
            {examples.map((q) => (
              <button className="panel" key={q} onClick={() => submit(q)}>
                {q}
                <ChevronRight />
              </button>
            ))}
          </div>
        </div>
      )}
      {chat.map(({ question, answer: a }, i) => (
        <div key={i} className="stack" ref={i === chat.length - 1 ? bottom : undefined}>
          <div className="bubble">{question}</div>
          <div className="flex between">
            <b>{a.message}</b>
            <button
              className="icon"
              title="Copiar resposta"
              onClick={() =>
                navigator.clipboard
                  .writeText(
                    [
                      a.message,
                      a.describe,
                      ...(a.matches?.map(
                        (k) =>
                          m.people.find((p) => p.id === k.id)?.name +
                          ' · ' +
                          (k.complete ? 'Completa' : 'Parcial'),
                      ) || []),
                    ].join('\n'),
                  )
                  .then(() => notify('Resposta copiada.'))
              }
            >
              <Copy />
            </button>
          </div>
          {a.describe && (
            <>
              <p>{a.describe}</p>
              <small>
                Nível mínimo {levels[a.context!.min]} · Validação vigente · Ordem por nível, atualização
                e certificações relevantes.
              </small>
            </>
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
                  <div key={s.skill}>
                    {m.rows.find((r) => r.id === s.skill)?.label}
                    <small>
                      {levels[s.level]} · Validada · {date(s.updated)}
                    </small>
                  </div>
                ))}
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
                  node: String(a.context!.nodes[0]),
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
