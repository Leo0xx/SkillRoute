import { test, expect } from '@playwright/test'
import type { Data } from '../../src/server/repository'
import type { Batch, Review } from '../../src/domain/assessment-import'
import { project } from '../../src/domain/project'

test('volume em base descartável e colisão entre duas confirmações', async ({ request, baseURL }) => {
  test.skip(
    process.env.E2E_WRITE !== 'true' || process.env.E2E_VOLUME !== 'true',
    'Requer habilitação explícita.',
  )
  test.setTimeout(120000)
  expect(baseURL).toBe('http://127.0.0.1:3011')
  const read = async (): Promise<Data> => (await request.get('/api/data')).json()
  const d = await read()
  expect(d.write && d.demo && !d.directory).toBe(true)
  const records = project(d).assessments.slice(0, 1000)
  expect(records).toHaveLength(1000)
  const batch: Batch = {
    format: 'xlsx',
    policy: 'update',
    entries: records.map((a, i) => ({
      line: i + 2,
      person: '#' + a.employeeId,
      skill: '#' + a.competencyId,
      level: String((a.level + 1) % 5),
    })),
  }
  const post = (batch: Batch, confirm?: string) =>
    request.post('/api/import', {
      data: { batch, confirm, replace: true },
      headers: { origin: baseURL! },
      timeout: 70000,
    })
  const preview = async (batch: Batch): Promise<Review> => (await post(batch)).json()
  const start = Date.now()
  const plan = await preview(batch)
  expect(plan.counts.update).toBe(1000)
  const before = Date.now()
  expect((await post(batch, plan.token)).status()).toBe(200)
  console.log('Prévia (ms)', before - start, 'Gravação (ms)', Date.now() - before)
  const after = await read()
  const byId = new Map(after.assessments.map((a) => [a.id, a]))
  expect(
    records.every((a) => {
      const saved = byId.get(a.id)
      return saved?.level === (a.level + 1) % 5 && saved.status === 'pending'
    }),
  ).toBe(true)
  expect((await preview(batch)).counts.same).toBe(1000)
  const next = {
    ...batch,
    entries: batch.entries
      .slice(0, 40)
      .map((entry, i) => ({ ...entry, level: String(records[i].level) })),
  }
  const { token } = await preview(next)
  const attempts = await Promise.all([post(next, token), post(next, token)])
  expect(attempts.map((r) => r.status()).sort()).toEqual([200, 409])
  expect((await preview(next)).counts.same).toBe(40)
  const versions = await (await request.get('/api/history?id=' + records[0].id)).json()
  expect(versions[0].level).toBe(records[0].level)
  expect(versions[1].level).toBe((records[0].level + 1) % 5)
})
