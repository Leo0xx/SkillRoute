import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { parseRoster } from '../../src/domain/roster'
import type { Data } from '../../src/server/repository'
import type { Answer } from '../../src/server/recommend'

test.skip(process.env.ROSTER_LAB !== 'true', 'Utiliza o laboratório fictício de vínculos.')
test.beforeEach(async ({ request }) => {
  const data: Data = await (await request.get('/api/data')).json()
  expect(data.demo && !data.write && !data.teamsEnabled && !data.provider).toBe(true)
  const { records } = parseRoster(await readFile('tests/fixtures/directory.csv', 'utf8'))
  expect(
    data.people.length === records.length &&
      records.every(({ name }) => data.people.some((p) => p.name === name)),
  ).toBe(true)
  expect(data.assignments).toHaveLength(27)
})

async function capture(page: Page, name: string) {
  if (process.env.CAPTURE !== 'true') return
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      Array.from(document.images)
        .filter((el) => el.offsetWidth && el.getBoundingClientRect().top < window.innerHeight)
        .map((el) => el.decode()),
    )
  })
  await page.waitForTimeout(550)
  await page.screenshot({ path: 'docs/screenshots/directory-' + name + '.png' })
}

test('diretório local, escopo e recomendações sem inventar avaliações', async ({ request, baseURL }) => {
  const d: Data = await (await request.get('/api/data')).json()
  const brands = d.catalog.filter((v) => v.kind === 'vendor')
  expect(brands.filter((v) => v.inScope)).toHaveLength(21)
  expect(
    brands
      .filter((v) => !v.inScope)
      .map((v) => v.name)
      .sort(),
  ).toEqual(['ExaGrid', 'Lenovo', 'Nutanix', 'Parallels', 'Veeam', 'Zadara'])
  expect(d.people.every((p) => !p.email && !p.upn)).toBe(true)
  expect(d.assessments).toHaveLength(0)
  expect(d.credentials).toHaveLength(0)
  expect(d.skills.every((s) => !s.required)).toBe(true)
  const headers = { origin: baseURL! }
  const ask = async (question: string): Promise<Answer> => {
    const r = await request.post('/api/assistant', { headers, data: { question } })
    expect(r.status()).toBe(200)
    return r.json()
  }
  const id = (name: string) => brands.find((v) => v.name === name)!.id
  const people = (name: string) => d.people.find((p) => p.name === name)!.id
  expect((await ask('Quais fabricantes estão sem técnico?')).unassigned).toEqual([id('Riverbed')])
  for (const b of brands.filter((v) => !v.inScope)) {
    const answer = await ask(b.name + ' está sem técnico?')
    expect(answer.message).toMatch(/fora do escopo/)
    expect(answer.unassigned).toBeUndefined()
    expect(d.assignments.some((a) => a.vendorId === b.id)).toBe(false)
  }
  expect((await ask('Quem atende Arista Network?')).contacts).toEqual([
    { vendor: id('Arista Networks'), people: [people('Bruno Lima')] },
  ])
  const gigamon = await ask('Quem atende Gigamon?')
  expect(gigamon.contacts).toEqual([
    { vendor: id('Gigamon'), people: [people('Ana Costa'), people('Elisa Moraes')] },
  ])
  const poc = await ask('Quem faz POC de Gigamon?')
  expect(poc.contacts).toEqual(gigamon.contacts)
  expect(poc.matches).toEqual([])
  expect((await ask('POC de Gigamon ProdutoInexistente')).contacts).toBeUndefined()
  expect((await request.post('/api/data', { headers, data: {} })).status()).toBe(403)
})

