import { peopleFor } from '@/domain/roster'
import { VendorMark } from '@/components/vendor-mark'
import { useState } from 'react'
import { ReactFlow, Background, Controls, MiniMap, type Node, type Edge } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useApp, Select, Empty, PersonLink, Contact, Avatar } from '@/components/shared'
import { eligible, levels } from '@/domain/metrics'
export default function Graph() {
  const { m, go, open } = useApp()
  const [node, set] = useState(''),
    [skill, choose] = useState(''),
    [selected, select] = useState('')
  const directory = m.directory
  const scope = directory
    ? m.vendors.filter((v) => v.inScope).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    : m.catalog.filter((n) => m.rows.some((r) => r.catalogId === n.id))
  const n = scope.find((c) => c.id === +node) || scope[0]
  const rows = m.rows.filter((r) => r.catalogId === n?.id)
  const r = rows.find((s) => s.id === +skill) || rows[0]
  const grades = r?.grades.filter((a) => eligible(a)) || []
  const p = m.people.find((p) => 'p' + p.id === selected)
  const nodes: Node[] = [],
    edges: Edge[] = []
  const add = (id: string, label: React.ReactNode, x: number, y: number, parent?: string) => {
    nodes.push({
      id,
      data: { label },
      position: { x, y },
      style: {
        width: 185,
        padding: 16,
        borderRadius: 12,
        color: 'var(--ink)',
        background: selected === id ? 'var(--wash)' : 'var(--surface)',
        border: '1px solid var(--accent)',
      },
    })
    if (parent)
      edges.push({
        id: parent + '-' + id,
        source: parent,
        target: id,
        animated: selected === id,
        style: { stroke: 'var(--accent)' },
      })
  }
  if (directory && n) {
    const persons = peopleFor(m, n.id)
    add(
      'n' + n.id,
      <span className="flex">
        <VendorMark node={n} />
        {n.name}
      </span>,
      0,
      0,
    )
    persons.forEach((person, i) =>
      add(
        'p' + person.id,
        <span className="flex graphPerson">
          <Avatar p={person} />
          <span>{person.name}</span>
        </span>,
        (i - (persons.length - 1) / 2) * 210,
        160,
        'n' + n.id,
      ),
    )
  } else if (n && r) {
    let parent = ''
    m.path(n.id).forEach((c, i) => {
      add(
        'n' + c.id,
        c.kind === 'vendor' ? (
          <span className="flex">
            <VendorMark node={c} />
            {c.name}
          </span>
        ) : (
          c.name
        ),
        0,
        i * 100,
        parent,
      )
      parent = 'n' + c.id
    })
    const y = m.path(n.id).length * 100
    add('s', r.type.name, 0, y, parent)
    grades.forEach((g, i) =>
      add(
        'p' + g.employeeId,
        m.people.find((p) => p.id === g.employeeId)!.name + ' · ' + levels[g.level],
        (i - (grades.length - 1) / 2) * 206,
        y + 155,
        's',
      ),
    )
  }
  return (
    <div className="stack">
      <h1>Knowledge Graph</h1>
      <p>
        {directory
          ? 'Vínculos de atendimento por fabricante. Selecione um técnico para consultar o perfil.'
          : 'Selecione uma conexão para explorar o catálogo, a avaliação ou a pessoa.'}
      </p>
      <div className="toolbar">
        <Select
          label={directory ? 'Fabricante' : 'Produto'}
          value={String(n?.id)}
          all={false}
          onChange={(v) => {
            set(v)
            choose('')
            select('')
          }}
          items={scope.map((n) => [
            n.id,
            m
              .path(n.id)
              .map((v) => v.name)
              .join(' › '),
          ])}
        />
        {!directory && (
          <Select
            label="Competência"
            value={String(r?.id)}
            all={false}
            items={rows.map((r) => [r.id, r.type.name])}
            onChange={(v) => {
              choose(v)
              select('')
            }}
          />
        )}
      </div>
      {p && (
        <div className="panel flex between">
          <PersonLink p={p} row={r} />
          <Contact p={p} row={r} />
        </div>
      )}
      {n && (r || directory) ? (
        <div className="graph panel">
          <ReactFlow
            key={directory ? n.id : r?.id}
            nodes={nodes}
            edges={edges}
            fitView
            fitViewOptions={{ maxZoom: 1.25 }}
            nodesDraggable={false}
            nodesConnectable={false}
            onNodeClick={(_, node) =>
              node.id === 's'
                ? open({ kind: 'details', row: r })
                : node.id.startsWith('n')
                  ? go('products', { id: node.id.slice(1) })
                  : select(node.id)
            }
          >
            <MiniMap />
            <Controls showInteractive={false} />
            <Background />
          </ReactFlow>
        </div>
      ) : (
        <Empty />
      )}
    </div>
  )
}
