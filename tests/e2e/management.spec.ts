import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import type { Data } from '../../src/server/repository'

async function capture(page: Page, name: string) {
  if (process.env.CAPTURE !== 'true') return
  const model: Data = await (await page.request.get('/api/data')).json()
  expect(model.demo && model.write && !model.directory && !model.assignments.length).toBe(true)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      Array.from(document.images)
        .filter((img) => img.offsetWidth && img.getBoundingClientRect().top < window.innerHeight)
        .map((img) => img.decode()),
    )
  })
  await page.waitForTimeout(400)
  await page.screenshot({ path: 'docs/screenshots/' + name + '.png' })
}
test('seleção individual, modelo CSV, prévia sem gravação e filtros de certificações', async ({
  page,
  request,
}) => {
  test.setTimeout(65000)
  const data: Data = await (await request.get('/api/data')).json()
  test.skip(!data.write || !data.demo || !!data.assignments.length, 'Amostra original de demonstração.')
  await page.setViewportSize({ width: 1440, height: 1050 })
  await page.goto('/assignments')
  await expect(page.locator('.pickVendors input')).toHaveCount(21)
  await page.getByLabel('Gigamon', { exact: true }).check()
  await page.getByLabel('Arista Networks', { exact: true }).check()
  await page.getByLabel('F5', { exact: true }).check()
  await capture(page, 'assignments')
  await page.getByRole('button', { name: 'Revisar vínculos' }).click()
  await expect(page.getByText('3 a adicionar')).toBeVisible()
  await page.getByText('Voltar', { exact: true }).click()
  await page.getByRole('button', { name: 'Desfazer alterações' }).click()
  await page.getByRole('button', { name: 'Importar CSV' }).click()
  const file = page.waitForEvent('download')
  await page.getByText('Baixar modelo').click()
  const model = await readFile(await (await file).path(), 'utf8')
  expect(model.split('\r\n')).toHaveLength(data.people.filter((p) => p.active).length + 1)
  const input = page.getByLabel('Arquivo CSV')
  await input.setInputFiles({
    name: 'modelo.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('nome;fabricantes\nPessoa Inexistente;Gigamon'),
  })
  await page.getByRole('button', { name: 'Revisar vínculos' }).click()
  await expect(page.locator('main').getByRole('alert')).toContainText('Linha 2')
  const valid = model
    .split('\r\n')
    .slice(0, 3)
    .map((line, i) => (i ? line.replace(/;""$/, ';"Arista,Gigamon"') : line))
    .join('\r\n')
  await input.setInputFiles({ name: 'amostra.csv', mimeType: 'text/csv', buffer: Buffer.from(valid) })
  await page.getByRole('button', { name: 'Revisar vínculos' }).click()
  await expect(page.getByText('4 a adicionar')).toBeVisible()
  await capture(page, 'assignments-review')
  expect((await (await request.get('/api/data')).json()).assignments).toEqual([])
  await page.goto('/credentials')
  await expect(page.locator('.certs tbody tr')).toHaveCount(data.credentials.length)
  await capture(page, 'credentials')
  await page.getByRole('button', { name: 'Alterar tema' }).click()
  await page.getByRole('menuitem', { name: 'Escuro' }).click()
  await capture(page, 'credentials-dark')
  await page.getByRole('button', { name: /Aguardando validação/ }).click()
  await expect(page.locator('.certs tbody tr').first()).toContainText('Aguardando validação')
  await page.getByText('Limpar filtros').click()
  await page.getByRole('combobox', { name: 'Fabricante' }).selectOption({ label: 'SentinelOne' })
  await expect(page.locator('.certs tbody tr')).toHaveCount(3)
  await page.setViewportSize({ width: 390, height: 850 })
  await capture(page, 'credentials-mobile')
  await expect(page.locator('.certs .scroll')).toBeVisible()
  expect(await page.locator('.certs .scroll').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(
    true,
  )
})
test('exportação Excel e CSV preservam o recorte', async ({ page, request }, info) => {
  const data: Data = await (await request.get('/api/data')).json()
  test.skip(!data.demo || data.directory)
  await page.goto('/credentials')
  await page.getByRole('combobox', { name: 'Fabricante' }).selectOption({ label: 'SentinelOne' })
  await page.getByRole('button', { name: 'Outros formatos de exportação' }).click()
  const dl = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: /Exportar Excel/ }).click()
  const xlsx = await dl
  expect(xlsx.suggestedFilename()).toBe('certificacoes.xlsx')
  await xlsx.saveAs(info.outputPath('certificacoes.xlsx'))
  const bytes = await readFile(await xlsx.path())
  expect(bytes.subarray(0, 2).toString()).toBe('PK')
  const csv = page.waitForEvent('download')
  await page.getByText('Exportar CSV').click()
  const text = await readFile(await (await csv).path(), 'utf8')
  expect(text.split('\r\n')).toHaveLength(4)
  expect(text).toContain('SentinelOne')
  expect(text).not.toContain('Delinea')
  await page.goto('/skills?vendor=1')
  await page.getByRole('button', { name: 'Outros formatos de exportação' }).click()
  const matrix = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: /Exportar Excel/ }).click()
  await (await matrix).saveAs(info.outputPath('matriz.xlsx'))
})
test('somente leitura recusa gestão e oculta campos internos de certificações', async ({
  request,
  page,
  baseURL,
}) => {
  test.skip(process.env.E2E_READONLY !== 'true')
  const r = await request.post('/api/assignments', { data: {}, headers: { origin: baseURL! } })
  expect(r.status()).toBe(403)
  const d: Data = await (await request.get('/api/data')).json()
  expect(d.people.every((p) => !p.email && !p.upn)).toBe(true)
  expect(d.credentials.every((c) => !c.evidence && !c.identifier && !c.verificationUrl)).toBe(true)
  await page.goto('/credentials')
  await expect(page.getByRole('heading', { name: 'Certificações' })).toBeVisible()
  await expect(page.locator('nav').getByText('Vínculos')).toHaveCount(0)
  await expect(page.getByTitle('Editar certificação')).toHaveCount(0)
})
test.describe('gestão em base descartável', () => {
  test.beforeEach(async ({ request }) => {
    test.skip(process.env.E2E_WRITE !== 'true')
    const d: Data = await (await request.get('/api/data')).json()
    expect(d.write && d.demo && !d.directory).toBe(true)
  })
  test('persiste edição manual, adição por CSV e remoção com aceite explícito', async ({
    page,
    request,
  }) => {
    const d: Data = await (await request.get('/api/data')).json()
    const person = d.people.find((p) => p.name === 'Ana Ferreira')!
    await page.goto('/assignments?id=' + person.id)
    await page.getByLabel('Gigamon', { exact: true }).check()
    await page.getByText('Revisar vínculos').click()
    await page.getByText('Confirmar alterações').click()
    await expect(page.getByText('Vínculos atualizados')).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('Gigamon', { exact: true })).toBeChecked()
    await page.getByRole('button', { name: 'Importar CSV' }).click()
    await page.getByLabel('Arquivo CSV').setInputFiles({
      name: 'v.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('nome;fabricantes\nAna Ferreira;Arista\nAmanda Cruz;F5'),
    })
    await page.getByText('Substituir os vínculos', { exact: false }).click()
    await page.getByText('Revisar vínculos').click()
    await expect(page.getByText('1 a remover')).toBeVisible()
    const confirm = page.getByText('Confirmar alterações')
    await expect(confirm).toBeDisabled()
    await page.getByLabel(/Confirmo a remoção/).check()
    await confirm.click()
    await expect(page.getByText('Vínculos atualizados')).toBeVisible()
    await page.getByText('Ver histórico').click()
    await expect(page.getByText(/Remoção de Gigamon/)).toBeVisible()
    const after: Data = await (await request.get('/api/data')).json()
    expect(after.assignments.filter((a) => a.employeeId === person.id).map((a) => a.vendorId)).toEqual([
      after.catalog.find((v) => v.name === 'Arista Networks')!.id,
    ])
    expect(after.assessments).toHaveLength(d.assessments.length)
    await page.goto('/skills?view=assignments')
    await expect(page.locator('.assigned[title="Ana Ferreira · Arista Networks"]')).toBeVisible()
  })
  test('bloqueia dados inválidos, remoção sem confirmação e prévia obsoleta', async ({
    request,
    baseURL,
  }) => {
    const d: Data = await (await request.get('/api/data')).json()
    const person = d.people.find((p) => p.name === 'Felipe Souza')!
    const post = (data: object) =>
      request.post('/api/assignments', { headers: { origin: baseURL! }, data })
    const selection = { kind: 'csv', replace: true, csv: 'nome;fabricantes\nFelipe Souza;Arista' }
    const plan = await (await post({ selection })).json()
    expect(plan.total.add).toBe(1)
    expect(
      (
        await post({ selection: { ...selection, csv: selection.csv + '\nOutra Pessoa;Veeam' } })
      ).status(),
    ).toBe(400)
    const other = { ...selection, csv: 'nome;fabricantes\nFelipe Souza;Gigamon' }
    const plan2 = await (await post({ selection: other })).json()
    expect((await post({ selection: other, confirm: plan2.token })).status()).toBe(200)
    expect((await post({ selection, confirm: plan.token })).status()).toBe(409)
    const revised = await (await post({ selection })).json()
    expect((await post({ selection, confirm: revised.token })).status()).toBe(400)
    const after: Data = await (await request.get('/api/data')).json()
    expect(after.assignments.filter((a) => a.employeeId === person.id).map((a) => a.vendorId)).toEqual([
      d.catalog.find((v) => v.name === 'Gigamon')!.id,
    ])
  })
  test('cadastro, validação e arquivamento de certificação com concorrência', async ({
    page,
    request,
    baseURL,
  }) => {
    const title = 'Formação interna de teste'
    await page.goto('/credentials')
    await page.getByRole('button', { name: 'Cadastrar', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Nome', { exact: true }).fill(title)
    await dialog.getByLabel('Colaborador').selectOption({ label: 'Ana Ferreira' })
    await dialog.getByLabel('Fabricante, produto ou módulo').selectOption({ label: 'Arista Networks' })
    await dialog.getByLabel('Emissão').fill('2025-03-01')
    await dialog.getByLabel(/Identificador/).fill('Exemplo')
    await dialog.getByLabel(/URL/).fill('https://example.com/validar')
    await dialog.getByLabel(/Evidência/).fill('Documento fictício')
    await dialog.getByText('Salvar').click()
    await expect(dialog).not.toBeVisible()
    await page.getByPlaceholder('Buscar certificação').fill(title)
    await expect(page.locator('.certs tbody')).toContainText('Aguardando validação')
    const d: Data = await (await request.get('/api/data')).json()
    const original = d.credentials.find((c) => c.name === title)!
    expect(original.identifier).toBe('Exemplo')
    const body = {
      entity: 'credential',
      ...original,
      previous: original.updatedAt,
      issuedAt: '2025-03-01',
    }
    const post = (data: object) => request.post('/api/data', { headers: { origin: baseURL! }, data })
    expect((await post({ ...body, verificationUrl: 'http://example.com' })).status()).toBe(400)
    expect((await post({ ...body, expiresAt: '2024-10-01' })).status()).toBe(400)
    await page.getByTitle('Editar certificação').click()
    await dialog.getByLabel('Credencial validada').check()
    await dialog.getByText('Salvar').click()
    await expect(page.locator('.certs tbody')).toContainText('Sem vencimento')
    expect((await post(body)).status()).toBe(400)
    await page.getByTitle('Editar certificação').click()
    await dialog.getByLabel(/Desmarque para arquivar/).uncheck()
    await dialog.getByText('Salvar').click()
    await expect(page.getByText('Nenhuma credencial para esta seleção.')).toBeVisible()
    const archived: Data = await (await request.get('/api/data')).json()
    expect(archived.credentials.find((c) => c.name === title)?.active).toBe(false)
  })
})