test('matriz de vínculos, busca e exportação refletem a mesma seleção', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/skills')
  await expect(page.locator('.assigned')).toHaveCount(27)
  await expect(page.locator('.assignments tbody tr')).toHaveCount(21)
  await capture(page, 'matrix')
  const search = page.getByPlaceholder('Buscar fabricante ou técnico')
  await search.fill('Gigamon')
  await expect(page.locator('.assigned')).toHaveCount(2)
  await page.reload()
  await expect(page.locator('.assignments tbody tr')).toHaveCount(1)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar CSV' }).click()
  const csv = await readFile(await (await download).path(), 'utf8')
  expect(csv).toContain('Gigamon')
  expect(csv).not.toContain('Veeam')
  expect(csv.match(/Vinculado/g)).toHaveLength(2)
  await page.goto('/gaps')
  await expect(page.locator('.rosterRow')).toHaveCount(1)
  await expect(page.locator('.rosterRow')).toContainText('Riverbed')
  await page.goto('/coverage')
  await expect(page.locator('.rosterRow')).toHaveCount(21)
  await page.getByPlaceholder('Buscar fabricante ou técnico').fill('bruno')
  await expect(page.locator('.rosterRow')).toHaveCount(5)
})

test('catálogo, pessoas, assistente e grafo compartilham vínculos', async ({ page }) => {
  await page.goto('/people')
  await page.getByPlaceholder('Buscar pessoa ou fabricante').fill('Arista')
  await expect(page.locator('main article')).toHaveCount(1)
  await expect(page.locator('main article')).toContainText('Bruno Lima')
  await expect(page.getByRole('button', { name: 'Contatar pelo Teams' })).toHaveCount(0)
  await page.locator('main article .vendorLink').filter({ hasText: 'Arista Networks' }).click()
  await expect(page.getByText('Técnicos vinculados a Arista Networks')).toBeVisible()
  await expect(page.getByText('Bruno Lima')).toBeVisible()
  await page.goto('/products')
  await page.locator('.product').filter({ hasText: 'Veeam' }).click()
  await expect(page.getByText(/fora dos indicadores e alertas/)).toBeVisible()
  await expect(page.getByText('Sem técnico indicado')).toHaveCount(0)
  await page.goto('/graph')
  await page.getByRole('combobox', { name: 'Fabricante' }).selectOption({ label: 'Gigamon' })
  await expect(page.locator('.react-flow__node')).toHaveCount(3)
  await expect(page.locator('.react-flow__node').filter({ hasText: 'Elisa Moraes' })).toBeVisible()
  await page.goto('/assistant')
  const input = page.getByLabel('Demanda', { exact: true })
  await input.fill('Quem atende Gigamon?')
  await input.press('Enter')
  await expect(page.getByText('2 técnicos vinculados à seleção.')).toBeVisible()
  await expect(page.getByText('Ana Costa')).toBeVisible()
  await expect(page.getByText('Elisa Moraes')).toBeVisible()
})

for (const [width, theme] of [
  [1440, 'light'],
  [1440, 'dark'],
  [390, 'dark'],
] as const) {
  test('painel e navegação em ' + width + ' ' + theme, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width, height: width === 390 ? 850 : 1000 })
    await page.emulateMedia({ colorScheme: theme })
    for (const route of ['', 'skills', 'products', 'people', 'coverage', 'gaps', 'graph']) {
      await page.goto('/' + route)
      await page.locator('main h1').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      if (route === 'graph') await page.locator('.react-flow__node').first().waitFor()
      expect
        .soft(await page.evaluate(() => document.documentElement.scrollWidth), route)
        .toBeLessThanOrEqual(width)
      if (route) continue
      await expect(page.locator('.rosterRow')).toHaveCount(21)
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      await capture(page, width === 390 ? 'mobile' : theme)
      await page.getByPlaceholder('Buscar fabricante ou técnico').fill('Gigamon')
      await expect(page.locator('.rosterRow .personTag')).toHaveCount(2)
    }
    expect(errors).toEqual([])
  })
}

test('consulta os fabricantes de um técnico pelo nome e abre seu perfil', async ({ page }) => {
  await page.goto('/assistant')
  const input = page.getByLabel('Demanda', { exact: true })
  await input.fill('Quais fabricantes Bruno Lima atende?')
  await input.press('Enter')
  await expect(page.getByText('5 fabricantes vinculados.')).toBeVisible()
  await expect(page.locator('.assistant .vendorLink')).toHaveCount(5)
  await expect(
    page.locator('.assistant .vendorLink').filter({ hasText: 'Arista Networks' }),
  ).toBeVisible()
  await page.locator('.assistant .person').click()
  await expect(page.locator('main h1')).toContainText('Bruno Lima')
})
