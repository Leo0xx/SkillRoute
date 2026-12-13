import { AssignedVendors } from './roster'
import { peopleFor, vendorsFor } from '@/domain/roster'
import { useState } from 'react'
import {
  ArrowLeft,
  Columns2,
  Copy,
  ChevronRight,
  Download,
  Plus,
  Sparkles,
  Grid2x2,
  Pencil,
} from 'lucide-react'
import {
  useApp,
  Select,
  SearchBox,
  Empty,
  Avatar,
  PersonLink,
  Contact,
  GradeBadge,
  download,
} from '@/components/shared'
import { titleFor, inNode, contains } from '@/domain/search'
import { date, pct, coverage, eligible, levels, statuses, day } from '@/domain/metrics'
import type { Row, Person } from '@/domain/project'
import { VendorMark } from '@/components/vendor-mark'
import { Distribution, Heatmap } from './dashboard'
function Back({ text }: { text: string }) {
  const { go, page } = useApp()
  return (
    <button className="link" onClick={() => go(page)}>
      <ArrowLeft />
      {text}
    </button>
  )
}
function Tabs({
  items,
  active,
  change,
}: {
  items: string[]
  active: string
  change: (s: string) => void
}) {
  return (
    <div className="tabs">
      {items.map((s) => (
        <button className={s === active ? 'chosen' : ''} key={s} onClick={() => change(s)}>
          {s}
        </button>
      ))}
    </div>
  )
}
function PersonCard({
  p,
  rows,
  children,
  context,
}: {
  p: Person
  rows: Row[]
  children?: React.ReactNode
  context?: Row
}) {
  const { m } = useApp()
  const vendors = vendorsFor(m, p.id)
  return (
    <article className="panel stack">
      <PersonLink p={p} row={context} />
      <p>{p.role}</p>
      {!!vendors.length && <AssignedVendors p={p} />}
      {(!vendors.length || !!rows.length) && (
        <div className="flex wrap">
          {[...new Set(rows.map((r) => r.root.name))].slice(0, 3).map((n) => (
            <span className="pill" key={n}>
              {n}
            </span>
          ))}
          {!rows.length && <small>Sem competências validadas no nível autônomo.</small>}
        </div>
      )}
      <div className="flex between wrap">
        {children}
        <Contact p={p} row={context} />
      </div>
    </article>
  )
}
export function People() {
  const { m, params: f, go, data, open } = useApp()
  const [selected, set] = useState<number[]>([])
  const person = m.people.find((p) => String(p.id) === f.id)
  const people = m.people.filter(
    (p) =>
      (!f.team || String(p.teamId) === f.team) &&
      (!f.vendor || vendorsFor(m, p.id).some((v) => v.id === +f.vendor)) &&
      contains(
        [
          p.name,
          p.role,
          p.email,
          titleFor(p, m),
          ...vendorsFor(m, p.id).flatMap((v) => [v.name, ...v.aliases]),
        ].join(' '),
        f.q,
      ),
  )
  const compare = m.people.filter((p) => f.compare?.split(',').includes(String(p.id))).slice(0, 4)
  if (person) return <Profile p={person} />
  if (compare.length >= 2) return <Compare people={compare} />
  return (
    <div className="stack">
      <div className="heading">
        <div>
          <h1>Pessoas</h1>
          <p>
            {m.assignments.length
              ? 'Técnicos e fabricantes atendidos pela equipe de cibersegurança.'
              : 'Diretório de colaboradores ativos e especialidades validadas.'}
          </p>
        </div>
        {data.write && (
          <button className="btn primary" onClick={() => open({ kind: 'edit', entity: 'employee' })}>
            <Plus />
            Novo colaborador
          </button>
        )}
      </div>
      <div className="toolbar">
        <SearchBox
          placeholder={m.assignments.length ? 'Buscar pessoa ou fabricante' : 'Buscar pessoa ou cargo'}
          value={f.q || ''}
          change={(q) => go('people', { ...f, q }, true)}
        />
        <Select
          label="Todas as equipes"
          value={f.team}
          items={m.teams.map((t) => [t.id, t.name])}
          onChange={(team) => go('people', { ...f, team }, true)}
        />
        {!!m.assignments.length && (
          <Select
            label="Fabricante"
            value={f.vendor}
            items={m.vendors.filter((v) => v.inScope).map((v) => [v.id, v.name])}
            onChange={(vendor) => go('people', { ...f, vendor }, true)}
          />
        )}
        <Tabs
          items={['Cards', 'Lista']}
          active={f.view || 'Cards'}
          change={(view) => go('people', { ...f, view }, true)}
        />
        <button
          className="btn"
          disabled={selected.length < 2}
          onClick={() => go('people', { compare: selected.join(',') })}
        >
          <Columns2 />
          Comparar ({selected.length}/4)
        </button>
      </div>
      <div className={f.view === 'Lista' ? 'list' : 'cards'}>
        {people.map((p) => (
          <PersonCard
            p={p}
            key={p.id}
            rows={m.rows.filter((r) => r.grades.some((a) => a.employeeId === p.id && eligible(a)))}
          >
            <label className="flex">
              <input
                type="checkbox"
                checked={selected.includes(p.id)}
                disabled={selected.length >= 4 && !selected.includes(p.id)}
                onChange={(e) =>
                  set(e.target.checked ? [...selected, p.id] : selected.filter((n) => n !== p.id))
                }
              />
              Comparar
            </label>
          </PersonCard>
        ))}
      </div>
      {!people.length && <Empty />}
    </div>
  )
}
function Compare({ people }: { people: Person[] }) {
  const { m, params, open } = useApp()
  const [node, select] = useState(params.node || '')
  const rows = m.rows.filter(
    (r) =>
      (!node || inNode(r, +node)) && r.grades.some((a) => people.some((p) => p.id === a.employeeId)),
  )
  return (
    <div className="stack">
      <Back text="Pessoas" />
      <h1>Comparação de competências</h1>
      <Select
        label="Todos os produtos"
        value={node}
        items={m.catalog.map((n) => [n.id, n.name])}
        onChange={select}
      />
      {!!m.assignments.length && (
        <div className="panel scroll">
          <table>
            <thead>
              <tr>
                <th>Fabricantes atendidos</th>
                {people.map((p) => (
                  <th key={p.id}>{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {m.vendors
                .filter((v) => peopleFor(m, v.id).some((p) => people.includes(p)))
                .map((v) => (
                  <tr key={v.id}>
                    <td>
                      <div className="flex">
                        <VendorMark node={v} />
                        {v.name}
                      </div>
                    </td>
                    {people.map((p) => (
                      <td key={p.id}>{peopleFor(m, v.id).includes(p) ? 'Vinculado' : '—'}</td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="panel scroll">
        <table>
          <thead>
            <tr>
              <th>Competência</th>
              {people.map((p) => (
                <th key={p.id}>
                  <PersonLink p={p} />
                  <Contact p={p} compact />
                  {m.credentials
                    .filter((c) => c.employeeId === p.id)
                    .map((c) => (
                      <small key={c.id}>{c.name}</small>
                    ))}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.label}</td>
                {people.map((p) => {
                  const a = r.grades.find((a) => a.employeeId === p.id)
                  return (
                    <td key={p.id}>
                      <button onClick={() => open({ kind: 'grade', person: p, row: r })}>
                        <GradeBadge a={a} />
                        {a && (
                          <small>
                            {statuses[a.status]} · {date(a.updatedAt)}
                          </small>
                        )}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty />}
      </div>
    </div>
  )
}
function Profile({ p }: { p: Person }) {
  const { m, params, open, notify, data } = useApp()
  const [tab, set] = useState('Competências')
  const rows = m.rows
    .filter((r) => r.grades.some((a) => a.employeeId === p.id))
    .map((r) => ({ ...r, grades: r.grades.filter((a) => a.employeeId === p.id) }))
    .sort(
      (a, b) =>
        Number(b.id === +params.skill) - Number(a.id === +params.skill) ||
        b.grades[0].level - a.grades[0].level,
    )
  return (
    <div className="stack">
      <Back text="Pessoas" />
      <section className="panel flex wrap profile">
        <Avatar p={p} />
        <div>
          <h1>{p.name}</h1>
          <p>
            {p.role} · {titleFor(p, m)}
          </p>
          {p.email && (
            <button
              className="link"
              onClick={() =>
                navigator.clipboard.writeText(p.email!).then(() => notify('E-mail copiado.'))
              }
            >
              {p.email}
              <Copy />
            </button>
          )}
        </div>
        <Contact p={p} row={rows.find((r) => r.id === +params.skill)} />
        {data.write && (
          <button
            className="icon"
            title="Editar pessoa"
            onClick={() => open({ kind: 'edit', entity: 'employee', id: p.id })}
          >
            <Pencil />
          </button>
        )}
      </section>
      {!!vendorsFor(m, p.id).length && (
        <section className="panel stack">
          <h2>Fabricantes atendidos</h2>
          <AssignedVendors p={p} />
          <small>
            Vínculos de atendimento. Avaliações e certificações são registradas separadamente.
          </small>
        </section>
      )}
      <Tabs items={['Competências', 'Resumo', 'Certificações', 'Histórico']} active={tab} change={set} />
      <div className="panel">
        {tab === 'Certificações' ? (
          <Credentials person={p.id} />
        ) : tab === 'Resumo' ? (
          <>
            <h2>Distribuição de níveis</h2>
            <Distribution rows={rows} />
          </>
        ) : (
          <>
            {(tab === 'Histórico'
              ? rows.slice().sort((a, b) => b.grades[0].updatedAt.localeCompare(a.grades[0].updatedAt))
              : rows
            ).map((r) => {
              const a = r.grades[0]
              return (
                <div className="line flex" key={r.id}>
                  <button className="result" onClick={() => open({ kind: 'grade', person: p, row: r })}>
                    <span>
                      {r.label}
                      <small>
                        {statuses[a.status]} · {date(a.updatedAt)}
                      </small>
                    </span>
                    <span>
                      <GradeBadge a={a} /> {levels[a.level]}
                    </span>
                  </button>
                  <Contact row={r} p={p} compact />
                </div>
              )
            })}
            {!rows.length && <Empty>Sem avaliações.</Empty>}
          </>
        )}
      </div>
    </div>
  )
}
export function Products() {
  const { m, go, params: f, open, data, ask } = useApp()
  const n = m.catalog.find((n) => String(n.id) === f.id)
  const [tab, set] = useState('Competências')
  const [view, change] = useState('Cards')
  const [q, search] = useState('')
  const list = n
    ? m.catalog.filter((c) => c.parentId === n.id)
    : q
      ? m.catalog.filter((c) => contains(c.name + ' ' + c.aliases.join(' '), q))
      : m.vendors
  const teamRows = m.rows.map((r) => {
    if (!f.team) return r
    const grades = r.grades.filter((a) =>
      m.people.some((p) => p.id === a.employeeId && String(p.teamId) === f.team),
    )
    return { ...r, grades, count: grades.filter((a) => eligible(a)).length }
  })
  const rows = n ? teamRows.filter((r) => inNode(r, n.id)) : []
  const qualified = (rows: Row[]) =>
    m.people.filter((p) => rows.some((r) => r.grades.some((a) => a.employeeId === p.id && eligible(a))))
  const people = qualified(rows)
  const root = n ? m.path(n.id)[0] : null
  const directory = m.assignments.length > 0
  const assigned = root ? peopleFor(m, root.id, f.team) : []
  const cards = (
    <div className={view === 'Lista' ? 'list' : 'cards'}>
      {list.map((node) => {
        const subset = teamRows.filter((r) => inNode(r, node.id))
        const value = coverage(subset)
        const productCount = m.products.filter((c) => c.parentId === node.id).length
        const brand = m.path(node.id)[0]
        const contacts = peopleFor(m, brand.id, f.team)
        const blank = node.kind === 'vendor' && !productCount && !subset.length
        return (
          <button
            className={blank ? 'panel stack product blankVendor' : 'panel stack product'}
            key={node.id}
            onClick={() => {
              set('Competências')
              go('products', { id: String(node.id), team: f.team })
            }}
          >
            <div className="flex">
              <VendorMark node={m.path(node.id)[0]} />
              <h2>{node.name}</h2>
              <ChevronRight />
            </div>
            {directory ? (
              <>
                <small>
                  {node.kind === 'vendor'
                    ? productCount + (productCount === 1 ? ' produto' : ' produtos')
                    : brand.name}
                </small>
                {!brand.inScope ? (
                  <span className="pill">Infraestrutura · Fora do escopo</span>
                ) : contacts.length ? (
                  <div className="flex wrap">
                    {contacts.map((p) => (
                      <span className="flex" key={p.id}>
                        <Avatar p={p} />
                        {p.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="pill warn">Sem técnico indicado</span>
                )}
              </>
            ) : blank ? (
              <small>Sem produtos cadastrados</small>
            ) : (
              <>
                <small>
                  {node.description ||
                    m
                      .path(node.id)
                      .map((v) => v.name)
                      .join(' › ')}
                </small>
                <span>
                  {node.kind === 'vendor'
                    ? productCount + (productCount === 1 ? ' produto' : ' produtos')
                    : subset.length + ' competências'}{' '}
                  · {qualified(subset).length} profissionais aptos
                </span>
                <div className="flex between">
                  <div className="track">
                    <div style={{ width: (value ?? 0) + '%' }} />
                  </div>
                  <b>{pct(value)}</b>
                </div>
              </>
            )}
          </button>
        )
      })}
    </div>
  )
  if (!n)
    return (
      <div className="stack">
        <div className="heading">
          <div>
            <h1>Produtos</h1>
            <p>
              {m.vendors.length} fabricantes · {m.products.length} produtos
            </p>
          </div>
          {data.write && (
            <button className="btn primary" onClick={() => open({ kind: 'edit', entity: 'catalog' })}>
              <Plus />
              Novo item
            </button>
          )}
        </div>
        <div className="toolbar">
          <SearchBox value={q} change={search} placeholder="Fabricante, produto ou alias" />
          <Tabs items={['Cards', 'Lista']} active={view} change={change} />
        </div>
        {cards}
        {!list.length && <Empty />}
      </div>
    )
  return (
    <div className="stack">
      <Back text="Produtos" />
      <div className="heading">
        <div>
          <div className="flex vendorTitle">
            <VendorMark node={m.path(n.id)[0]} />
            <h1>{n.name}</h1>
          </div>
          <p>
            {m
              .path(n.id)
              .map((v) => v.name)
              .join(' › ')}{' '}
            {directory
              ? root?.inScope
                ? ' · Cibersegurança'
                : ' · Infraestrutura fora do escopo'
              : ' · ' + people.length + ' profissionais aptos · Cobertura ' + pct(coverage(rows))}
          </p>
        </div>
        <div className="flex wrap">
          {data.write && (
            <button
              className="icon"
              title="Editar item"
              onClick={() => open({ kind: 'edit', entity: 'catalog', id: n.id })}
            >
              <Pencil />
            </button>
          )}
          {root?.inScope && (
            <>
              <button
                className="btn"
                onClick={() =>
                  go(
                    'skills',
                    directory
                      ? { view: 'assignments', vendor: String(root.id) }
                      : { node: f.id, team: f.team },
                  )
                }
              >
                <Grid2x2 />
                Matriz
              </button>
              <button
                className="btn primary"
                onClick={() =>
                  ask(
                    'Quem conhece ' +
                      m
                        .path(n.id)
                        .map((v) => v.name)
                        .join(' ') +
                      '?',
                  )
                }
              >
                <Sparkles />
                {directory ? 'Consultar assistente' : 'Encontrar especialista'}
              </button>
            </>
          )}
        </div>
      </div>
      {f.team && <small>Equipe · {m.teams.find((t) => t.id === +f.team)?.name}</small>}
      {directory && root?.inScope && (
        <section className="panel stack">
          <h2>Técnicos vinculados a {root.name}</h2>
          <div className="flex wrap">
            {assigned.map((p) => (
              <PersonLink key={p.id} p={p} />
            ))}
            {!assigned.length && <small>Sem técnico indicado.</small>}
          </div>
          <small>
            O vínculo é com o fabricante. A aptidão por produto e atividade depende de uma avaliação.
          </small>
        </section>
      )}
      {cards}
      {!root?.inScope ? (
        <p className="hint">
          Os produtos de infraestrutura permanecem no catálogo e estão fora dos indicadores e alertas.
        </p>
      ) : n.kind === 'vendor' && !rows.length && !list.length ? (
        <div className="panel stack">
          <Empty>Este fabricante ainda não tem produtos ou competências cadastrados.</Empty>
          {data.write && (
            <button
              className="btn"
              onClick={() => open({ kind: 'edit', entity: 'catalog', parentId: n.id })}
            >
              <Plus />
              Cadastrar primeiro produto
            </button>
          )}
        </div>
      ) : (
        <>
          <Tabs
            items={[
              'Competências',
              directory ? 'Pessoas aptas' : 'Pessoas',
              'Cobertura',
              'Certificações',
            ]}
            active={tab}
            change={set}
          />
          {tab.startsWith('Pessoas') ? (
            <div className="cards">
              {people.map((p) => (
                <PersonCard
                  key={p.id}
                  p={p}
                  rows={rows.filter((r) => r.grades.some((a) => a.employeeId === p.id && eligible(a)))}
                />
              ))}
              {!people.length && <Empty />}
            </div>
          ) : (
            <div className="panel">
              {tab === 'Cobertura' ? (
                <>
                  <Heatmap rows={rows} />
                  <Distribution rows={rows} />
                </>
              ) : tab === 'Certificações' ? (
                <Credentials node={n.id} />
              ) : (
                <>
                  {rows.map((r) => (
                    <button
                      key={r.id}
                      className="result line"
                      onClick={() => open({ kind: 'details', row: r })}
                    >
                      {r.item.name} · {r.type.name}
                      <span>
                        {r.required
                          ? r.count + ' aptos / meta ' + r.target
                          : r.grades.length
                            ? r.count + ' aptos'
                            : 'Sem avaliação'}{' '}
                        <ChevronRight />
                      </span>
                    </button>
                  ))}
                  {!rows.length && <Empty />}
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
export function Credentials({ person, node }: { person?: number; node?: number }) {
  const { m, params, data, open } = useApp()
  const [q, search] = useState(params.q || ''),
    [state, set] = useState('')
  const certs = m.credentials
    .filter(
      (c) =>
        (!person || c.employeeId === person) &&
        (!node || m.path(c.catalogId).some((v) => v.id === node)),
    )
    .map((c) => {
      const left = c.expiresAt ? (Date.parse(c.expiresAt) - Date.now()) / day : Infinity
      return {
        ...c,
        p: m.people.find((p) => p.id === c.employeeId)!,
        state: !c.expiresAt
          ? 'Sem vencimento'
          : left < 0
            ? 'Expirada'
            : left < 30
              ? 'Próxima do vencimento'
              : 'Ativa',
      }
    })
    .filter(
      (c) =>
        (!state || state === c.state) &&
        contains(
          c.name +
            ' ' +
            c.p.name +
            ' ' +
            m
              .path(c.catalogId)
              .map((n) => n.name)
              .join(' '),
          q,
        ),
    )
  return (
    <div className="stack">
      {!person && !node && <h1>Certificações</h1>}
      <div className="toolbar">
        <SearchBox value={q} change={search} placeholder="Buscar certificação" />
        <Select
          label="Situação"
          value={state}
          onChange={set}
          items={['Ativa', 'Expirada', 'Próxima do vencimento', 'Sem vencimento'].map((n) => [n, n])}
        />
        <button
          className="btn"
          onClick={() =>
            download('certificacoes', [
              ['Pessoa', 'Credencial', 'Situação', 'Validade'],
              ...certs.map((c) => [c.p.name, c.name, c.state, c.expiresAt ? date(c.expiresAt) : '']),
            ])
          }
        >
          <Download />
          CSV
        </button>
        {data.write && (
          <button className="btn primary" onClick={() => open({ kind: 'edit', entity: 'credential' })}>
            <Plus />
            Cadastrar
          </button>
        )}
      </div>
      <div className="panel scroll">
        <table>
          <thead>
            <tr>
              <th>Pessoa</th>
              <th>Certificação</th>
              <th>Validade</th>
              <th>Situação</th>
              {data.write && <th>Editar</th>}
            </tr>
          </thead>
          <tbody>
            {certs.map((c) => (
              <tr key={c.id}>
                <td>
                  <PersonLink p={c.p} />
                </td>
                <td>{c.name}</td>
                <td>{c.expiresAt ? date(c.expiresAt) : '—'}</td>
                <td>{c.state}</td>
                {data.write && (
                  <td>
                    <button
                      className="icon"
                      title="Editar certificação"
                      onClick={() => open({ kind: 'edit', entity: 'credential', id: c.id })}
                    >
                      <Pencil />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!certs.length && <Empty />}
      </div>
    </div>
  )
}
