import { useState } from 'react'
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
  close,
}: {
  row: Row
  p: Person
  grade?: Grade
  close: () => void
}) {
  const { save } = useApp()
  const [level, setLevel] = useState(String(grade?.level ?? ''))
  const [status, setStatus] = useState<string>(grade?.status ?? 'pending')
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  return (
    <form
      className="gradeEditor"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !busy) close()
      }}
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
          <b>{p.name}</b>
          <small>{row.label}</small>
        </div>
        <Select
          label="Novo nível"
          items={levels.map((name, i) => [i, i + ' · ' + name])}
          value={level}
          onChange={(v) => {
            setLevel(v)
            if (v !== String(grade?.level)) setStatus('pending')
          }}
        />
        <Select
          label="Nova validação"
          items={Object.entries(statuses)}
          all={false}
          value={status}
          onChange={setStatus}
        />
        <button
          className="btn primary"
          disabled={busy || !level || (level === String(grade?.level) && status === grade?.status)}
        >
          <Check />
          Salvar
        </button>
        <button type="button" className="icon" title="Cancelar edição" disabled={busy} onClick={close}>
          <X />
        </button>
      </div>
      <small>Alterar o nível solicita nova validação. Observações e evidências são preservadas.</small>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
