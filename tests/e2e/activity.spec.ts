import { test, expect } from '@playwright/test'
import type { Data } from '../../src/server/repository'

test('histórico por cursor, filtros e perfil da pessoa', async ({ page, request }) => {
  const data: Data = await (await request.get('/api/data')).json()
  test.skip(!data.demo || data.directory)
  const read = async (query: string) => {
    const r = await request.get('/api/activity' + query)
    expect(r.ok()).toBe(true)
    return (await r.json()) as { items: Data['events']; next: number | null }
  }
  expect((await request.get('/api/activity?before=0')).status()).toBe(400)
  expect((await request.get('/api/activity?entity=outro')).status()).toBe(400)
  const a = await read('')
  expect(a.items.length).toBe(20)
  expect(a.next).toBe(a.items.at(-1)?.id)
  const b = await read('?before=' + a.next)
  expect(b.items.length).toBeGreaterThan(0)
  expect(b.items.every((e) => e.id < a.next!)).toBe(true)
  const events = (await read('?entity=assessment')).items
  const employee = data.assessments.find((x) => x.id === events[0].entityId)!.employeeId
  const records = await read('?entity=assessment&person=' + employee)
  expect(records.items.length).toBeGreaterThan(0)
  expect(
    records.items.every((e) =>
      data.assessments.some((row) => row.employeeId === employee && row.id === e.entityId),
    ),
  ).toBe(true)
  await page.goto('/activity')
  await expect(page.locator('.activityItem')).toHaveCount(20)
  await page.getByRole('button', { name: 'Próxima', exact: true }).click()
  await expect(page.locator('.activityItem').first()).toContainText('#' + b.items[0].id)
  await page.getByLabel('Tipo de registro').selectOption('assessment')
  await expect(page.locator('.activityItem').first()).toContainText('#' + events[0].id)
  if (process.env.CAPTURE === 'true' && data.write && !data.assignments.length) {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: 'docs/screenshots/activity.png' })
  }
  await page.goto('/people?id=' + employee)
  await page.getByRole('button', { name: 'Histórico', exact: true }).click()
  await page.getByLabel('Tipo de registro').selectOption('assessment')
  await expect(page.locator('.activityItem')).toHaveCount(records.items.length)
})
test('somente leitura mantém o histórico restrito à projeção ativa', async ({ request }) => {
  test.skip(process.env.E2E_READONLY !== 'true')
  const data: Data = await (await request.get('/api/data')).json()
  const events = await (await request.get('/api/activity?entity=assessment')).json()
  expect(events.items.length).toBeGreaterThan(0)
  for (const e of events.items) expect(data.assessments.some((a) => a.id === e.entityId)).toBe(true)
  const missing = await (await request.get('/api/activity?person=200000')).json()
  expect(missing).toEqual({ items: [], next: null })
})
