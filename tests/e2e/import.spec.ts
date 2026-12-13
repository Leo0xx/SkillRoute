import writeExcelFile from 'write-excel-file/node'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { strToU8, unzipSync, zipSync } from 'fflate'
import type { Data } from '../../src/server/repository'
import { project } from '../../src/domain/project'
import { AxeBuilder } from '@axe-core/playwright'

const capture = async (page: Page, name: string) => {
  if (process.env.CAPTURE !== 'true') return
  const d: Data = await (await page.request.get('/api/data')).json()
  expect(d.demo && d.write && !d.directory && !d.assignments.length).toBe(true)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(350)
  await page.screenshot({ path: 'docs/screenshots/import-' + name + '.png' })
}
const upload = (page: Page, text: string) =>
  page
    .getByLabel('Arquivo de avaliações')
    .setInputFiles({ name: 'notas.csv', mimeType: 'text/csv', buffer: Buffer.from(text) })
const review = (page: Page) => page.getByRole('button', { name: 'Revisar avaliações' }).click()

test('importação lê a exportação XLSX sem mudanças e rejeita fórmulas', async ({ page, request }) => {
  test.setTimeout(65000)
  const d: Data = await (await request.get('/api/data')).json()
  test.skip(!d.write || !d.demo || d.directory)
  await page.goto('/skills')
  await page.getByRole('button', { name: 'Outros formatos de exportação' }).click()
  const file = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: /Excel/ }).click()
  const buffer = await readFile(await (await file).path())
  await page.getByRole('button', { name: 'Importar', exact: true }).click()
  await expect(page.getByText('Selecione sua planilha')).toBeVisible()
  await capture(page, 'start')
  const send = (buffer: Buffer) =>
    page.getByLabel('Arquivo de avaliações').setInputFiles({
      name: 'matriz.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer,
    })
  await send(buffer)
  await expect(page.getByLabel('Organização')).toHaveValue('matrix')
  await expect(page.getByLabel('Planilha', { exact: true })).toContainText('SkillRoute')
  await page.getByLabel('Tratamento das notas').selectOption('both')
  await review(page)
  await expect(page.getByText('Não há alterações', { exact: false })).toBeVisible()
  await expect(page.getByText('Sem alteração', { exact: false }).first()).toContainText(
    String(project(d).assessments.length),
  )
  await expect(page.getByText('Confirmar importação')).toBeDisabled()
  await page.getByText('Voltar às colunas').click()
  await page.getByText('Trocar arquivo').click()
  const zip = unzipSync(buffer)
  const path = 'xl/worksheets/sheet1.xml'
  zip[path] = strToU8(
    '<worksheet><sheetData><row r="1"><c r="A1"><f>1+1</f><v>2</v></c></row></sheetData></worksheet>',
  )
  await send(Buffer.from(zipSync(zip)))
  await expect(page.locator('main [role=alert]')).toContainText('fórmulas')
  await page.getByText('Trocar arquivo').click()
  zip['xl/vbaProject.bin'] = strToU8('test')
  await send(Buffer.from(zipSync(zip)))
  await expect(page.locator('main [role=alert]')).toContainText('conteúdo ativo')
})

test('importação mapeia dados, sinaliza conflitos e permite baixar o relatório', async ({
  page,
  request,
}) => {
  const d: Data = await (await request.get('/api/data')).json()
  test.skip(!d.write || !d.demo || d.directory)
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('/skills?view=import')
  const row = project(d).rows[0]
  const csv = [
    'Resultado;Recurso;Pessoa',
    ...project(d)
      .people.slice(0, 4)
      .map((p, i) => [i, row.label, p.name].join(';')),
    '4;' + row.label + ';Nome desconhecido',
  ].join('\n')
  await upload(page, csv)
  await page.getByLabel('Organização').selectOption('table')
  await page.getByLabel('Coluna de competência').selectOption('1')
  await page.getByLabel('Coluna de nível').selectOption('0')
  await page.getByLabel('Tratamento das notas').selectOption('both')
  await capture(page, 'columns')
  await review(page)
  await expect(page.locator('main [role=alert]')).toContainText('Nenhuma nota foi gravada')
  await expect(page.getByText('Pessoa ausente ou inativa.')).toBeVisible()
  await expect(page.getByText('Confirmar importação')).toHaveCount(0)
  await page.getByText('Mostrar todas').click()
  await capture(page, 'review')
  const file = page.waitForEvent('download')
  await page.getByText('Baixar relatório').click()
  expect(await readFile(await (await file).path(), 'utf8')).toContain('Pessoa ausente ou inativa.')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByText('Baixar relatório')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await capture(page, 'mobile')
  expect((await (await request.get('/api/data')).json()).assessments).toEqual(d.assessments)
})

test('somente leitura bloqueia prévia, confirmação e tela de importação', async ({
  request,
  baseURL,
  page,
}) => {
  test.skip(process.env.E2E_READONLY !== 'true')
  for (const data of [{}, { confirm: '0'.repeat(64) }]) {
    const r = await request.post('/api/import', { headers: { origin: baseURL! }, data })
    expect(r.status()).toBe(403)
  }
  await page.goto('/skills?view=import')
  await expect(page.getByRole('heading', { name: 'Skills Matrix' })).toBeVisible()
  await expect(page.getByText('Importar', { exact: true })).toHaveCount(0)
  await expect(page.getByLabel('Arquivo de avaliações')).toHaveCount(0)
})

