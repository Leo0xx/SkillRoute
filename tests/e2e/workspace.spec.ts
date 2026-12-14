import { test, expect } from '@playwright/test'
for (const platform of ['Win32', 'Linux x86_64', 'MacIntel']) {
  test('atalho da busca global em ' + platform, async ({ page }) => {
    const mac = platform === 'MacIntel'
    await page.emulateMedia({ colorScheme: mac ? 'dark' : 'light' })
    await page.addInitScript(
      (value) => Object.defineProperty(navigator, 'platform', { value }),
      platform,
    )
    await page.goto('/')
    const hint = page.locator('.global kbd')
    await expect(hint).toBeVisible()
    await expect(hint).toHaveText(mac ? 'K' : 'Ctrl K')
    await expect(hint.locator('svg')).toHaveCount(mac ? 1 : 0)
    await page.keyboard.press(mac ? 'Meta+k' : 'Control+k')
    await expect(page.getByRole('dialog', { name: 'Busca global' })).toBeVisible()
  })
}

test('navegação, temas, catálogo e busca global', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Visão geral de competências' })).toBeVisible()
  await page.getByRole('button', { name: 'Alterar tema' }).click()
  await page.getByRole('menuitem', { name: 'Escuro' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.locator('main').waitFor()
  await page.keyboard.press('Control+k')
  await page.getByRole('dialog').getByRole('textbox').fill('EDR')
  await page
    .getByRole('button', { name: /SentinelOne › EDR/ })
    .first()
    .click()
  await expect(page.getByRole('heading', { name: 'EDR/XDR' })).toBeVisible()
  await page.getByRole('button', { name: 'Knowledge Graph' }).click()
  await expect(page.locator('.react-flow__node').first()).toBeVisible()
})
test('filtros, árvore, perfil e contato protegido', async ({ page }) => {
  await page.goto('/skills')
  for (const [name, label] of Object.entries({
    Fabricante: 'SentinelOne',
    Produto: 'AI Security',
    Competência: 'Apresentação técnica',
    'Nível mínimo': 'Autônomo',
  })) {
    await page.getByRole('combobox', { name, exact: true }).selectOption({ label })
  }
  await page.getByRole('button', { name: 'Filtros', exact: true }).click()
  await page.getByLabel('Validação', { exact: true }).selectOption('validated')
  await page.reload()
  await expect(page.getByText('1 competência · 4 pessoas')).toBeVisible()
  await page.getByText('Árvore', { exact: true }).click()
  await page.getByText('Expandir todos').click()
  await page.getByRole('button', { name: /Mariana Ribeiro/ }).click()
  await expect(page.getByRole('heading', { name: 'Mariana Ribeiro' })).toBeVisible()
  await page.getByRole('button', { name: 'Contatar pelo Teams' }).first().click()
  await expect(page.getByLabel('Mensagem sugerida')).toHaveValue(/apresentação técnica de AI Security/)
  await expect(page.getByRole('button', { name: 'Abrir Teams' })).toBeDisabled()
})
test('assistente, contexto e ausência de cobertura', async ({ page }) => {
  await page.goto('/')
  await page
    .getByLabel('Perguntar ao assistente')
    .fill('Preciso de uma apresentação técnica de SentinelOne AI Security. Quem pode me ajudar?')
  await page.getByLabel('Perguntar ao assistente').press('Enter')
  await expect(page.getByText('4 profissionais atendem à demanda.')).toBeVisible()
  const input = page.getByLabel('Demanda', { exact: true })
  await input.fill('E quem poderia fazer uma POC?')
  await input.press('Enter')
  await expect(page.getByText('Prova de conceito · SentinelOne › AI Security')).toBeVisible()
  await input.fill('Preciso de uma implementação de Delinea EPM.')
  await input.press('Enter')
  await expect(page.getByText(/Nenhuma pessoa atende/)).toBeVisible()
})
test('edição de nível, histórico e recálculo no banco de teste', async ({ page, request }) => {
  test.skip(process.env.E2E_WRITE !== 'true', 'Exige uma base descartável.')
  const before = await (await request.get('/api/data')).json()
  expect(before.demo && before.write).toBeTruthy()
  await page.goto('/skills?skill=1')
  await page
    .getByRole('button', { name: /Amanda Cruz · SentinelOne/ })
    .first()
    .click()
  await page.getByRole('combobox', { name: 'Nível', exact: true }).selectOption('4')
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('validated')
  await page.getByLabel('Observações').fill('Teste de persistência')
  await page.getByRole('button', { name: 'Salvar avaliação' }).click()
  await expect(page.getByRole('status')).toContainText('Alterações salvas')
  await page.reload()
  await page
    .getByRole('button', { name: /Amanda Cruz · SentinelOne.*Especialista/ })
    .first()
    .click()
  await expect(page.getByText('Teste de persistência', { exact: true }).last()).toBeVisible()
  const after = await (await request.get('/api/data')).json()
  expect(after.history[0].validated).toBe(before.history[0].validated + 1)
})
test('somente leitura recusa POST mesmo com origem correta', async ({ request, baseURL }) => {
  test.skip(process.env.E2E_READONLY !== 'true', 'Executar em modo leitura.')
  const r = await request.post('/api/data', {
    headers: { origin: baseURL! },
    data: { entity: 'department', name: 'Bloqueado', active: true },
  })
  expect(r.status()).toBe(403)
})
test('cadastro hierárquico e integridade de vínculos na API', async ({ request, baseURL, page }) => {
  test.skip(process.env.E2E_WRITE !== 'true', 'Exige uma base descartável.')
  const suffix = String(Date.now())
  const post = (data: object) =>
    request.post('/api/data', { headers: { origin: baseURL! }, data: { active: true, ...data } })
  async function add(data: object) {
    const res = await post(data)
    expect(res.status()).toBe(200)
    return (await res.json()).id as number
  }
  const departmentId = await add({ entity: 'department', name: 'Lab ' + suffix })
  const teamId = await add({ entity: 'team', name: 'Equipe ' + suffix, departmentId })
  const email = 'demo' + suffix + '@example.org'
  const employeeId = await add({
    entity: 'employee',
    teamId,
    name: 'Pessoa ' + suffix,
    email,
    upn: email,
    role: 'Consultor',
  })
  const item = { entity: 'catalog', aliases: [], description: '' }
  const vendor = await add({ ...item, name: 'Fabricante ' + suffix, kind: 'vendor', parentId: null })
  const product = await add({ ...item, name: 'Produto ' + suffix, kind: 'product', parentId: vendor })
  const catalogId = await add({ ...item, name: 'Módulo ' + suffix, kind: 'module', parentId: product })
  const typeId = await add({ entity: 'type', name: 'Atividade ' + suffix })
  const competencyId = await add({
    entity: 'skill',
    typeId,
    catalogId,
    required: true,
    target: 1,
    reviewDays: 90,
  })
  const values = {
    entity: 'assessment',
    level: 4,
    status: 'validated',
    employeeId,
    competencyId,
    previous: null,
    notes: '',
    evidence: '',
  }
  await add(values)
  expect((await post(values)).ok()).toBe(false)
  expect((await post({ ...values, level: 5 })).ok()).toBe(false)
  await page.goto('/skills?skill=' + competencyId + '&min=3')
  await expect(page.getByRole('columnheader', { name: 'Pessoa ' + suffix })).toBeVisible()
  await add({
    entity: 'employee',
    id: employeeId,
    active: false,
    teamId,
    name: 'Pessoa ' + suffix,
    email,
    upn: email,
    role: 'Consultor',
  })
  await page.reload()
  await expect(page.getByText('Nenhum resultado para esta seleção.')).toBeVisible()
})
test('formulário de criação e edição de equipe', async ({ page }) => {
  test.skip(process.env.E2E_WRITE !== 'true', 'Exige uma base descartável.')
  await page.goto('/admin?entity=team')
  const name = 'Validação ' + Date.now()
  await page.getByRole('button', { name: 'Cadastrar', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox', { name: 'Nome' }).fill(name)
  await dialog.getByRole('combobox', { name: 'Departamento' }).selectOption({ index: 1 })
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await page.getByRole('button', { name: new RegExp(name) }).click()
  await dialog.getByRole('checkbox').uncheck()
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByRole('button', { name: new RegExp(name + '.*Inativo') })).toBeVisible()
})
