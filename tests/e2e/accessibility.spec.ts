import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

test.skip(process.env.E2E_A11Y !== 'true', 'Verificação específica de acessibilidade em Chromium.')
for (const [path, theme, width] of [
  ['assignments', 'light', 1440],
  ['assignments', 'dark', 390],
  ['credentials', 'dark', 390],
  ['credentials', 'light', 1440],
  ['skills', 'light', 1440],
  ['skills', 'dark', 1440],
  ['activity', 'light', 1440],
  ['', 'light', 1440],
  ['assistant', 'light', 1440],
  ['coverage', 'light', 1440],
  ['gaps', 'light', 1440],
  ['people', 'light', 1440],
  ['products', 'light', 1440],
  ['admin', 'light', 1440],
] as const) {
  test(
    'WCAG automático · ' + (path || 'painel') + ' · ' + theme + ' · ' + width,
    async ({ page, request }) => {
      test.setTimeout(70000)
      const d = await (await request.get('/api/data')).json()
      expect(d.demo && d.write && !d.directory).toBe(true)
      await page.setViewportSize({ width, height: 950 })
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
      await page.goto('/' + path)
      await page.locator('main h1').first().waitFor()
      if (path === 'skills') await page.locator('.matrixRow:not(.fixed)').first().waitFor()
      if (path === 'activity') await page.locator('.activityItem').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      const scan = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(scan.violations.map((v) => ({ rule: v.id, example: v.nodes[0]?.target }))).toEqual([])
    },
  )
}

test('WCAG automático · editor junto à célula e sugestões do assistente', async ({ page, request }) => {
  test.setTimeout(60000)
  const d = await (await request.get('/api/data')).json()
  expect(d.demo && d.write && !d.directory).toBe(true)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('/skills')
  await page.locator('[data-cell]').first().press('F2')
  await page.getByLabel('Novo nível').waitFor()
  const scan = async () => {
    const report = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(report.violations.map((v) => ({ rule: v.id, example: v.nodes[0]?.target }))).toEqual([])
  }
  await scan()
  await page.goto('/assistant')
  await page.getByLabel('Demanda', { exact: true }).fill('POC de Identity Security')
  await page.getByLabel('Demanda', { exact: true }).press('Enter')
  await page.locator('.clarify button').first().waitFor()
  await scan()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
