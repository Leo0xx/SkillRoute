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

test('esclarece o fabricante, mantém o requisito e oferece alternativas cadastradas', async ({
  page,
  request,
}) => {
  const d: Data = await (await request.get('/api/data')).json()
  test.skip(!d.demo || d.directory)
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('/assistant')
  const input = page.getByLabel('Demanda', { exact: true })
  const ask = async (question: string) => {
    await input.fill(question)
    await input.press('Enter')
  }
  await ask('Quem faz POC de Identity Security?')
  await expect(page.locator('.clarify button')).toHaveCount(2)
  await expect(page.locator('.assistant .person')).toHaveCount(0)
  if (process.env.CAPTURE === 'true') {
    await page.waitForTimeout(450)
    await page.screenshot({ path: 'docs/screenshots/assistant-choice.png' })
  }
  await page.getByRole('button', { name: /Prova de conceito de SentinelOne Identity Security/ }).click()
  await expect(
    page.getByText('Prova de conceito · SentinelOne › Identity Security', { exact: true }),
  ).toBeVisible()
  await ask('E na Delinea?')
  await expect(
    page.getByText('Prova de conceito · Delinea › Identity Security', { exact: true }),
  ).toBeVisible()
  await page.getByText('Nova conversa').click()
  await ask('POC de produto inexistente da SentinelOne')
  await expect(page.locator('.clarify button')).toHaveCount(5)
  await expect(page.locator('.assistant .person')).toHaveCount(0)
  await page.getByRole('button', { name: /Prova de conceito de SentinelOne AI Security/ }).click()
  await expect(
    page.getByText('Prova de conceito · SentinelOne › AI Security', { exact: true }),
  ).toBeVisible()
  await ask('E na Delinea?')
  await expect(page.getByText(/Não encontrei o mesmo item/)).toBeVisible()
  await expect(
    page
      .locator('.clarify')
      .last()
      .getByText(/Delinea Secret Server/),
  ).toBeVisible()
})
