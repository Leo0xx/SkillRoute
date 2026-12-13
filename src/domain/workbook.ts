import { maxBytes, maxEntries, SheetError, type Sheet } from './assessment-import'
import { unzipSync } from 'fflate'

const maxColumns = 200
const decoder = new TextDecoder('utf-8', { fatal: true })
const fail = (message: string): never => {
  throw new SheetError(message)
}

function sheet(name: string, rows: Sheet['lines']): Sheet {
  const useful = rows.filter((r) => r.cells.some(Boolean))
  const header = useful.shift()?.cells ?? []
  if (!useful.length || header.length < 2)
    return fail('A planilha precisa de cabeçalho e pelo menos uma linha de dados.')
  if (useful.length > maxEntries || header.length > maxColumns)
    return fail('Limite de 5.000 linhas e 200 colunas por planilha.')
  if (header.some((v) => !v)) return fail('Preencha todos os cabeçalhos da tabela.')
  let cellCount = 0
  for (const { cells, line } of rows) {
    if (cells.slice(header.length).some(Boolean))
      return fail('Linha ' + line + ' · Coluna sem cabeçalho.')
    for (const v of cells) {
      if (!v) continue
      if (++cellCount > 40000 || v.length > 500)
        return fail('Excesso de células ou conteúdo acima de 500 caracteres.')
      if (/^[=+@-]|[\x00-\x1f]/.test(v))
        return fail('Linha ' + line + ' · Fórmulas ou caracteres de controle não são aceitos.')
    }
  }
  return {
    name,
    header,
    lines: useful.map(({ line, cells }) => ({ line, cells: header.map((_, i) => cells[i] ?? '') })),
  }
}

export function readCSV(content: string) {
  const lines = content.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)
  if (lines.length > maxEntries + 2) return fail('Limite de 5.000 linhas por arquivo CSV.')
  const first = lines.find((l) => l.trim()) ?? ''
  const separator = first.replace(/"[^"]*"/g, '').includes(';') ? ';' : ','
  const rows = lines.map((text, i) => {
    const line = i + 1
    const cells: string[] = []
    let field = '',
      quoted = false,
      closed = false
    for (const char of text + separator) {
      if (quoted) {
        if (char === '"') {
          quoted = false
          closed = true
        } else field += char
      } else if (char === separator) {
        cells.push(field.trim())
        if (cells.length > maxColumns) return fail('Limite de 200 colunas.')
        field = ''
        closed = false
      } else if (char === '"' && (!field || closed)) {
        if (closed) field += '"'
        quoted = true
        closed = false
      } else if (char === '"' || closed) return fail('Linha ' + line + ' · Aspas inválidas.')
      else field += char
    }
    if (quoted) return fail('Linha ' + line + ' · Use uma linha por registro.')
    return { line, cells }
  })
  return sheet('CSV', rows)
}

const children = (el: Document | Element, tag: string) => Array.from(el.getElementsByTagNameNS('*', tag))
function xml(bytes: Uint8Array) {
  if (!bytes) return fail('A estrutura do XLSX está incompleta.')
  const text = decoder.decode(bytes)
  if (/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(text)) return fail('Declaração XML não permitida.')
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (children(doc, 'parsererror').length) return fail('XML inválido no arquivo.')
  return doc
}
function readSheet(name: string, bytes: Uint8Array, strings: string[]) {
  const doc = xml(bytes)
  if (children(doc, 'f').length)
    return fail('A aba contém fórmulas. Cole somente os valores e tente novamente.')
  const nodes = children(doc, 'row')
  if (nodes.length > maxEntries + 1 || children(doc, 'c').length > 40000)
    return fail('A aba excede o limite de linhas ou células.')
  let lastLine = 0
  const rows = nodes.map((row) => {
    const line = Number(row.getAttribute('r'))
    if (!Number.isSafeInteger(line) || line <= lastLine || line > 1048576)
      return fail('Ordem de linhas inválida.')
    lastLine = line
    const cells: string[] = []
    for (const cell of children(row, 'c')) {
      const ref = cell.getAttribute('r')?.match(/^([A-Z]{1,3})(\d+)$/)
      if (!ref || Number(ref[2]) !== line) return fail('Endereço de célula inválido.')
      const col = Array.from(ref[1]).reduce((s, c) => s * 26 + c.charCodeAt(0) - 64, 0) - 1
      if (col >= maxColumns || col < cells.length)
        return fail('Limite de 200 colunas em ordem crescente.')
      while (cells.length < col) cells.push('')
      const kind = cell.getAttribute('t') || 'n'
      const value = children(cell, 'v')[0]?.textContent ?? ''
      if (!['n', 's', 'inlineStr', 'str'].includes(kind))
        return fail('Linha ' + line + ' · Use apenas texto e números.')
      const text =
        kind === 's'
          ? /^\d+$/.test(value)
            ? strings[Number(value)]
            : undefined
          : kind === 'inlineStr'
            ? children(cell, 't')
                .map((n) => n.textContent)
                .join('')
            : value
      if (text === undefined) return fail('Texto de célula ausente.')
      cells.push(text.trim())
    }
    return { line, cells }
  })
  return sheet(name, rows)
}

export type Tab = { name: string; read: () => Sheet }
export async function openWorkbook(file: File): Promise<Tab[]> {
  if (!file.size || file.size > maxBytes) return fail('Selecione um arquivo de até 2 MB.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (/\.csv$/i.test(file.name)) return [{ name: 'CSV', read: () => readCSV(decoder.decode(bytes)) }]
  if (!/\.xlsx$/i.test(file.name)) return fail('Use CSV em UTF-8 ou XLSX sem macros.')
  const paths = new Set<string>()
  let size = 0
  const parts = unzipSync(bytes, {
    filter(entry) {
      const { name, originalSize } = entry
      size += Math.max(originalSize, entry.size)
      if (
        !Number.isSafeInteger(size) ||
        size > 12000000 ||
        paths.size >= 150 ||
        paths.has(name) ||
        /\\|(^|\/)\.\.\/|^\/|\.bin$|externalLinks|embeddings|macrosheets/i.test(name)
      )
        return fail('Pasta de trabalho incompatível, com conteúdo ativo ou acima dos limites.')
      paths.add(name)
      return /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/.test(
        name,
      )
    },
  })
  const references = children(xml(parts['xl/_rels/workbook.xml.rels']), 'Relationship')
  if (references.some((r) => r.getAttribute('TargetMode') === 'External'))
    return fail('Referência externa na pasta de trabalho.')
  const strings = parts['xl/sharedStrings.xml']
    ? children(xml(parts['xl/sharedStrings.xml']), 'si').map((s) =>
        children(s, 't')
          .map((t) => t.textContent)
          .join(''),
      )
    : []
  if (strings.some((s) => s.length > 500))
    return fail('O arquivo contém textos acima de 500 caracteres.')
  const tabs = children(xml(parts['xl/workbook.xml']), 'sheet')
    .filter((s) => (s.getAttribute('state') ?? 'visible') === 'visible')
    .map((s) => {
      const name = s.getAttribute('name') ?? ''
      const id = s.getAttributeNS(
        'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
        'id',
      )
      const target = references.find((r) => r.getAttribute('Id') === id)?.getAttribute('Target') ?? ''
      const path = target.startsWith('/') ? target.slice(1) : 'xl/' + target
      if (!name || !id || !/^xl\/worksheets\/sheet\d+\.xml$/.test(path) || !parts[path])
        return fail('Referência de aba inválida.')
      return { name, read: () => readSheet(name, parts[path], strings) }
    })
  if (!tabs.length) return fail('Nenhuma aba visível.')
  return tabs
}
