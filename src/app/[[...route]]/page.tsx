'use client'
import { vendorsFor } from '@/domain/roster'
import manifest from '../../../package.json'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { preference, persist } from '@/domain/preferences'
import { VendorMark } from '@/components/vendor-mark'
import type { Item } from '@/domain/project'
import dynamic from 'next/dynamic'
import * as Menu from '@radix-ui/react-dropdown-menu'
import {
  LayoutDashboard,
  Sparkles,
  Grid2x2,
  Package,
  Users,
  Network,
  ChartPie,
  ChartNoAxesCombined,
  Award,
  PanelLeft,
  Sun,
  Moon,
  Monitor,
  Check,
  ChevronRight,
  Search,
  Settings,
  History,
  Command,
  Menu as Bars,
  ArrowUpRight,
  Link2,
  SlidersHorizontal,
} from 'lucide-react'
import {
  Store,
  Modal,
  ContactModal,
  RowModal,
  Empty,
  useApp,
  Contact,
  type Params,
  type Popup,
} from '@/components/shared'
import { project } from '@/domain/project'
import type { Data } from '@/server/repository'
import { contains } from '@/domain/search'
import { Dashboard } from '@/features/dashboard'
import { Matrix, GradeModal } from '@/features/matrix'
import { People, Products, Credentials } from '@/features/directory'
import { Log } from '@/features/activity'
import { Admin, EditModal } from '@/features/admin'
import { Assistant } from '@/features/assistant'
const Assignments = dynamic(() => import('@/features/assignments'))
const Graph = dynamic(() => import('@/features/graph'), {
  ssr: false,
  loading: () => <div className="skeleton" />,
})
const navigation = [
  [
    'Workspace',
    [
      ['dashboard', 'Visão geral', LayoutDashboard],
      ['assistant', 'AI Assistant', Sparkles],
    ],
  ],
  [
    'Explorar',
    [
      ['skills', 'Skills Matrix', Grid2x2],
      ['products', 'Produtos', Package],
      ['people', 'Pessoas', Users],
      ['graph', 'Knowledge Graph', Network],
    ],
  ],
  [
    'Insights',
    [
      ['coverage', 'Cobertura técnica', ChartPie],
      ['gaps', 'Lacunas', ChartNoAxesCombined],
      ['credentials', 'Certificações', Award],
    ],
  ],
  [
    'Gestão',
    [
      ['admin', 'Cadastros', SlidersHorizontal],
      ['assignments', 'Vínculos', Link2],
      ['activity', 'Atividades', History],
    ],
  ],
] as const
const pages = navigation.flatMap(([, items]) => [...items])
const themes = [
  ['light', 'Claro', Sun],
  ['dark', 'Escuro', Moon],
  ['system', 'Sistema', Monitor],
] as const
function Theme({ compact = false }: { compact?: boolean }) {
  const [theme, set] = useState('system')
  useEffect(() => {
    const sync = () => set(document.documentElement.dataset.preference || 'system')
    sync()
    window.addEventListener('theme', sync)
    return () => window.removeEventListener('theme', sync)
  }, [])
  const Icon = themes.find((t) => t[0] === theme)?.[2] ?? Monitor
  function choose(v: string) {
    window.dispatchEvent(new CustomEvent('choose-theme', { detail: v }))
  }
  const choices = themes.map(([v, n, I]) => (
    <button
      key={v}
      aria-pressed={theme === v}
      className={'themeChoice ' + (theme === v ? 'chosen' : '')}
      onClick={() => choose(v)}
    >
      <I />
      {n}
      {theme === v && <Check />}
    </button>
  ))
  return compact ? (
    <Menu.Root>
      <Menu.Trigger className="icon" title="Alterar tema" aria-label="Alterar tema">
        <Icon />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="menu" align="end" sideOffset={8}>
          {choices.map((el, i) => (
            <Menu.Item asChild key={i}>
              {el}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  ) : (
    <div className="stack">{choices}</div>
  )
}
function Palette() {
  const { m, go, open, data } = useApp()
  const [q, set] = useState('')
  const options: {
    group: string
    text: string
    run: () => void
    p?: (typeof m.people)[number]
    vendor?: Item
  }[] = []
  function add(
    group: string,
    text: string,
    run: () => void,
    extra = '',
    p?: (typeof m.people)[number],
    vendor?: Item,
  ) {
    if (contains(text + ' ' + extra, q)) options.push({ group, text, run, p, vendor })
  }
  add('Ações', 'Encontrar especialista', () => go('assistant'))
  add('Ações', 'Alterar tema', () => open({ kind: 'settings' }))
  pages
    .filter(([k]) => data.write || (k !== 'admin' && k !== 'assignments'))
    .forEach(([k, n]) => add('Páginas', n, () => go(k)))
  m.people.forEach((p) =>
    add(
      'Pessoas',
      p.name,
      () => go('people', { id: String(p.id) }),
      [p.role, ...vendorsFor(m, p.id).flatMap((v) => [v.name, ...v.aliases])].join(' '),
      p,
    ),
  )
  m.catalog.forEach((n) =>
    add(
      'Catálogo',
      m
        .path(n.id)
        .map((x) => x.name)
        .join(' › '),
      () => go('products', { id: String(n.id) }),
      n.aliases.join(' '),
      undefined,
      n.kind === 'area' ? undefined : m.path(n.id)[0],
    ),
  )
  m.types.forEach((t) => add('Competências', t.name, () => go('skills', { type: String(t.id) })))
  m.credentials.forEach((c) => add('Certificações', c.name, () => go('credentials', { q: c.name })))
  return (
    <Modal title="Busca global">
      <label className="searchBox">
        <Search />
        <input
          autoFocus
          placeholder="Buscar pessoas, produtos, competências…"
          value={q}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') options[0]?.run()
          }}
        />
      </label>
      <div className="results">
        {options.map((o, i) => (
          <div key={i}>
            {options[i - 1]?.group !== o.group && <small>{o.group}</small>}
            <div className="flex">
              <button className="result" onClick={o.run}>
                {o.vendor ? (
                  <span className="flex">
                    <VendorMark node={o.vendor} />
                    {o.text}
                  </span>
                ) : (
                  o.text
                )}
                <ArrowUpRight />
              </button>
              {o.p && <Contact p={o.p} compact />}
            </div>
          </div>
        ))}
        {!options.length && <Empty />}
      </div>
    </Modal>
  )
}
function Loader({ error, retry }: { error: string; retry: () => void }) {
  return (
    <div className="loading">
      {error ? (
        <>
          <p>{error}</p>
          <button className="btn" onClick={retry}>
            Tentar novamente
          </button>
        </>
      ) : (
        <>
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </>
      )}
    </div>
  )
}
export default function App() {
  const [data, set] = useState<Data>(),
    [error, fail] = useState(''),
    [toast, notify] = useState(''),
    [popup, open] = useState<Popup | null>(null)
  const [slim, collapse] = useState(false),
    [mobile, menu] = useState(false)
  const [route, routeTo] = useState({ page: 'dashboard', params: {} as Params })
  const { page, params } = route
  const [question, send] = useState('')
  const m = useMemo(() => (data ? project(data) : null), [data])
  const refresh = useCallback(async () => {
    try {
      const r = await fetch('/api/data', { cache: 'no-store' })
      if (!r.ok) throw Error()
      set(await r.json())
      fail('')
    } catch {
      fail('Não foi possível carregar os dados. Verifique o PostgreSQL.')
    }
  }, [])
  useEffect(() => {
    function sync() {
      routeTo({
        page: location.pathname.slice(1) || 'dashboard',
        params: Object.fromEntries(new URLSearchParams(location.search)),
      })
      open(null)
      menu(false)
    }
    sync()
    collapse(preference('slim') === 'true')
    refresh()
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open({ kind: 'palette' })
      }
      if (e.key === 'Escape') menu(false)
    }
    window.addEventListener('keydown', key)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('popstate', sync)
    }
  }, [refresh])
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => notify(''), 3200)
      return () => clearTimeout(t)
    }
  }, [toast])
  function go(p: string, values: Params = {}, replace = false) {
    const params = Object.fromEntries(Object.entries(values).filter(([, v]) => !!v))
    const qs = new URLSearchParams(params).toString()
    window.history[replace ? 'replaceState' : 'pushState'](
      {},
      '',
      (p === 'dashboard' ? '/' : '/' + p) + (qs ? '?' + qs : ''),
    )
    routeTo({ page: p, params })
    open(null)
    menu(false)
    if (!replace) window.scrollTo(0, 0)
  }
  async function save(values: unknown) {
    const r = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    })
    if (!r.ok) throw Error((await r.json()).error)
    await refresh()
    open(null)
    notify('Alterações salvas.')
  }
  if (!data || !m || error) return <Loader error={error} retry={refresh} />
  const usesCommand = /^(Mac|iPhone|iPad|iPod)/i.test(navigator.platform)
  const group = navigation.find(([, items]) => items.some(([k]) => k === page))?.[0]
  return (
    <Store.Provider
      value={{
        data,
        m,
        page,
        params,
        go,
        open,
        notify,
        save,
        refresh,
        ask: (q) => {
          send(q)
          go('assistant')
        },
      }}
    >
      <div className={'app ' + (slim ? 'slim ' : '') + (mobile ? 'mobile' : '')}>
        {mobile && (
          <button className="backdrop" aria-label="Fechar navegação" onClick={() => menu(false)} />
        )}
        <aside>
          <button className="brand" onClick={() => go('dashboard')}>
            <img src="/brand.svg" width="34" height="34" alt="" />
            <span>SkillRoute</span>
          </button>
          <nav>
            {navigation.map(([group, items]) => (
              <section key={group}>
                <div className="category">{group}</div>
                {items.map(([k, n, Icon]) =>
                  (k === 'admin' || k === 'assignments') && !data.write ? null : (
                    <button
                      key={k}
                      title={n}
                      aria-label={n}
                      aria-current={page === k ? 'page' : undefined}
                      onClick={() => go(k)}
                    >
                      <Icon />
                      <span>{n}</span>
                    </button>
                  ),
                )}
              </section>
            ))}
          </nav>
          <footer>
            <button title="Configurações" onClick={() => open({ kind: 'settings' })}>
              <Settings />
              <span>Configurações</span>
            </button>
            <small>
              SkillRoute <span>v{manifest.version}</span>
            </small>
          </footer>
        </aside>
        <div className="workspace">
          <header>
            <button
              className="icon desktop"
              title="Recolher ou expandir menu"
              onClick={() => {
                persist('slim', String(!slim))
                collapse(!slim)
              }}
            >
              <PanelLeft />
            </button>
            <button className="icon phone" aria-label="Abrir menu" onClick={() => menu(true)}>
              <Bars />
            </button>
            <div className="crumb">
              <span>{group}</span>
              <ChevronRight />
              {pages.find(([k]) => k === page)?.[1]}
            </div>
            <button
              className="global"
              aria-keyshortcuts={usesCommand ? 'Meta+K' : 'Control+K'}
              onClick={() => open({ kind: 'palette' })}
              title="Busca global"
            >
              <Search />
              <span>Buscar no SkillRoute</span>
              <kbd aria-hidden="true">{usesCommand ? <Command /> : 'Ctrl'} K</kbd>
            </button>
            <Theme compact />
            <div className="env">
              <i />
              {data.demo ? 'Demonstração' : 'Somente leitura'}
            </div>
          </header>
          <main>
            {page === 'dashboard' ? (
              <Dashboard />
            ) : page === 'skills' || page === 'coverage' || page === 'gaps' ? (
              <Matrix key={page} />
            ) : page === 'people' ? (
              <People />
            ) : page === 'products' ? (
              <Products />
            ) : page === 'credentials' ? (
              <Credentials />
            ) : page === 'admin' && data.write ? (
              <Admin />
            ) : page === 'assignments' && data.write ? (
              <Assignments key={params.id} />
            ) : page === 'activity' ? (
              <Log />
            ) : page === 'assistant' ? (
              <Assistant initial={question} clear={() => send('')} />
            ) : page === 'graph' ? (
              <Graph />
            ) : (
              <Empty>
                <button className="link" onClick={() => go('dashboard')}>
                  Voltar ao início
                </button>
              </Empty>
            )}
          </main>
        </div>
      </div>
      {popup?.kind === 'palette' && <Palette />}
      {popup?.kind === 'settings' && (
        <Modal title="Configurações">
          <h3>Aparência</h3>
          <Theme />
          <small>
            A escolha fica neste perfil do navegador. “Sistema” acompanha as mudanças de aparência do
            dispositivo.
          </small>
          <h3>Ambiente</h3>
          <p>
            {data.write ? 'Desenvolvimento local' : 'Somente leitura'} ·{' '}
            {data.demo ? 'Dados fictícios' : 'Dados internos'}
          </p>
          <small>
            {data.provider
              ? 'Interpretador externo configurado.'
              : 'Assistente local sem provedor externo.'}{' '}
            Nenhuma identidade autenticada.
          </small>
        </Modal>
      )}
      {popup?.kind === 'contact' && <ContactModal p={popup.person} row={popup.row} />}
      {popup?.kind === 'details' && <RowModal row={popup.row} />}
      {popup?.kind === 'grade' && <GradeModal p={popup.person} row={popup.row} />}
      {popup?.kind === 'edit' && data.write && (
        <EditModal entity={popup.entity} id={popup.id} parentId={popup.parentId} />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </Store.Provider>
  )
}
