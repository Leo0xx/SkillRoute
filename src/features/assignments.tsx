import { useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Grid2x2,
  History,
  Plus,
  Minus,
  UserRound,
} from 'lucide-react'
import { Avatar, Empty, SearchBox, download, useApp } from '@/components/shared'
import { VendorMark } from '@/components/vendor-mark'
import { canAssign, type Selection, type Preview } from '@/domain/assignments'
import { contains } from '@/domain/search'
import { vendorsFor } from '@/domain/roster'

export default function Assignments() {
  const { m, go, params, refresh } = useApp()
  const vendors = m.vendors.filter(canAssign).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  const people = m.people
  const ids = (id: number) =>
    vendorsFor(m, id)
      .filter(canAssign)
      .map((v) => v.id)
  const initial = people.find((p) => p.id === +params.id) ?? people[0]
  const [employee, choose] = useState(initial?.id)
  const [picked, pick] = useState(() => ids(initial?.id))
  const [query, search] = useState('')
  const [brand, filter] = useState('')
  const [file, setFile] = useState<{ name: string; csv: string }>()
  const [replace, setReplace] = useState(false)
  const [bulk, setBulk] = useState(false)
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  const [review, show] = useState<{ selection: Selection; preview: Preview }>()
  const [ack, approve] = useState(false)
  const [done, finish] = useState(false)
  const current = people.find((p) => p.id === employee)
  const before = ids(employee)
  const different = before.length !== picked.length || picked.some((id) => !before.includes(id))
  const peopleList = people.filter((p) => contains(p.name, query))
  const vendorList = vendors.filter((v) => contains([v.name, ...v.aliases].join(' '), brand))
  const total = review?.preview.total
  function reset() {
    pick(ids(employee))
    filter('')
    search('')
    show(undefined)
    finish(false)
    approve(false)
    fail('')
    setFile(undefined)
    setReplace(false)
  }
  async function submit() {
    const selection: Selection =
      review?.selection ??
      (bulk
        ? { kind: 'csv', csv: file!.csv, replace }
        : { kind: 'person', id: employee, before, vendors: picked })
    wait(true)
    fail('')
    try {
      const response = await fetch('/api/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selection, confirm: review?.preview.token, remove: ack }),
      })
      const result = await response.json()
      if (!response.ok) throw Error(result.error)
      if (review) {
        await refresh()
        finish(true)
      } else {
        show({ selection, preview: result })
        approve(false)
      }
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Falha ao processar os vínculos.')
    } finally {
      wait(false)
    }
  }
  async function load(input: HTMLInputElement) {
    const source = input.files?.[0]
    input.value = ''
    if (!source) return
    wait(true)
    fail('')
    setFile(undefined)
    try {
      if (!source.name.toLowerCase().endsWith('.csv') || source.size > 100000 || !source.size)
        throw Error()
      const csv = new TextDecoder('utf-8', { fatal: true }).decode(await source.arrayBuffer())
      setFile({ name: source.name, csv })
    } catch {
      fail('Escolha um CSV UTF-8 válido de até 100 KB.')
    } finally {
      wait(false)
    }
  }
  function template() {
    download('vinculos-modelo', [
      ['id', 'nome', 'fabricantes'],
      ...people.map((p) => [
        p.id,
        p.name,
        vendorsFor(m, p.id)
          .filter(canAssign)
          .map((v) => v.name)
          .join(','),
      ]),
    ])
  }
  return (
    <div className="stack linksEditor">
      <div className="heading">
        <div>
          <h1>Vínculos por fabricante</h1>
          <p>Defina quem atende cada fabricante de cibersegurança. As avaliações são mantidas.</p>
        </div>
        <div className="flex wrap">
          <button className="btn" onClick={() => go('activity')}>
            <History />
            Atividades
          </button>
          <button className="btn" onClick={() => go('skills', { view: 'assignments' })}>
            <Grid2x2 />
            Ver matriz
          </button>
        </div>
      </div>
      {!review ? (
        <>
          <div className="tabs">
            <button
              disabled={busy}
              className={!bulk ? 'chosen' : ''}
              aria-pressed={!bulk}
              onClick={() => {
                if (bulk) {
                  reset()
                  setBulk(false)
                }
              }}
            >
              <UserRound />
              Por técnico
            </button>
            <button
              disabled={busy}
              className={bulk ? 'chosen' : ''}
              aria-pressed={bulk}
              onClick={() => {
                if (!bulk && (!different || window.confirm('Descartar as alterações deste técnico?'))) {
                  reset()
                  setBulk(true)
                }
              }}
            >
              <FileSpreadsheet />
              Importar CSV
            </button>
          </div>
          {bulk ? (
            <section className="panel stack">
              <div className="flex wrap between">
                <div>
                  <h2>Importar vínculos</h2>
                  <p>Use o modelo preenchido com as pessoas ativas e os vínculos atuais.</p>
                </div>
                <button className="btn" onClick={template}>
                  <Download />
                  Baixar modelo
                </button>
              </div>
              <div className="importBox">
                <FileSpreadsheet />
                <strong>{file?.name || 'Selecione a planilha de vínculos'}</strong>
                <small>CSV em UTF-8 · Até 100 KB e 1.000 linhas</small>
                <label className="btn">
                  {file ? 'Trocar arquivo' : 'Selecionar arquivo'}
                  <input
                    type="file"
                    aria-label="Arquivo CSV"
                    accept=".csv"
                    disabled={busy}
                    onChange={(e) => load(e.currentTarget)}
                  />
                </label>
              </div>
              <p>
                Separe as colunas id, nome e fabricantes por ponto e vírgula. Use vírgula entre marcas.
                Mantenha o ID para distinguir homônimos. Linhas sem fabricante e pessoas ausentes no
                arquivo serão ignoradas.
              </p>
              <div className="stack importMode">
                <label className="flex">
                  <input
                    type="radio"
                    name="mode"
                    checked={!replace}
                    onChange={() => setReplace(false)}
                  />
                  Adicionar aos vínculos existentes
                </label>
                <label className="flex">
                  <input type="radio" name="mode" checked={replace} onChange={() => setReplace(true)} />
                  Substituir os vínculos de cada pessoa preenchida
                </label>
              </div>
              {replace && (
                <span className="pill warn">
                  As marcas omitidas nas linhas preenchidas serão removidas após a confirmação.
                </span>
              )}
            </section>
          ) : (
            <div className="linkPanels">
              <section className="panel stack picker">
                <div className="flex between">
                  <h2>Técnicos</h2>
                  <small>
                    {peopleList.length} de {people.length}
                  </small>
                </div>
                <SearchBox placeholder="Buscar técnico" value={query} change={search} />
                <div className="pickList">
                  {peopleList.map((p) => (
                    <button
                      key={p.id}
                      aria-pressed={p.id === employee}
                      className="result"
                      disabled={busy}
                      onClick={() => {
                        if (
                          employee !== p.id &&
                          (!different || window.confirm('Descartar as alterações deste técnico?'))
                        ) {
                          choose(p.id)
                          pick(ids(p.id))
                          filter('')
                          fail('')
                        }
                      }}
                    >
                      <span className="flex">
                        <Avatar p={p} />
                        <span>
                          {p.name}
                          <small>ID {p.id}</small>
                        </span>
                      </span>
                      <span className="linkCount">{ids(p.id).length}</span>
                    </button>
                  ))}
                  {!peopleList.length && <Empty />}
                </div>
              </section>
              <section className="panel stack">
                {current ? (
                  <>
                    <div className="flex between wrap">
                      <div className="flex">
                        <Avatar p={current} />
                        <div>
                          <h2>{current.name}</h2>
                          <small>
                            {picked.length} de {vendors.length} fabricantes selecionados
                          </small>
                        </div>
                      </div>
                      <button
                        className="link"
                        disabled={!different || busy}
                        onClick={() => pick(before)}
                      >
                        Desfazer alterações
                      </button>
                    </div>
                    <SearchBox placeholder="Buscar fabricante ou alias" value={brand} change={filter} />
                    <div className="pickVendors">
                      {vendorList.map((v) => (
                        <label key={v.id} className={picked.includes(v.id) ? 'checked' : ''}>
                          <VendorMark node={v} />
                          <span>{v.name}</span>
                          <input
                            disabled={busy}
                            aria-label={v.name}
                            type="checkbox"
                            checked={picked.includes(v.id)}
                            onChange={(e) =>
                              pick(
                                e.target.checked
                                  ? [...picked, v.id]
                                  : picked.filter((id) => id !== v.id),
                              )
                            }
                          />
                        </label>
                      ))}
                    </div>
                    {!vendorList.length && <Empty />}
                  </>
                ) : (
                  <Empty>Cadastre um colaborador ativo para começar.</Empty>
                )}
              </section>
            </div>
          )}
          <div className="flex between wrap editActions">
            <small>
              {bulk
                ? 'Confira a prévia antes de importar.'
                : 'As seleções são individuais. Revise antes de trocar de técnico.'}
            </small>
            <button
              className="btn primary"
              disabled={busy || (bulk ? !file : !different)}
              onClick={submit}
            >
              Revisar vínculos <ArrowRight />
            </button>
          </div>
        </>
      ) : (
        <section className="panel stack">
          <div className="flex between wrap">
            <h2 className="flex">
              {done && <CheckCircle2 />}
              {done ? 'Vínculos atualizados' : 'Revisar alterações'}
            </h2>
            <small>
              {review.preview.changes.length}{' '}
              {review.preview.changes.length === 1 ? 'pessoa' : 'pessoas'} ·{' '}
              {bulk ? 'Importação CSV' : 'Edição individual'}
            </small>
          </div>
          <div className="flex wrap">
            <span className="pill good">
              {total!.add} {done ? 'adicionados' : 'a adicionar'}
            </span>
            <span className="pill danger">
              {total!.remove} {done ? 'removidos' : 'a remover'}
            </span>
            <span className="pill">
              {total!.keep} {done ? 'mantidos' : 'a manter'}
            </span>
          </div>
          <div className="reviewList">
            {review.preview.changes.map((row) => (
              <div className="line" key={row.id}>
                <strong>
                  {row.name} · ID {row.id}
                </strong>
                {(['add', 'remove', 'keep'] as const).map((key) => {
                  const Icon = { add: Plus, remove: Minus, keep: Check }[key]
                  return (
                    !!row[key].length && (
                      <div className="flex wrap diff" key={key}>
                        <small>
                          {
                            {
                              add: done ? 'Adicionados' : 'Adicionar',
                              remove: done ? 'Removidos' : 'Remover',
                              keep: 'Mantidos',
                            }[key]
                          }
                        </small>
                        {row[key].map((id) => {
                          const v = vendors.find((v) => v.id === id)!
                          return (
                            <span
                              className={'pill flex ' + { add: 'good', remove: 'danger', keep: '' }[key]}
                              key={id}
                            >
                              <Icon />
                              {v.name}
                            </span>
                          )
                        })}
                      </div>
                    )
                  )
                })}
              </div>
            ))}
          </div>
          {!done && !!total!.remove && (
            <label className="flex">
              <input type="checkbox" checked={ack} onChange={(e) => approve(e.target.checked)} />
              Confirmo a remoção dos vínculos indicados
            </label>
          )}
          <div className="flex wrap between">
            {done ? (
              <>
                <button className="btn" onClick={reset}>
                  Nova alteração
                </button>
                <button className="btn primary" onClick={() => go('activity')}>
                  Ver histórico <ArrowRight />
                </button>
              </>
            ) : (
              <>
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => {
                    show(undefined)
                    approve(false)
                    fail('')
                  }}
                >
                  <ArrowLeft />
                  Voltar
                </button>
                {!total!.add && !total!.remove ? (
                  <p>Nenhuma alteração necessária.</p>
                ) : (
                  <button
                    className="btn primary"
                    disabled={busy || (!!total!.remove && !ack)}
                    onClick={submit}
                  >
                    <Check />
                    Confirmar alterações
                  </button>
                )}
              </>
            )}
          </div>
        </section>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
