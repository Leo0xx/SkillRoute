import { useState } from 'react'
import { ChevronDown, Download, FileSpreadsheet } from 'lucide-react'
import * as Menu from '@radix-ui/react-dropdown-menu'
import { download, useApp } from './shared'
import type { SheetData } from 'write-excel-file/browser'

type Rows = (string | number)[][]
export function Export({
  name,
  rows,
  disabled = false,
}: {
  name: string
  rows: () => Rows
  disabled?: boolean
}) {
  const { notify } = useApp()
  const [busy, wait] = useState(false)
  async function excel() {
    wait(true)
    try {
      const values = rows()
      const { default: write } = await import('write-excel-file/browser')
      const sheet: SheetData = values.map((row, i) =>
        row.map((value) => {
          if (!i)
            return {
              value: String(value),
              type: String,
              fontWeight: 'bold',
              textColor: '#FFFFFF',
              backgroundColor: '#5148DB',
            }
          // Explicit string cells keep the original text, including leading formula characters.
          const backgroundColor = i % 2 ? '#FFFFFF' : '#F1F2F9'
          return typeof value === 'number'
            ? { value, type: Number, backgroundColor }
            : { value, type: String, backgroundColor, wrap: true }
        }),
      )
      const columns = values[0].map((_, col) => ({
        width: values.reduce((max, row) => Math.max(max, Math.min(65, String(row[col]).length + 5)), 16),
      }))
      await write(sheet, {
        sheet: 'SkillRoute',
        columns,
        stickyRowsCount: 1,
        stickyColumnsCount: 1,
        orientation: 'landscape',
      }).toFile(name + '.xlsx')
    } catch {
      notify('Falha ao gerar a planilha. Tente novamente ou exporte o CSV.')
    } finally {
      wait(false)
    }
  }
  return (
    <div className="exportGroup">
      <button className="btn primary" disabled={disabled || busy} onClick={() => download(name, rows())}>
        <Download />
        Exportar CSV
      </button>
      <Menu.Root>
        <Menu.Trigger
          disabled={disabled || busy}
          className="btn primary"
          aria-label="Outros formatos de exportação"
        >
          <ChevronDown />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content className="menu" align="end" sideOffset={6}>
            <Menu.Item className="themeChoice flex" onSelect={excel}>
              <FileSpreadsheet />
              Exportar Excel (.xlsx)
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
    </div>
  )
}
