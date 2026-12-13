import { VendorMark } from '@/components/vendor-mark'
import { brands } from '@/domain/vendors'
import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { useApp, Select, Modal, SearchBox, Empty } from '@/components/shared'
import { contains } from '@/domain/search'
const labels: Record<string, string> = {
  employee: 'Colaborador',
  team: 'Equipe',
  department: 'Departamento',
  catalog: 'Item de catálogo',
  type: 'Tipo de competência',
  skill: 'Competência',
  credential: 'Certificação',
}
const kinds: Record<string, string> = {
  vendor: 'Fabricante',
  product: 'Produto',
  module: 'Módulo',
  area: 'Área geral',
}
function useRecords() {
  const { data, m } = useApp()
  const path = (id: number) =>
    m
      .path(id)
      .map((n) => n.name)
      .join(' › ')
  const records: Record<string, { id: number; name: string; active: boolean }[]> = {
    employee: data.people,
    team: data.teams,
    department: data.departments,
    catalog: data.catalog.map((n) => ({ ...n, name: path(n.id) })),
    type: data.types,
    skill: data.skills.map((s) => ({
      ...s,
      name: path(s.catalogId) + ' · ' + data.types.find((t) => t.id === s.typeId)?.name,
    })),
    credential: data.credentials,
  }
  return records
}
export function Admin() {
  const { open, params, go } = useApp()
  const records = useRecords()
  const [q, set] = useState('')
  const entity = Object.hasOwn(labels, params.entity) ? params.entity : 'employee'
  const list = records[entity].filter((v) => contains(v.name, q))
  return (
    <div className="stack">
      <div className="heading">
        <div>
          <h1>Cadastros</h1>
          <p>Administração local de dados demonstrativos.</p>
        </div>
        <button className="btn primary" onClick={() => open({ kind: 'edit', entity })}>
          <Plus />
          Cadastrar
        </button>
      </div>
      <div className="panel stack">
        <div className="toolbar">
          <Select
            label="Cadastro"
            all={false}
            value={entity}
            onChange={(entity) => {
              go('admin', { entity })
              set('')
            }}
            items={Object.entries(labels)}
          />
          <SearchBox value={q} change={set} />
        </div>
        {list.map((v) => (
          <button
            key={v.id}
            className="result line"
            onClick={() => open({ kind: 'edit', entity, id: v.id })}
          >
            {v.name}
            <span className="flex">
              {v.active ? 'Ativo' : 'Inativo'}
              <Pencil />
            </span>
          </button>
        ))}
        {!list.length && <Empty />}
      </div>
    </div>
  )
}
export function EditModal({ entity, id, parentId }: { entity: string; id?: number; parentId?: number }) {
  const { data, m, save } = useApp()
  const records = useRecords()
  const item =
    entity === 'catalog'
      ? data.catalog.find((n) => n.id === id)
      : records[entity].find((n) => n.id === id)
  const values: Record<string, string> = Object.fromEntries(
    Object.entries(item ?? {}).map(([k, v]) => [
      k,
      Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v),
    ]),
  )
  if (parentId) values.parentId = String(parentId)
  const [logo, choose] = useState(values.logoKey || '')
  const [name, rename] = useState(values.name || '')
  const [kind, set] = useState(values.kind || (parentId ? 'product' : 'vendor')),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const input = (k: string, label: string, type = 'text', optional = false, fallback = '') => (
    <label>
      {label}
      <input
        name={k}
        type={type}
        onChange={k === 'name' ? (e) => rename(e.target.value) : undefined}
        required={!optional}
        min={type === 'number' ? 1 : undefined}
        defaultValue={type === 'date' ? values[k]?.slice(0, 10) : (values[k] ?? fallback)}
      />
    </label>
  )
  const relation = (k: string, label: string, list: { id: number; name: string }[], fixed = false) => (
    <label>
      {label}
      <select name={k} defaultValue={values[k] || ''} required disabled={fixed}>
        <option value="" disabled>
          Selecione
        </option>
        {list.map((n) => (
          <option value={n.id} key={n.id}>
            {n.name}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <Modal title={(id ? 'Editar' : 'Cadastrar') + ' · ' + labels[entity]}>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          const body: Record<string, unknown> = {
            ...Object.fromEntries(fd),
            id,
            entity,
            active: fd.has('active'),
          }
          if (entity === 'employee') {
            body.email = body.email || null
            body.upn = body.upn || null
          }
          if (entity === 'catalog') {
            body.kind = kind
            body.logoKey = kind === 'vendor' ? logo || null : null
            body.aliases = String(body.aliases)
              .split(',')
              .map((a) => a.trim())
              .filter(Boolean)
            body.parentId = Number(fd.get('parentId') || values.parentId) || null
          }
          if (entity === 'skill') body.required = fd.has('required')
          if (entity === 'credential') {
            for (const field of ['expiresAt', 'identifier', 'verificationUrl', 'evidence'])
              body[field] = body[field] || null
            body.validated = fd.has('validated')
            body.previous = values.updatedAt || null
          }
          for (const k of [
            'teamId',
            'typeId',
            'departmentId',
            'employeeId',
            'catalogId',
            'target',
            'reviewDays',
          ])
            if (body[k] || values[k]) body[k] = Number(body[k] || values[k])
          wait(true)
          try {
            await save(body)
          } catch (err) {
            fail((err as Error).message)
            wait(false)
          }
        }}
      >
        {entity !== 'skill' && input('name', 'Nome')}
        {entity === 'team' && relation('departmentId', 'Departamento', data.departments)}
        {entity === 'employee' && (
          <>
            {input('role', 'Cargo')}
            {relation('teamId', 'Equipe', data.teams)}
            {input('email', 'E-mail', 'email', true)}
            {input('upn', 'UPN do Teams', 'email', true)}
          </>
        )}
        {entity === 'catalog' && (
          <>
            <label>
              Categoria
              <Select
                label="Categoria"
                disabled={!!id}
                all={false}
                items={Object.entries(kinds)}
                value={kind}
                onChange={set}
              />
            </label>
            {kind === 'vendor' && (
              <div className="flex vendorTitle">
                <VendorMark node={{ name, logoKey: logo }} />
                <label>
                  Logo do fabricante
                  <Select
                    label="Logo do fabricante"
                    all={false}
                    items={[
                      ['', 'Automático pelo nome'],
                      ['none', 'Ícone neutro'],
                      ...brands.map((b) => [b.file, b.name] as [string, string]),
                    ]}
                    value={logo}
                    onChange={choose}
                  />
                </label>
              </div>
            )}
            {['product', 'module'].includes(kind) &&
              relation(
                'parentId',
                'Item superior',
                records.catalog.filter((_, i) =>
                  kind === 'product'
                    ? data.catalog[i].kind === 'vendor'
                    : ['product', 'module'].includes(data.catalog[i].kind),
                ),
                !!id,
              )}
            {input('description', 'Descrição', 'text', true)}
            {input('aliases', 'Aliases separados por vírgula', 'text', true)}
          </>
        )}
        {entity === 'skill' && (
          <>
            {relation('catalogId', 'Item do catálogo', records.catalog, !!id)}
            {relation('typeId', 'Tipo de competência', data.types, !!id)}
            {input('target', 'Meta de profissionais', 'number', false, '3')}
            {input('reviewDays', 'Dias até revisão', 'number', false, '365')}
            <label className="flex">
              <input name="required" type="checkbox" defaultChecked={values.required !== 'false'} />
              Obrigatória para cobertura
            </label>
          </>
        )}
        {entity === 'credential' && (
          <>
            {relation('employeeId', 'Colaborador', id ? data.people : m.people, !!id)}
            {relation(
              'catalogId',
              'Fabricante, produto ou módulo',
              records.catalog.filter(
                (v) =>
                  id ||
                  m.catalog.some(
                    (n) => n.id === v.id && m.path(n.id)[0].kind === 'vendor' && m.path(n.id)[0].inScope,
                  ),
              ),
              !!id,
            )}
            <div className="certDates">
              {input('issuedAt', 'Emissão', 'date')}
              {input('expiresAt', 'Validade', 'date', true)}
            </div>
            {input('identifier', 'Identificador da credencial (opcional)', 'text', true)}
            {input('verificationUrl', 'URL de validação HTTPS (opcional)', 'url', true)}
            <label>
              Evidência (opcional)
              <textarea name="evidence" maxLength={600} rows={2} defaultValue={values.evidence || ''} />
            </label>
            <label className="flex">
              <input name="validated" type="checkbox" defaultChecked={values.validated === 'true'} />
              Credencial validada
            </label>
          </>
        )}
        <label className="flex">
          <input name="active" type="checkbox" defaultChecked={item?.active ?? true} />
          {entity === 'credential' ? 'Ativa no cadastro · Desmarque para arquivar' : 'Ativo'}
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>
          Salvar
        </button>
      </form>
    </Modal>
  )
}
