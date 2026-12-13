import { useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Columns3, Check, X } from 'lucide-react'
import { Empty, Modal, SearchBox, Avatar, useApp, Select } from '@/components/shared'
import { contains } from '@/domain/search'
import { levels, statuses } from '@/domain/metrics'
import type { Person, Row, Grade } from '@/domain/project'

export function ColumnPicker({
  available,
  visible,
  apply,
}: {
  available: Person[]
  visible: Person[]
  apply: (ids: string) => void
}) {
  const [shown, show] = useState(false)
  const [q, search] = useState('')
  const [choice, set] = useState<number[]>([])
  const filtered = available.filter((p) => contains(p.name, q))
  return (
    <>
      <button
        className="btn"
        onClick={() => {
          search('')
          set(visible.map((p) => p.id))
          show(true)
        }}
      >
        <Columns3 />
        Colunas{visible.length !== available.length ? ' (' + visible.length + ')' : ''}
      </button>
      {shown && (
        <Modal title="Colunas da matriz" close={() => show(false)}>
          <SearchBox value={q} change={search} placeholder="Pesquisar colaborador" />
          <div className="flex between">
            <button className="link" onClick={() => set(available.map((p) => p.id))}>
              Selecionar todos
            </button>
            <button className="link" onClick={() => set([])}>
              Desmarcar todos
            </button>
          </div>
          <div className="choices">
            {filtered.map((p) => (
              <label className="flex" key={p.id}>
                <input
                  type="checkbox"
                  aria-label={p.name}
                  checked={choice.includes(p.id)}
                  onChange={(e) =>
                    set(e.target.checked ? [...choice, p.id] : choice.filter((id) => id !== p.id))
                  }
                />
                <Avatar p={p} />
                {p.name}
              </label>
            ))}
            {!filtered.length && <Empty />}
          </div>
          <div className="flex between">
            <small>
              {choice.length} de {available.length} pessoas
            </small>
            <button
              className="btn primary"
              disabled={!choice.length}
              onClick={() => {
                apply(choice.length === available.length ? '' : choice.join(','))
                show(false)
              }}
            >
              Aplicar seleção
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

export function GradeEditor({
  row,
  p,
  grade,
  anchor,
  close,
}: {
  row: Row
  p: Person
  anchor: HTMLButtonElement
  grade?: Grade
  close: () => void
}) {
  const { save } = useApp()
  const [level, setLevel] = useState(String(grade?.level ?? ''))
  const [status, setStatus] = useState<string>(grade?.status ?? 'pending')
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  return (
    <Popover.Root
      modal
      open
      onOpenChange={(open) => {
        if (!open && !busy) close()
      }}
    >
      <Popover.Anchor virtualRef={{ current: anchor }} />
      <Popover.Portal>
        <Popover.Content
          className="gradeEditor"
          collisionPadding={12}
          sideOffset={7}
          sticky="always"
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            anchor.focus({ preventScroll: true })
          }}
        >
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault()
              if (busy || level === '') return
              wait(true)
              try {
                await save({
                  entity: 'assessment',
                  employeeId: p.id,
                  competencyId: row.id,
                  previous: grade?.updatedAt ?? null,
                  level: Number(level),
                  status,
                })
                close()
              } catch (e) {
                fail((e as Error).message)
                wait(false)
              }
            }}
          >
            <div className="flex wrap">
              <Avatar p={p} />
              <div className="gradeTarget">
                <Popover.Title asChild>
                  <b>{p.name}</b>
                </Popover.Title>
                <Popover.Description asChild>
                  <small>{row.label}</small>
                </Popover.Description>
              </div>
            </div>
            <div className="gradeFields">
              <label>
                Nível
                <Select
                  label="Novo nível"
                  items={levels.map((name, i) => [i, i + ' · ' + name])}
                  value={level}
                  onChange={(v) => {
                    setLevel(v)
                    if (v !== String(grade?.level)) setStatus('pending')
                  }}
                />
              </label>
              <label>
                Validação
                <Select
                  label="Nova validação"
                  items={Object.entries(statuses)}
                  all={false}
                  value={status}
                  onChange={setStatus}
                />
              </label>
            </div>
            <small>
              Ao mudar o nível, revise a validação. As evidências e observações serão mantidas.
            </small>
            {error && <p role="alert">{error}</p>}
            <div className="flex between">
              <button
                type="button"
                className="btn"
                title="Cancelar edição"
                disabled={busy}
                onClick={close}
              >
                <X /> Cancelar
              </button>
              <button
                className="btn primary"
                disabled={busy || !level || (level === String(grade?.level) && status === grade?.status)}
              >
                <Check />
                Salvar
              </button>
            </div>
          </form>
          <Popover.Arrow width={16} height={8} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
