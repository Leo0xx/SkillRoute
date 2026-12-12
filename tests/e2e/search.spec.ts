import { test, expect } from '@playwright/test'
import type { Answer } from '../../src/server/recommend'
import type { Data } from '../../src/server/repository'

test('combina atividades específicas e esclarece produto ambíguo', async ({ request, baseURL }) => {
  const ask = async (question: string, scope = {}) => {
    const r = await request.post('/api/assistant', {
      headers: { origin: baseURL! },
      data: { question, scope },
    })
    expect(r.status()).toBe(200)
    return (await r.json()) as Answer
  }
  const a = await ask('POC de SentinelOne AI Security e demonstração de AI SIEM')
  expect(a.describe).toBe(
    'Prova de conceito · SentinelOne › AI Security + Demonstração · SentinelOne › AI SIEM',
  )
  expect(a.matches?.length).toBeGreaterThan(0)
  for (const p of a.matches!) {
    expect(p.skills.length + p.missing.length).toBe(2)
    expect(p.complete).toBe(p.skills.length === 2)
  }
  expect((await ask('Quem conhece Identity Security?')).message).toMatch(/fabricante/)
  const b = await ask(
    'Preciso de um analista que consiga fazer uma POC de SentinelOne AI Security e que também tenha conhecimento em Identity Security.',
  )
  expect(b.describe).toBe(
    'Prova de conceito · SentinelOne › AI Security + SentinelOne › Identity Security',
  )
  expect((await ask('Quem conhece EPM?', { certification: 'Desconhecida' })).matches).toBeUndefined()
})
test('filtros do assistente limitam os resultados e são limpos na nova conversa', async ({
  page,
  request,
}) => {
  const data = (await (await request.get('/api/data')).json()) as Data
  const p = data.people.find((p) => p.name === 'Mariana Ribeiro')!
  const team = data.teams.find((t) => t.id === p.teamId)!
  await page.goto('/assistant')
  await page.getByText('Filtros da consulta').click()
  await page.getByLabel('Departamento', { exact: true }).selectOption(String(team.departmentId))
  await page.getByLabel('Equipe', { exact: true }).selectOption(String(team.id))
  await page.getByLabel('Demanda', { exact: true }).fill('Quem pode apresentar SentinelOne AI Security?')
  await page.getByLabel('Demanda', { exact: true }).press('Enter')
  await expect(page.locator('.assistant .person').first()).toBeVisible()
  const teams = await page.locator('.assistant .person small').allTextContents()
  expect(teams.every((name) => name === team.name)).toBeTruthy()
  await page.getByText('Nova conversa').click()
  await expect(page.getByLabel('Equipe', { exact: true })).toHaveValue('')
})
