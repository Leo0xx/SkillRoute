import { useState } from 'react'
import { BadgeCheck, CalendarClock, Clock3, FileX2, Pencil, Plus } from 'lucide-react'
import { Export } from '@/components/export'
import { useApp, Select, SearchBox, Empty, PersonLink } from '@/components/shared'
import { VendorMark } from '@/components/vendor-mark'
import { credentialState, currentCredential } from '@/domain/credentials'
import { contains } from '@/domain/search'
import { date } from '@/domain/metrics'

export function Credentials({ person, node }: { person?: number; node?: number }) {
  const { m, params, data, open } = useApp()
  const [q, search] = useState(params.q || ''),
    [state, set] = useState(''),
    [vendor, chooseVendor] = useState(''),
    [employee, choosePerson] = useState('')
  const full = !person && !node
  const now = Date.now()
  const filtered = m.credentials
    .flatMap((c) => {
      const path = m.path(c.catalogId)
      const p = m.people.find((p) => p.id === c.employeeId)
      if (
        !p ||
        (person && p.id !== person) ||
        (employee && p.id !== +employee) ||
        (node && !path.some((x) => x.id === node)) ||
        (vendor && path[0].id !== +vendor)
      )
        return []
      if (!contains([p.name, c.name, ...path.flatMap((n) => [n.name, ...n.aliases])].join(' '), q))
        return []
      return [
        {
          ...c,
          p,
          root: path[0],
          item: path
            .slice(1)
            .map((x) => x.name)
            .join(' › '),
          state: credentialState(c, now),
        },
      ]
    })
    .sort(
      (a, b) =>
        Number(a.state === 'Expirada') - Number(b.state === 'Expirada') ||
        (a.expiresAt || 'z').localeCompare(b.expiresAt || 'z') ||
        a.name.localeCompare(b.name),
    )
  const records = filtered.filter(
    (c) => !state || (state === 'Vigentes' ? currentCredential(c, now) : state === c.state),
  )
  const cards = [
    ['Vigentes', BadgeCheck],
    ['Próxima do vencimento', CalendarClock],
    ['Expirada', FileX2],
    ['Aguardando validação', Clock3],
  ] as const
  const labels = ['Vigentes', 'Vencem em até 30 dias', 'Expiradas', 'Aguardando validação']
  const states = [
    'Vigentes',
    'Ativa',
    'Próxima do vencimento',
    'Expirada',
    'Sem vencimento',
    'Aguardando validação',
  ]
  const reset = () => {
    search('')
    set('')
    choosePerson('')
    chooseVendor('')
  }
  return (
    <div className="stack certs">
      <div className="heading">
        {full ? (
          <div>
            <h1>Certificações</h1>
            <p>Acompanhe a validade das credenciais por pessoa e fabricante.</p>
          </div>
        ) : (
          <h2>Certificações</h2>
        )}
        <div className="flex wrap">
          <Export
            name="certificacoes"
            disabled={!records.length}
            rows={() => [
              [
                'Pessoa',
                'Fabricante',
                'Produto ou módulo',
                'Credencial',
                'Emissão',
                'Validade',
                'Situação',
              ],
              ...records.map((c) => [
                c.p.name,
                c.root.name,
                c.item,
                c.name,
                date(c.issuedAt),
                c.expiresAt ? date(c.expiresAt) : '',
                c.state,
              ]),
            ]}
          />
          {data.write && (
            <button className="btn" onClick={() => open({ kind: 'edit', entity: 'credential' })}>
              <Plus />
              Cadastrar
            </button>
          )}
        </div>
      </div>
      {full && (
        <div className="kpis">
          {cards.map(([name, Icon], i) => (
            <button
              key={name}
              className={'panel kpi tone' + [1, 3, 2, 0][i]}
              aria-pressed={state === name}
              onClick={() => set(name === state ? '' : name)}
            >
              <span className="flex">
                <span className="tile">
                  <Icon />
                </span>
                {labels[i]}
              </span>
              <strong>
                {
                  filtered.filter((c) =>
                    name === 'Vigentes' ? currentCredential(c, now) : c.state === name,
                  ).length
                }
              </strong>
            </button>
          ))}
        </div>
      )}
      <section className={full ? 'panel stack' : 'stack'}>
        <div className="toolbar">
          <SearchBox placeholder="Buscar certificação" value={q} change={search} />
          {!node && (
            <Select
              label="Fabricante"
              value={vendor}
              onChange={chooseVendor}
              items={m.vendors
                .filter((v) => v.inScope)
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((v) => [v.id, v.name])}
            />
          )}
          {!person && (
            <Select
              label="Colaborador"
              value={employee}
              onChange={choosePerson}
              items={m.people.map((p) => [p.id, p.name])}
            />
          )}
          <Select label="Situação" value={state} onChange={set} items={states.map((s) => [s, s])} />
          {!!(q || state || vendor || employee) && (
            <button className="link" onClick={reset}>
              Limpar filtros
            </button>
          )}
        </div>
        <div className="flex between wrap">
          <small>
            {records.length} {records.length === 1 ? 'credencial' : 'credenciais'}
          </small>
          <small>Vigentes incluem as que vencem em até 30 dias. Datas no horário de Brasília.</small>
        </div>
        {records.length ? (
          <div className="scroll">
            <table aria-label="Credenciais">
              <thead>
                <tr>
                  <th>Certificação</th>
                  {!person && <th>Pessoa</th>}
                  <th>Emissão</th>
                  <th>Validade</th>
                  <th>Situação</th>
                  {data.write && <th>Editar</th>}
                </tr>
              </thead>
              <tbody>
                {records.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="flex certBrand">
                        <VendorMark node={c.root} />
                        <div>
                          <b>{c.name}</b>
                          <small>{[c.root.name, c.item].filter(Boolean).join(' · ')}</small>
                        </div>
                      </div>
                    </td>
                    {!person && (
                      <td>
                        <PersonLink p={c.p} />
                      </td>
                    )}
                    <td data-field="Emissão">{date(c.issuedAt)}</td>
                    <td data-field="Validade">{c.expiresAt ? date(c.expiresAt) : '—'}</td>
                    <td className="certState">
                      <span
                        className={
                          'pill ' +
                          (c.state === 'Expirada'
                            ? 'danger'
                            : c.state === 'Próxima do vencimento'
                              ? 'warn'
                              : currentCredential(c, now)
                                ? 'good'
                                : '')
                        }
                      >
                        {c.state}
                      </span>
                    </td>
                    {data.write && (
                      <td className="certEdit">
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
          </div>
        ) : (
          <Empty>Nenhuma credencial para esta seleção.</Empty>
        )}
        {full && data.write && (
          <small>Para reativar uma credencial arquivada, abra Cadastros e selecione Certificação.</small>
        )}
      </section>
    </div>
  )
}