test('lote descartável grava uma nota nova e uma existente só após aceite', async ({
  page,
  request,
  baseURL,
}) => {
  test.skip(process.env.E2E_WRITE !== 'true')
  const d: Data = await (await request.get('/api/data')).json()
  expect(d.demo && d.write && !d.directory).toBe(true)
  const m = project(d)
  const first = m.rows.find((r) => r.grades.length && r.grades.length < m.people.length)!
  const a = first.grades[0]
  const p = m.people.find((p) => p.id === a.employeeId)!
  const other = m.people.find((p) => !first.grades.some((a) => a.employeeId === p.id))!
  const next = (a.level + 1) % 5
  const csv = ['Competência;' + p.name + ';' + other.name, first.label + ';' + next + ';0'].join('\n')
  const prev = (await (await request.get('/api/history?id=' + a.id)).json())[0]
  const post = (data: unknown) => request.post('/api/import', { headers: { origin: baseURL! }, data })
  const batch = {
    entries: [{ person: p.name, skill: first.label, level: String(next), line: 2 }],
    format: 'csv',
    policy: 'both',
  }
  const oldPlan = await (await post({ batch })).json()
  expect(oldPlan.counts.update).toBe(1)
  expect((await post({ batch, confirm: oldPlan.token })).status()).toBe(400)
  const invalid = { ...batch, entries: [...batch.entries, { ...batch.entries[0], level: 'X' }] }
  const failed = await (await post({ batch: invalid })).json()
  expect(failed.counts.invalid).toBe(1)
  expect((await post({ batch: invalid, confirm: failed.token, replace: true })).status()).toBe(400)
  await page.goto('/skills?view=import')
  await upload(page, csv)
  await page.getByLabel('Tratamento das notas').selectOption('both')
  await review(page)
  const confirm = page.getByText('Confirmar importação')
  await expect(confirm).toBeDisabled()
  await page.getByLabel(/Confirmo a atualização/).check()
  await confirm.click()
  await expect(page.getByText('Importação concluída')).toBeVisible()
  expect((await post({ batch, confirm: oldPlan.token, replace: true })).status()).toBe(409)
  const after: Data = await (await request.get('/api/data')).json()
  expect(after.assessments.length).toBe(d.assessments.length + 1)
  expect(
    after.assessments.find((g) => g.competencyId === first.id && g.employeeId === other.id),
  ).toMatchObject({ level: 0, status: 'pending' })
  const versions = await (await request.get('/api/history?id=' + a.id)).json()
  expect(versions[0]).toMatchObject({
    source: 'Matriz CSV',
    notes: prev.notes,
    evidence: prev.evidence,
    level: next,
    status: 'pending',
  })
  expect(versions[1].id).toBe(prev.id)
  expect(
    (await (await request.get('/api/activity?source=Matriz%20CSV')).json()).items.length,
  ).toBeGreaterThanOrEqual(2)
})

test('WCAG automático · importação e prévia em tela estreita', async ({ page, request }) => {
  test.skip(process.env.E2E_A11Y !== 'true')
  const data: Data = await (await request.get('/api/data')).json()
  expect(data.write && data.demo && !data.directory).toBe(true)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/skills?view=import')
  const check = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    const scan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(scan.violations.map((v) => [v.id, v.nodes[0].target])).toEqual([])
  }
  await page.getByText('Selecione sua planilha').waitFor()
  await check()
  await upload(page, 'Competência;Amanda Cruz\n' + project(data).rows[0].label + ';0')
  await page.getByText('Revisar avaliações').waitFor()
  await check()
  await review(page)
  await page.getByText('Baixar relatório').waitFor()
  await check()
})

test('lote descartável importa somente a aba XLSX selecionada com uma nota por linha', async ({
  page,
  request,
}) => {
  test.skip(process.env.E2E_WRITE !== 'true')
  const d: Data = await (await request.get('/api/data')).json()
  expect(d.demo && d.write && !d.directory).toBe(true)
  const m = project(d)
  const row = m.rows.find((r) => r.grades.length < m.people.length)!
  const person = m.people.find((p) => !row.grades.some((a) => a.employeeId === p.id))!
  const book = await writeExcelFile([
    {
      sheet: 'Instruções',
      data: [
        ['Exemplo', 'Formato'],
        ['Nota', '0 a 4'],
      ],
    },
    {
      sheet: 'Avaliações',
      data: [
        ['Técnico', 'Nível', 'Competência'],
        [person.name, 'Assistido', row.label],
      ],
    },
  ]).toBuffer()
  await page.goto('/skills?view=import')
  await page.getByLabel('Arquivo de avaliações').setInputFiles({
    name: 'duas-abas.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: book,
  })
  await page.getByLabel('Planilha', { exact: true }).selectOption({ label: 'Avaliações' })
  await expect(page.getByLabel('Organização')).toHaveValue('table')
  await review(page)
  await expect(page.getByText('Revisão de 1 nota', { exact: true })).toBeVisible()
  await page.getByText('Confirmar importação').click()
  await expect(page.getByText('Importação concluída')).toBeVisible()
  const after: Data = await (await request.get('/api/data')).json()
  const a = after.assessments.find((x) => x.competencyId === row.id && x.employeeId === person.id)
  expect(a).toMatchObject({ level: 2, status: 'pending' })
  const history = await (await request.get('/api/history?id=' + a!.id)).json()
  expect(history[0]).toMatchObject({ source: 'Matriz XLSX', level: 2, status: 'pending' })
})
