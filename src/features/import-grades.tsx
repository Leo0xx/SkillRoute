import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  History,
  Table2,
} from 'lucide-react'
import { download, Select, useApp } from '@/components/shared'
import {
  entriesFor,
  guessMapping,
  maxBytes,
  outcomes,
  SheetError,
  type Review,
  type Policy,
  type Sheet,
  type Mapping,
  type Batch,
} from '@/domain/assessment-import'
import { openWorkbook, type Tab } from '@/domain/workbook'
import { levels, statuses } from '@/domain/metrics'

type Source = { name: string; format: Batch['format']; tabs: Tab[] }
const policies: [Policy, string][] = [
  ['create', 'Criar apenas notas ausentes'],
  ['update', 'Atualizar apenas notas existentes'],
  ['both', 'Criar e atualizar notas'],
]
const steps = ['Arquivo', 'Colunas', 'Revisão', 'Resultado']
const explain = (e: unknown) =>
  e instanceof SheetError
    ? e.message
    : 'Não foi possível ler o arquivo. Use CSV em UTF-8 ou XLSX sem macros.'
const display = (n?: number) => (n == null ? '—' : n + ' · ' + levels[n])

export default function ImportGrades() {
  const { m, go, refresh, params } = useApp()
  const [source, setSource] = useState<Source>()
  const [sheet, setSheet] = useState<Sheet>()
  const [tab, setTab] = useState(0)
  const [mapping, map] = useState<Mapping>()
  const [policy, select] = useState<Policy>('create')
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  const [review, show] = useState<{ batch: Batch; plan: Review }>()
  const [confirmed, accept] = useState(false)
  const [done, finish] = useState(false)
  const [filter, setFilter] = useState('')
  const [offset, seek] = useState(0)
  const stage = done ? 3 : review ? 2 : source ? 1 : 0
  const counts = review?.plan.counts
  const changes = counts ? counts.create + counts.update : 0
  function choose(tabs: Tab[], index: number) {
    setTab(index)
    fail('')
    setSheet(undefined)
    map(undefined)
    try {
      const sheet = tabs[index].read()
      setSheet(sheet)
      map(guessMapping(sheet))
    } catch (e) {
      fail(explain(e))
    }
  }
  async function load(file?: File) {
    if (!file) return
    wait(true)
    fail('')
    try {
      const tabs = await openWorkbook(file)
      setSource({ name: file.name, format: /\.csv$/i.test(file.name) ? 'csv' : 'xlsx', tabs })
      choose(tabs, 0)
    } catch (e) {
      fail(explain(e))
    } finally {
      wait(false)
    }
  }
  function reset() {
    setSource(undefined)
    setSheet(undefined)
    map(undefined)
    show(undefined)
    accept(false)
    select('create')
    setFilter('')
    seek(0)
    fail('')
    finish(false)
  }
  function back() {
    if (review) {
      show(undefined)
      accept(false)
      setFilter('')
      seek(0)
      fail('')
    } else reset()
  }
  async function submit() {
    if (!sheet || !mapping || !source || busy || done) return
    wait(true)
    fail('')
    try {
      const batch = review?.batch ?? {
        entries: entriesFor(sheet, mapping),
        policy,
        format: source.format,
      }
      const body = JSON.stringify({ batch, confirm: review?.plan.token, replace: confirmed })
      if (new TextEncoder().encode(body).length > maxBytes)
        throw new SheetError('O lote convertido excede 2 MB. Importe em partes menores.')
      const response = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      const result = await response.json()
      if (!response.ok) throw new SheetError(result.error || 'Não foi possível revisar as notas.')
      if (review) {
        finish(true)
        setFilter('')
        seek(0)
        await refresh()
      } else {
        show({ batch, plan: result })
        setFilter(result.counts.invalid ? 'invalid' : '')
      }
    } catch (e) {
      fail(
        e instanceof SheetError
          ? e.message
          : 'Conexão interrompida. Confira Atividades antes de repetir a operação.',
      )
    } finally {
      wait(false)
    }
  }
  function template(matrix: boolean) {
    const headings = m.people.map((p) => p.name)
    download(
      matrix ? 'modelo-matriz' : 'modelo-avaliacoes',
      matrix
        ? [['Competência', ...headings], ...m.rows.map((r) => [r.label, ...headings.map(() => '')])]
        : [['Colaborador', 'Competência', 'Nível'], ...m.rows.map((r) => ['', r.label, ''])],
    )
  }
  const log = review?.plan.decisions.map((d, index) => ({ d, entry: review.batch.entries[index] })) ?? []
  const selected = log.filter(({ d }) => !filter || filter === d.action)
  function report() {
    download(done ? 'resultado-importacao' : 'previa-importacao', [
      [
        'Linha',
        'Colaborador',
        'Competência',
        'Nível informado',
        'Anterior',
        'Validação anterior',
        'Novo nível proposto',
        'Ação',
        'Observação',
      ],
      ...log.map(({ d, entry: e }) => [
        e.line,
        d.name || e.person,
        d.label || e.skill,
        e.level,
        d.before ?? '',
        d.status ? statuses[d.status as keyof typeof statuses] : '',
        d.next ?? '',
        outcomes[d.action],
        d.reason || '',
      ]),
    ])
  }
  const toMatrix = () => go('skills', { ...params, view: 'table' })
  const options: [number, string][] = sheet?.header.map((h, i) => [i, h]) ?? []
  return (
    <div className="stack importer">
      <div className="heading">
        <div>
          <h1>Importar avaliações</h1>
          <p>Atualize a matriz usando dados fictícios na demonstração local.</p>
        </div>
        <button className="btn" onClick={toMatrix} disabled={busy}>
          <ArrowLeft />
          Voltar à matriz
        </button>
      </div>
      <ol className="importSteps">
        {steps.map((s, i) => (
          <li
            key={s}
            aria-current={i === stage ? 'step' : undefined}
            className={i < stage ? 'passed' : ''}
          >
            <b>{i < stage ? <Check /> : i + 1}</b>
            {s}
          </li>
        ))}
      </ol>
      {!source ? (
        <div className="importStart">
          <section className="panel stack importFile">
            <span>
              <FileUp />
            </span>
            <h2>Selecione sua planilha</h2>
            <p>
              CSV em UTF-8 ou Excel (.xlsx) de até 2 MB.
              <br />
              Use apenas valores, sem fórmulas.
            </p>
            <label className="btn primary flex">
              <FileSpreadsheet />
              Escolher arquivo
              <input
                type="file"
                aria-label="Arquivo de avaliações"
                accept=".xlsx,.csv"
                disabled={busy}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  void load(file)
                }}
              />
            </label>
            <small>Somente os dados mapeados serão enviados ao servidor local.</small>
          </section>
          <section className="panel stack">
            <h2>Modelos com o seu catálogo</h2>
            <p>
              Preencha os níveis de 0 a 4 ou use o nome do nível. Notas em branco preservam a avaliação
              existente.
            </p>
            <button className="btn" onClick={() => template(true)}>
              <Table2 />
              Matriz por colaborador <Download />
            </button>
            <button className="btn" onClick={() => template(false)}>
              <FileSpreadsheet />
              Uma avaliação por linha <Download />
            </button>
            <small>
              Use os nomes e caminhos da matriz. Arquivos CSV também aceitam vírgula como separador.
            </small>
          </section>
        </div>
      ) : !review ? (
        <section className="panel stack">
          <div className="flex wrap between">
            <h2 className="flex">
              <FileSpreadsheet />
              {source.name}
            </h2>
            <Select
              label="Planilha"
              all={false}
              items={source.tabs.map((t, i) => [i, t.name])}
              value={String(tab)}
              onChange={(v) => choose(source.tabs, Number(v))}
              disabled={busy}
            />
          </div>
          {sheet && mapping && (
            <>
              <div className="importColumns">
                <label>
                  Organização
                  <Select
                    label="Organização"
                    all={false}
                    items={[
                      ['matrix', 'Técnicos nas colunas'],
                      ['table', 'Uma avaliação por linha'],
                    ]}
                    value={mapping.layout}
                    disabled={busy}
                    onChange={(layout) => map({ ...mapping, layout: layout as Mapping['layout'] })}
                  />
                </label>
                {(['skill', 'person', 'level'] as const).map((k) => {
                  if (k !== 'skill' && mapping.layout === 'matrix') return null
                  const name = { skill: 'Competência', person: 'Colaborador', level: 'Nível' }[k]
                  return (
                    <label key={k}>
                      {name}
                      <Select
                        label={'Coluna de ' + name.toLowerCase()}
                        disabled={busy}
                        all={false}
                        items={[[-1, 'Escolha a coluna'], ...options]}
                        value={String(mapping[k])}
                        onChange={(v) => map({ ...mapping, [k]: Number(v) })}
                      />
                    </label>
                  )
                })}
                <label>
                  Tratamento das notas
                  <Select
                    label="Tratamento das notas"
                    items={policies}
                    all={false}
                    value={policy}
                    disabled={busy}
                    onChange={(v) => select(v as Policy)}
                  />
                </label>
              </div>
              <small>
                {mapping.layout === 'matrix'
                  ? 'Cada outra coluna representa um colaborador.'
                  : 'Mapeie três colunas diferentes. As demais serão ignoradas.'}{' '}
                Identifique pessoas por nome ou e-mail e competências pelo caminho completo. Ambos
                aceitam #ID.
              </small>
              <h3>
                Amostra de {Math.min(sheet.lines.length, 5)} de {sheet.lines.length}{' '}
                {sheet.lines.length === 1 ? 'linha' : 'linhas'}
              </h3>
              <div className="scroll" tabIndex={0} role="region" aria-label="Dados de origem">
                <table aria-label="Amostra da planilha">
                  <thead>
                    <tr>
                      {sheet.header.map((h, i) => (
                        <th key={i}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sheet.lines.slice(0, 5).map((r) => (
                      <tr key={r.line}>
                        {r.cells.map((v, i) => (
                          <td key={i}>{v || '—'}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <small>
                Até 5.000 notas por lote. Células em branco serão ignoradas. O nível 0 significa “Sem
                conhecimento”.
              </small>
            </>
          )}
        </section>
      ) : (
        counts && (
          <section className="panel stack">
            <div className="flex wrap between">
              <h2 className="flex">
                {done ? (
                  <>
                    <CheckCircle2 />
                    Importação concluída
                  </>
                ) : (
                  <>
                    Revisão de {log.length} {log.length === 1 ? 'nota' : 'notas'}
                  </>
                )}
              </h2>
              <button className="btn" onClick={report}>
                <Download />
                Baixar relatório
              </button>
            </div>
            <small>
              {source.name} · {sheet?.name} · {policies.find(([k]) => policy === k)?.[1]}
            </small>
            <div className="importTotals">
              {(Object.keys(counts) as (keyof typeof counts)[]).map((k) => (
                <button
                  key={k}
                  className={filter === k ? 'chosen' : ''}
                  aria-pressed={filter === k}
                  disabled={!counts[k]}
                  onClick={() => {
                    setFilter(filter === k ? '' : k)
                    seek(0)
                  }}
                >
                  <b>{counts[k]}</b>
                  {done && k === 'create'
                    ? 'Criadas'
                    : done && k === 'update'
                      ? 'Atualizadas'
                      : outcomes[k]}
                </button>
              ))}
            </div>
            {!!counts.invalid ? (
              <p role="alert">
                Corrija as linhas indicadas no arquivo e carregue-o novamente. Nenhuma nota foi gravada.
              </p>
            ) : done ? (
              <p className="hint">
                {changes} {changes === 1 ? 'avaliação salva' : 'avaliações salvas'} com status Aguardando
                validação.
              </p>
            ) : changes ? (
              <p className="hint">
                As notas criadas ou alteradas vão aguardar validação. Evidências e observações serão
                preservadas.
              </p>
            ) : (
              <p>Não há alterações para gravar com a opção escolhida.</p>
            )}
            <div className="scroll reviewTable" tabIndex={0} role="region" aria-label="Dados da revisão">
              <table aria-label="Conferência de avaliações">
                <thead>
                  <tr>
                    {['Linha', 'Colaborador', 'Competência', 'Anterior', 'Planilha', 'Ação'].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {selected.slice(offset, offset + 20).map(({ d, entry: e }, i) => (
                    <tr key={i}>
                      <td data-title="Linha">{e.line}</td>
                      <td data-title="Colaborador">{d.name || e.person || '—'}</td>
                      <td data-title="Competência">{d.label || e.skill || '—'}</td>
                      <td data-title="Anterior">
                        {display(d.before)}
                        {d.status && <small>{statuses[d.status as keyof typeof statuses]}</small>}
                      </td>
                      <td data-title="Planilha">{d.next == null ? e.level : display(d.next)}</td>
                      <td data-title="Ação">
                        <span
                          className={
                            'pill ' +
                            { invalid: 'danger', update: 'warn', create: 'good', skip: '', same: '' }[
                              d.action
                            ]
                          }
                        >
                          {done && d.action === 'create'
                            ? 'Criada'
                            : done && d.action === 'update'
                              ? 'Atualizada'
                              : outcomes[d.action]}
                        </span>
                        {d.reason && <small>{d.reason}</small>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex between wrap">
              <small>
                {offset + 1}–{Math.min(selected.length, offset + 20)} de {selected.length}{' '}
                {filter && (
                  <button
                    className="link"
                    onClick={() => {
                      setFilter('')
                      seek(0)
                    }}
                  >
                    Mostrar todas
                  </button>
                )}
              </small>
              {selected.length > 20 && (
                <div className="flex">
                  <button className="btn" disabled={!offset} onClick={() => seek(offset - 20)}>
                    Anterior
                  </button>
                  <button
                    className="btn"
                    disabled={offset + 20 >= selected.length}
                    onClick={() => seek(offset + 20)}
                  >
                    Próxima
                  </button>
                </div>
              )}
            </div>
            {!done && !!counts.update && !counts.invalid && (
              <label className="flex">
                <input
                  type="checkbox"
                  checked={confirmed}
                  disabled={busy}
                  onChange={(e) => accept(e.target.checked)}
                />
                Confirmo a atualização de {counts.update}{' '}
                {counts.update === 1 ? 'nota existente' : 'notas existentes'} e a nova validação.
              </label>
            )}
          </section>
        )
      )}
      {error && <p role="alert">{error}</p>}
      {source && (
        <div className="flex between wrap">
          {done ? (
            <>
              <button className="btn" onClick={reset}>
                <FileUp />
                Nova importação
              </button>
              <button className="btn primary" onClick={() => go('activity')}>
                <History />
                Ver atividades
              </button>
            </>
          ) : (
            <>
              <button className="btn" onClick={back} disabled={busy}>
                <ArrowLeft />
                {review ? 'Voltar às colunas' : 'Trocar arquivo'}
              </button>
              {counts?.invalid ? (
                <button className="btn" onClick={reset}>
                  Escolher outro arquivo
                </button>
              ) : (
                <button
                  className="btn primary"
                  disabled={
                    busy || !sheet || (!!counts && (!changes || (!!counts.update && !confirmed)))
                  }
                  onClick={submit}
                >
                  {busy ? 'Processando…' : review ? 'Confirmar importação' : 'Revisar avaliações'}
                  <ArrowRight />
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
