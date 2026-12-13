import { test, expect } from '@playwright/test'
test.beforeEach(async ({ request }) => {
  if (process.env.CAPTURE === 'true') {
    const data = await (await request.get('/api/data')).json()
    expect(data.demo && data.assignments.length === 0, 'Capturas restritas à demonstração').toBe(true)
  }
})

for (const width of [390, 820, 1280, 1920]) {
  test('layout responsivo ' + width, async ({ page }) => {
    test.setTimeout(65000)
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    await page.setViewportSize({ width, height: width === 1920 ? 1080 : 900 })
    await page.emulateMedia({ colorScheme: width === 1280 || width === 820 ? 'dark' : 'light' })
    const routes = [
      '',
      'skills',
      'products',
      'people',
      'assistant',
      'graph',
      'coverage',
      'gaps',
      'credentials',
      'activity',
    ]
    for (const route of routes) {
      await page.goto('/' + route)
      await page.locator('main h1').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      if (route === 'graph') await page.locator('.react-flow__node').first().waitFor()
      await page.evaluate(async () => {
        const inView = Array.from(document.images).filter((img) => {
          const { width, height, top, left } = img.getBoundingClientRect()
          return width && height && top < window.innerHeight && left < window.innerWidth
        })
        await Promise.all(inView.map((img) => img.decode()))
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      })
      expect
        .soft(await page.evaluate(() => document.documentElement.scrollWidth), route)
        .toBeLessThanOrEqual(width)
      if (
        process.env.CAPTURE === 'true' &&
        (!route ||
          (width === 1280 && ['skills', 'products', 'people', 'graph', 'assistant'].includes(route)))
      ) {
        // Let Chromium finish compositing the large transparent PNGs before capturing.
        await page.waitForTimeout(650)
        await page.screenshot({
          path: 'docs/screenshots/' + (route || 'overview') + '-' + width + '.png',
        })
      }
    }
    expect(errors).toEqual([])
  })
}
