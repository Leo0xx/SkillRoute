import { expect, test } from '@playwright/test'
import type { Data } from '../../src/server/repository'

test('demonstração não oferece fotos privadas e o avatar tolera uma imagem indisponível', async ({
  page,
  request,
}) => {
  const data: Data = await (await request.get('/api/data')).json()
  test.skip(!data.demo)
  expect(data.photoIds).toEqual([])
  const person = data.people.find((p) => p.active)!
  const photo = await request.get('/api/photos/' + person.id)
  expect(photo.status()).toBe(404)
  const optimized = await request.get('/_next/image?url=%2Fapi%2Fphotos%2F' + person.id + '&w=256&q=75')
  expect(optimized.status()).toBe(404)
  expect(photo.headers()['cache-control']).toContain('no-store')
  await page.route('**/api/data', (route) => route.fulfill({ json: { ...data, photoIds: [person.id] } }))
  const failed = page.waitForResponse('**/api/photos/' + person.id)
  await page.goto('/people?id=' + person.id)
  expect((await failed).status()).toBe(404)
  await expect(page.locator('.profile .avatar')).toHaveText(
    person.name
      .split(' ')
      .slice(0, 2)
      .map((n) => n[0])
      .join(''),
  )
})
