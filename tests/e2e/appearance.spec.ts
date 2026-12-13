import { readFile } from 'node:fs/promises'
import { brands } from '../../src/domain/vendors'
import { expect, test, type Page } from '@playwright/test'
test.beforeEach(async ({ request }) => {
  if (process.env.CAPTURE === 'true') {
    const data = await (await request.get('/api/data')).json()
    expect(data.demo && data.assignments.length === 0, 'Capturas restritas à demonstração').toBe(true)
  }
})

async function choose(page: Page, theme: string) {
  await page.getByRole('button', { name: 'Alterar tema' }).click()
  await page.getByRole('menuitem', { name: theme }).click()
}

async function assertAppearance(page: Page, theme: 'light' | 'dark') {
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
  const mark = page.locator('[data-vendor="Proofpoint"]')
  await expect(mark).toHaveCount(1)
  const image = mark.locator('img:visible')
  await expect(image).toHaveCount(1)
  await expect(image).toHaveAttribute(
    'src',
    new RegExp(theme === 'dark' ? 'Proofpoint-white' : 'Proofpoint-black'),
  )
  await expect
    .poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true)
}

test('primeiro acesso, preferência manual, perfis separados e sistema explícito', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(65000)
  const first = await browser.newContext({ baseURL, colorScheme: 'dark' })
  const second = await browser.newContext({ baseURL, colorScheme: 'light' })
  try {
    const page = await first.newPage()
    await page.goto('/products')
    await assertAppearance(page, 'dark')
    await page.emulateMedia({ colorScheme: 'light' })
    await page.reload()
    await assertAppearance(page, 'dark')
    await choose(page, 'Claro')
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.reload()
    await assertAppearance(page, 'light')
    const other = await second.newPage()
    await other.goto('/products')
    await assertAppearance(other, 'light')
    const tab = await first.newPage()
    await tab.goto('/products')
    await choose(page, 'Escuro')
    await assertAppearance(tab, 'dark')
    await assertAppearance(other, 'light')
    await choose(page, 'Sistema')
    await page.emulateMedia({ colorScheme: 'light' })
    await assertAppearance(page, 'light')
    await page.emulateMedia({ colorScheme: 'dark' })
    await assertAppearance(page, 'dark')
    await expect(page.locator('html')).toHaveAttribute('data-preference', 'system')
  } finally {
    await first.close()
    await second.close()
  }
})

