import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import type { Data } from '../../src/server/repository'
test.beforeEach(async ({ request }) => {
  if (process.env.CAPTURE === 'true') {
    const data = await (await request.get('/api/data')).json()
    expect(data.demo && data.assignments.length === 0, 'Capturas restritas à demonstração').toBe(true)
  }
})

test('agrupamento, seleção de colunas, CSV e detalhamento dos mapas', async ({ page }) => {
  await page.goto('/skills?vendor=1')
  const group = page.locator('.matrixGroup').first().getByRole('button')
  await expect(group).toContainText('SentinelOne')
  await group.click()
  await expect(page.locator('.matrixRow:not(.fixed)')).toHaveCount(0)
  await page.getByText('Expandir grupos').click()
  await page.getByLabel('Agrupamento', { exact: true }).selectOption('product')
  await expect(group).toContainText('AI Security')
  await page.getByRole('button', { name: 'Colunas', exact: true }).click()
  await page.getByText('Desmarcar todos').click()
  await expect(page.getByText('Aplicar seleção')).toBeDisabled()
  await page.getByLabel('Pesquisar colaborador').fill('Mariana')
  await page.getByRole('checkbox', { name: 'Mariana Ribeiro' }).check()
  await page.getByText('Aplicar seleção').click()
  await page.reload()
  await expect(page.getByRole('columnheader')).toHaveCount(2)
  await expect(page.getByRole('columnheader').last()).toHaveText('Mariana Ribeiro')
  const download = page.waitForEvent('download')
  await page.getByText('Exportar CSV').click()
  const csv = await readFile(await (await download).path(), 'utf8')
  expect(csv.split('\r\n')[0].trim()).toBe('"Competência";"Mariana Ribeiro"')
  await page.getByText('Mapa de calor', { exact: true }).click()
  const axis = page.getByLabel('Eixos do mapa')
  await axis.selectOption('vendors')
  await page.getByRole('button', { name: /Mariana Ribeiro · SentinelOne · .*atividades/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('Competências avaliadas nos filtros atuais')).toBeVisible()
  await page.keyboard.press('Escape')
  await axis.selectOption('skills')
  await page.locator('.gradeCell').first().click()
  await expect(dialog.getByText('Avaliação de competência')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByText('Todas as colunas ×').click()
  await axis.selectOption('vendors')
  await expect(page.getByRole('columnheader')).toHaveCount(25)
  await page.getByRole('combobox', { name: 'Fabricante', exact: true }).selectOption('')
  await expect(page.locator('.heatGrid tbody tr')).toHaveCount(12)
  if (process.env.CAPTURE === 'true') {
    await page.evaluate(() =>
      Promise.all(
        Array.from(document.images)
          .filter((i) => i.offsetWidth)
          .map((i) => i.decode()),
      ),
    )
    await page.waitForTimeout(650)
    await page.screenshot({ path: 'docs/screenshots/map-vendors.png' })
  }
})

test('edição rápida preserva evidências e permite nível zero', async ({ page, request, baseURL }) => {
  test.skip(process.env.E2E_WRITE !== 'true', 'Exige uma base descartável.')
  const data: Data = await (await request.get('/api/data')).json()
  expect(data.demo && data.write).toBeTruthy()
  const a = data.assessments[0]
  const prior = {
    entity: 'assessment',
    employeeId: a.employeeId,
    competencyId: a.competencyId,
    level: 4,
    status: 'validated',
    previous: a.updatedAt,
    notes: 'Histórico de teste',
    evidence: 'Certificado local',
  }
  const response = await request.post('/api/data', { headers: { origin: baseURL! }, data: prior })
  expect(response.ok()).toBe(true)
  await page.goto('/skills?person=' + a.employeeId + '&skill=' + a.competencyId)
  await page.getByRole('button', { name: 'Edição rápida' }).click()
  await page.locator('.matrixRow button[aria-label]').first().click()
  await page.getByLabel('Novo nível').selectOption('0')
  await expect(page.getByLabel('Nova validação')).toHaveValue('pending')
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Alterações salvas')
  await page.reload()
  await expect(page.locator('.matrixRow button[aria-label]').first()).toHaveAccessibleName(
    /Sem conhecimento/,
  )
  const history = await (await request.get('/api/history?id=' + a.id)).json()
  expect(history[0]).toMatchObject({
    level: 0,
    status: 'pending',
    notes: prior.notes,
    evidence: prior.evidence,
  })
  expect(history[1].level).toBe(4)
})

test('somente leitura oculta editor e observações das avaliações', async ({ request, page }) => {
  test.skip(process.env.E2E_READONLY !== 'true', 'Executar em modo leitura.')
  await page.goto('/skills?skill=1')
  await expect(page.getByRole('table')).toBeVisible()
  await expect(page.getByText('Edição rápida')).toHaveCount(0)
  const history = await (await request.get('/api/history?id=1')).json()
  expect(history.length).toBeGreaterThan(0)
  expect(history[0]).not.toHaveProperty('notes')
  expect(history[0]).not.toHaveProperty('evidence')
})
test('somente leitura exclui inativos da projeção e valida o cursor', async ({ request }) => {
  test.skip(process.env.E2E_READONLY !== 'true', 'Executar em modo leitura.')
  const model = (await (await request.get('/api/data')).json()) as Data
  expect(model.people.length).toBeGreaterThan(0)
  for (const group of [
    model.people,
    model.teams,
    model.departments,
    model.types,
    model.catalog,
    model.skills,
    model.credentials,
  ])
    expect(group.every((r) => r.active)).toBe(true)
  expect(model.assessments.every((a) => model.people.some((p) => p.id === a.employeeId))).toBe(true)
  expect((await request.get('/api/history?id=1&before=-5')).status()).toBe(400)
  const first = (await (await request.get('/api/history?id=1')).json())[0]
  const earlier = await (await request.get('/api/history?id=1&before=' + first.id)).json()
  expect(earlier.every((rev: { id: number }) => rev.id < first.id)).toBe(true)
})

test('revisões anteriores são paginadas sem lacunas ou repetição', async ({
  page,
  request,
  baseURL,
}) => {
  test.skip(process.env.E2E_WRITE !== 'true', 'Exige uma base descartável.')
  test.setTimeout(90000)
  const readData = async () => (await (await request.get('/api/data')).json()) as Data
  const data = await readData()
  expect(data.demo && data.write).toBeTruthy()
  let a = data.assessments[1]
  const url = '/api/history?id=' + a.id
  const original = await (await request.get(url)).json()
  for (let i = 1; i <= 20; i++) {
    const response = await request.post('/api/data', {
      headers: { origin: baseURL! },
      data: {
        entity: 'assessment',
        employeeId: a.employeeId,
        competencyId: a.competencyId,
        level: i % 5,
        status: 'pending',
        previous: a.updatedAt,
        notes: 'Revisão ' + i,
      },
    })
    expect(response.ok()).toBeTruthy()
    a = (await readData()).assessments.find((r) => r.id === a.id)!
  }
  const recent = await request.get(url)
  const first = await recent.json()
  const cursor = recent.headers()['x-next-cursor']
  expect(first.length).toBe(20)
  expect(first[0].notes).toBe('Revisão 20')
  expect(Number(cursor)).toBe(first[19].id)
  const old = await request.get(url + '&before=' + cursor)
  expect(await old.json()).toEqual(original)
  expect(old.headers()['x-next-cursor']).toBeUndefined()
  await page.goto('/skills?person=' + a.employeeId + '&skill=' + a.competencyId)
  await page.locator('.matrixRow button[aria-label]').first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Observações')).toHaveValue('Revisão 20')
  await dialog.getByText('Ver revisões anteriores').click()
  await expect(dialog.locator('.line')).toHaveCount(20 + original.length)
  await expect(dialog.getByText('Ver revisões anteriores')).toHaveCount(0)
})

test('setas, saltos virtuais e edição na célula pelo teclado', async ({ page, request }) => {
  test.setTimeout(65000)
  const d: Data = await (await request.get('/api/data')).json()
  test.skip(!d.write || !d.demo || d.directory)
  await page.goto('/skills')
  const first = page.locator('[data-cell]').first()
  const focused = page.locator('[data-cell]:focus')
  await first.focus()
  const key = await first.getAttribute('data-cell')
  const row = key!.split('-')[0]
  await page.keyboard.press('ArrowRight')
  await expect(focused).toHaveAttribute('data-cell', new RegExp('^' + row + '-'))
  await expect(focused).not.toHaveAttribute('data-cell', key!)
  await page.keyboard.press('ArrowDown')
  await expect(focused).not.toHaveAttribute('data-cell', new RegExp('^' + row + '-'))
  await page.keyboard.press('Control+End')
  await expect(focused).toBeVisible()
  const table = page.getByRole('table')
  const lastIndex = await table.getAttribute('aria-rowcount')
  await expect(page.locator('.matrixRow:has([data-cell]:focus)')).toHaveAttribute(
    'aria-rowindex',
    lastIndex!,
  )
  await expect(focused).toBeInViewport()
  await page.keyboard.press('Control+Home')
  await expect(focused).toHaveAttribute('data-cell', key!)
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if (width === 1440) await page.evaluate(() => window.scrollTo(0, 0))
    await page.keyboard.press('F2')
    const editor = page.getByRole('dialog')
    await expect(editor).toBeVisible()
    await expect(editor.getByLabel('Novo nível')).toBeFocused()
    await editor.getByLabel('Novo nível').selectOption('2')
    await expect(editor.getByLabel('Nova validação')).toHaveValue('pending')
    await expect(editor).toBeInViewport({ ratio: 0.99 })
    if (process.env.CAPTURE === 'true') {
      await page.waitForTimeout(400)
      await page.screenshot({ path: 'docs/screenshots/matrix-edit-' + width + '.png' })
    }
    await page.keyboard.press('Escape')
    await expect(editor).toHaveCount(0)
    await expect(focused).toHaveAttribute('data-cell', key!)
  }
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toContainText('Avaliação de competência')
  await page.keyboard.press('Escape')
  expect((await (await request.get('/api/data')).json()).assessments).toEqual(d.assessments)
})
