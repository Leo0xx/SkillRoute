import { createContext, useContext, useState, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  X,
  MessageCircle,
  ArrowRight,
  ChevronRight,
  Search,
  Copy,
  ExternalLink,
  Inbox,
} from 'lucide-react'
import type { Data } from '@/server/repository'
import type { Model, Row, Person, Grade } from '@/domain/project'
import { levels, statuses, date } from '@/domain/metrics'
import { titleFor } from '@/domain/search'
import { buildTeamsChatUrl } from '@/domain/teams'
export type Params = Record<string, string>
export type Popup =
  | { kind: 'contact'; person: Person; row?: Row }
  | { kind: 'grade'; person: Person; row: Row }
  | { kind: 'details'; row: Row }
  | { kind: 'palette' | 'settings' }
  | { kind: 'edit'; entity: string; id?: number; parentId?: number }
export type Workspace = {
  data: Data
  m: Model
  page: string
  params: Params
  go: (page: string, params?: Params, replace?: boolean) => void
  open: (p: Popup | null) => void
  notify: (s: string) => void
  refresh: () => Promise<void>
  save: (values: unknown) => Promise<void>
  ask: (q: string) => void
}
export const Store = createContext<Workspace>(null!)
export const useApp = () => useContext(Store)
export function Modal({
  title,
  children,
  drawer = false,
  close,
}: {
  title: string
  children: ReactNode
  drawer?: boolean
  close?: () => void
}) {
  const { open } = useApp()
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) close ? close() : open(null)
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className={drawer ? 'modal drawer' : 'modal'} aria-describedby={undefined}>
          <div className="flex between">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close aria-label="Fechar" className="icon">
              <X />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
