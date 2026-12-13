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