test('todos os logos do catálogo são exibidos nas duas paletas', async ({ page }) => {
  test.setTimeout(65000)
  await page.setViewportSize({ width: 1440, height: 1900 })
  await page.goto('/products')
  const logos = page.locator('.product [data-vendor] img:visible')
  await expect(logos).toHaveCount(27)
  await expect(page.locator('.product .fallback')).toHaveCount(0)
  for (const theme of ['light', 'dark'] as const) {
    await choose(page, theme === 'dark' ? 'Escuro' : 'Claro')
    await assertAppearance(page, theme)
    await expect
      .poll(
        () =>
          logos.evaluateAll((nodes) =>
            nodes.every((el) => el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0),
          ),
        { timeout: 25000 },
      )
      .toBe(true)
    const effects = await logos.evaluateAll((nodes) =>
      nodes
        .filter((img) => {
          let node: Element | null = img
          while (node) {
            const style = getComputedStyle(node)
            if (style.filter !== 'none' || style.opacity !== '1' || style.mixBlendMode !== 'normal')
              return true
            node = node.parentElement
          }
          return false
        })
        .map((img) => img.parentElement?.dataset.vendor),
    )
    expect(effects).toEqual([])
    const paths = await logos.evaluateAll((nodes) =>
      nodes.map((img) => new URL((img as HTMLImageElement).currentSrc).pathname).sort(),
    )
    expect(paths).toEqual(
      brands.map((b) => '/vendors/' + (theme === 'dark' && b.dark ? b.dark : b.file)).sort(),
    )
    const opaque = await logos.evaluateAll((nodes) =>
      nodes
        .filter((img) =>
          [img, img.parentElement!].some(
            (el) =>
              getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)' ||
              getComputedStyle(el).backgroundImage !== 'none',
          ),
        )
        .map((el) => el.parentElement?.dataset.vendor),
    )
    expect(opaque).toEqual(theme === 'dark' ? ['Parallels'] : [])
    if (theme === 'dark')
      await expect(page.locator('[data-vendor=Parallels]')).toHaveCSS(
        'background-color',
        'rgb(255, 255, 255)',
      )
    for (const brand of [
      'Picus Security',
      'SentinelOne',
      'Lenovo',
      'ExaGrid',
      'Hillstone Networks',
      'Thales',
      'Gigamon',
      'Arista Networks',
    ]) {
      const alpha = await page
        .locator('[data-vendor="' + brand + '"] img')
        .evaluate((img: HTMLImageElement) => {
          const ctx = document.createElement('canvas').getContext('2d')!
          ctx.drawImage(img, 0, 0)
          return ctx.getImageData(0, 0, 1, 1).data[3]
        })
      expect(alpha, brand).toBe(0)
    }
    if (process.env.CAPTURE === 'true')
      await page.screenshot({ path: 'docs/screenshots/vendors-' + theme + '.png', fullPage: true })
  }
  await page.getByRole('button', { name: /Proofpoint/ }).click()
  await assertAppearance(page, 'dark')
  await expect(page.getByRole('heading', { name: 'Proofpoint' })).toBeVisible()
})
test('localStorage indisponível não bloqueia o aplicativo', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('bloqueado')
      },
    }),
  )
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/products')
  await assertAppearance(page, 'dark')
  await choose(page, 'Claro')
  await assertAppearance(page, 'light')
  await page.getByRole('button', { name: 'Skills Matrix' }).click()
  await expect(page.getByRole('table', { name: 'Matriz de competências' })).toBeVisible()
})

test('vínculo do logo e primeiro produto persistem no catálogo', async ({ page, request, baseURL }) => {
  test.skip(process.env.E2E_WRITE !== 'true', 'Exige uma base descartável.')
  const item = {
    entity: 'catalog',
    kind: 'vendor',
    name: 'Ícone de teste',
    active: true,
    parentId: null,
    aliases: [],
    description: '',
  }
  const invalid = await request.post('/api/data', {
    headers: { origin: baseURL! },
    data: { ...item, logoKey: '../outro.png' },
  })
  expect(invalid.status()).toBe(400)
  await page.goto('/admin?entity=catalog')
  await page.getByRole('button', { name: 'Cadastrar', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nome', { exact: true }).fill(item.name)
  await dialog.getByLabel('Logo do fabricante').selectOption('Lenovo.png')
  await expect(dialog.locator('[data-vendor="Lenovo"]')).toBeVisible()
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByRole('status')).toContainText('Alterações salvas')
  await page.goto('/products')
  const card = page.getByRole('button', { name: /Ícone de teste/ })
  await expect(card.locator('[data-vendor="Lenovo"]')).toBeVisible()
  await card.click()
  await page.getByText('Cadastrar primeiro produto').click()
  await expect(dialog.getByLabel('Categoria')).toHaveValue('product')
  await expect(dialog.locator('select[name=parentId] option:checked')).toHaveText(item.name)
  await dialog.getByLabel('Nome', { exact: true }).fill('Produto demonstrativo')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByRole('status')).toContainText('Alterações salvas')
  await page.reload()
  await expect(
    page.getByRole('button', { name: /Produto demonstrativo/ }).locator('[data-vendor="Lenovo"]'),
  ).toBeVisible()
})

test('servidor envia os 28 originais sem conversão de formato ou cor', async ({ request }) => {
  const files = brands.flatMap((b) => (b.dark ? [b.file, b.dark] : [b.file]))
  expect(files).toHaveLength(28)
  for (const name of files) {
    const response = await request.get('/vendors/' + name)
    expect(response.ok()).toBeTruthy()
    expect((await response.body()).equals(await readFile('public/vendors/' + name)), name).toBe(true)
  }
})