export function Empty({ children = 'Nenhum resultado para esta seleção.' }: { children?: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={28} />
      {children}
    </div>
  )
}
export function Select({
  label,
  value,
  onChange,
  items,
  all = true,
  disabled = false,
}: {
  label: string
  value?: string
  onChange: (v: string) => void
  items: [string | number, string][]
  all?: boolean
  disabled?: boolean
}) {
  return (
    <select
      disabled={disabled}
      aria-label={label}
      title={label}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
    >
      {all && <option value="">{label}</option>}
      {items.map(([id, n]) => (
        <option key={id} value={id}>
          {n}
        </option>
      ))}
    </select>
  )
}
export function SearchBox({
  value,
  change,
  placeholder = 'Pesquisar',
}: {
  value: string
  change: (v: string) => void
  placeholder?: string
}) {
  return (
    <label className="searchBox">
      <Search />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  )
}
export function Avatar({ p }: { p: Person }) {
  const { data } = useApp()
  const [failed, fail] = useState<number>()
  return (
    <span className={'avatar av' + (p.id % 5)} aria-hidden="true">
      {failed !== p.id && data.photoIds?.includes(p.id) ? (
        <img src={'/api/photos/' + p.id} alt="" onError={() => fail(p.id)} />
      ) : (
        p.name
          .split(' ')
          .map((n) => n[0])
          .slice(0, 2)
          .join('')
      )}
    </span>
  )
}
export function PersonLink({ p, row }: { p: Person; row?: Row }) {
  const { go, m } = useApp()
  return (
    <button
      className="person"
      onClick={() => go('people', { id: String(p.id), ...(row ? { skill: String(row.id) } : {}) })}
    >
      <Avatar p={p} />
      <span>
        {p.name}
        <small>{titleFor(p, m)}</small>
      </span>
    </button>
  )
}
export function Contact({ p, row, compact }: { p: Person; row?: Row; compact?: boolean }) {
  const { open } = useApp()
  if (!p.upn) return null
  return (
    <button
      title="Contatar pelo Teams"
      className={compact ? 'icon' : 'btn'}
      onClick={() => open({ kind: 'contact', person: p, row })}
    >
      <MessageCircle />
      {!compact && 'Contatar pelo Teams'}
    </button>
  )
}
export function ContactModal({ p, row }: { p: Person; row?: Row }) {
  const { data, notify, open } = useApp()
  const [msg, setMsg] = useState(
    'Olá, ' +
      p.name.split(' ')[0] +
      '! Tudo bem? Preciso de ajuda com ' +
      (row ? row.type.name.toLocaleLowerCase('pt-BR') + ' de ' + row.item.name : 'uma demanda técnica') +
      '. Você poderia me ajudar?',
  )
  const upn = p.upn
  const href = data.teamsEnabled && upn && buildTeamsChatUrl(upn, msg, data.tenant)
  function copy(s: string) {
    navigator.clipboard.writeText(s).then(
      () => notify('Copiado para a área de transferência.'),
      () => notify('Não foi possível copiar. Selecione o texto.'),
    )
  }
  return (
    <Modal title="Contatar pelo Teams">
      <div className="flex">
        <Avatar p={p} />
        <div>
          <b>{p.name}</b>
          <small>{p.role}</small>
        </div>
      </div>
      {upn ? (
        <button className="link" onClick={() => copy(upn)}>
          {upn}
          <Copy />
        </button>
      ) : (
        <small>UPN não informado.</small>
      )}
      {row && <div className="hint">{row.label}</div>}
      <label>
        Mensagem sugerida
        <textarea rows={5} maxLength={800} value={msg} onChange={(e) => setMsg(e.target.value)} />
      </label>
      <small>
        {data.demo
          ? 'Destinatário fictício. A abertura do Teams está desativada.'
          : href
            ? 'Confira o texto antes de enviar no Teams.'
            : 'Teams indisponível. Confira a mensagem e o endereço.'}
      </small>
      <div className="flex wrap end">
        <button className="btn" onClick={() => open(null)}>
          Cancelar
        </button>
        <button className="btn" onClick={() => copy(msg)}>
          <Copy />
          Copiar mensagem
        </button>
        {href ? (
          <a className="btn primary" href={href} rel="noreferrer" target="_blank">
            Abrir Teams <ExternalLink />
          </a>
        ) : (
          <button className="btn primary" disabled>
            Abrir Teams
          </button>
        )}
      </div>
    </Modal>
  )
}
export function GradeBadge({ a }: { a?: Grade }) {
  return (
    <span
      className={'grade g' + a?.level}
      title={
        a ? levels[a.level] + ' · ' + statuses[a.status] + ' · ' + date(a.updatedAt) : 'Não avaliado'
      }
    >
      {a?.level ?? '—'}
    </span>
  )
}
export function RowModal({ row }: { row: Row }) {
  const { m, open, go } = useApp()
  return (
    <Modal title={row.item.name} drawer>
      <h3>{row.type.name}</h3>
      <div className="hint">
        {row.count} profissionais aptos · {row.required ? 'Meta ' + row.target : 'Sem meta'}
      </div>
      {row.grades
        .slice()
        .sort((a, b) => b.level - a.level)
        .map((a) => {
          const p = m.people.find((p) => p.id === a.employeeId)!
          return (
            <div className="flex between line" key={a.id}>
              <PersonLink p={p} row={row} />
              <button className="flex" onClick={() => open({ kind: 'grade', row, person: p })}>
                <GradeBadge a={a} />
                <ChevronRight />
              </button>
              <Contact p={p} row={row} compact />
            </div>
          )
        })}
      {!row.grades.length && <Empty>Sem avaliações.</Empty>}
      <button className="btn" onClick={() => go('skills', { skill: String(row.id) })}>
        Abrir na matriz <ArrowRight />
      </button>
    </Modal>
  )
}
export function download(name: string, rows: (string | number)[][]) {
  const data = rows
    .map((r) =>
      r
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[\s]*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(';'),
    )
    .join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + data], { type: 'text/csv;charset=utf-8' }))
  a.download = name + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
