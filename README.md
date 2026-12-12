# SkillRoute

Aplicação interna em português para encontrar pessoas com competências técnicas validadas, comparar requisitos e preparar uma conversa no Microsoft Teams. Versão 0.2.0, com dados fictícios e sem autenticação ou RBAC individual.

![Visão geral do SkillRoute](docs/screenshots/overview-1920.png)

## Executar localmente

Pré-requisitos de referência são Node.js 24, npm 11, Docker com Compose v2 e uma shell Bash. Execute na raiz do projeto. Para criar um .env novo de demonstração, o comando abaixo gera uma senha local aleatória sem exibi-la. Se já existe um .env, confira a configuração antes de prosseguir.

```bash
npm ci
if [ ! -e .env ]; then
  umask 077
  sed "s/SUBSTITUA/$(openssl rand -hex 18)/g; s/APP_MODE=read-only/APP_MODE=development/" .env.example > .env
fi
docker compose up -d --wait db
npm run db:setup
npm run dev
```

Acesse [http://127.0.0.1:3000](http://127.0.0.1:3000). Use exatamente a origem de APP_BASE_URL. O PostgreSQL local fica em 127.0.0.1 na porta 5439. O seed só roda em desenvolvimento demonstrativo e preserva bases já preenchidas.

Caso a rede bloqueie binaries.prisma.sh, use `npm run db:setup:wasm` no lugar de `npm run db:setup` em Linux. Ele usa a mesma revisão do engine Prisma via WebAssembly. Nesse ambiente, para gerar o cliente durante o build sem tentar baixar o mecanismo nativo, use `PRISMA_SCHEMA_ENGINE_BINARY=/bin/false npm run build`. Não use esse ajuste com migrate deploy nativo.

## Atualizar uma demonstração da versão 0.1.0

Faça backup conforme [DEPLOYMENT.md](DEPLOYMENT.md). Pare o servidor web, mantenha o banco ativo e use a mesma base local de demonstração. Confira APP_MODE=development e DEMO_DATA=true.

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run db:vendors
npm run dev
```

Com o mecanismo WebAssembly, substitua os dois comandos `npx prisma` por `PRISMA_SCHEMA_ENGINE_BINARY=/bin/false npx prisma generate` e `node prisma/deploy-wasm.mjs`. A extensão do exemplo associa as imagens locais e inclui fabricantes ausentes, sem recriar os produtos ou as notas. O script é exclusivo para a carga fictícia. A migration sozinha adiciona o campo opcional de logo.

A primeira visita lê a preferência que o navegador informa e grava Claro ou Escuro neste perfil. Para acompanhar mudanças do dispositivo, selecione Sistema. Veja o catálogo [claro](docs/screenshots/vendors-light.png) e [escuro](docs/screenshots/vendors-dark.png).

## Experimentar o fluxo

1. Abra Skills Matrix e filtre por SentinelOne, AI Security, Apresentação técnica e nível mínimo Autônomo. Em Filtros, selecione Validada.
2. Abra uma célula para consultar o histórico, alterar o nível ou acessar o perfil. No modo de árvore, expanda o produto.
3. Prepare o contato pelo Teams e edite a mensagem. Para os endereços fictícios a abertura é desabilitada.
4. Na visão geral, pergunte “Quem pode apresentar SentinelOne AI Security?” e depois “E quem poderia fazer uma POC?”. Teste “Implementação de Delinea EPM” para o caso sem cobertura.
5. Em Cadastros, crie fabricantes, produtos, módulos, atividades e colaboradores. Cadastre a competência vinculando item e tipo. Registre a avaliação na matriz. Use Ctrl + K ou Cmd + K para navegar.
6. Em Produtos, abra um fabricante sem produtos e use Cadastrar primeiro produto. Para escolher ou remover um logo, edite o fabricante em Cadastros.
7. Em Skills Matrix, escolha as pessoas em Colunas, mude o agrupamento, abra o [mapa por fabricante](docs/screenshots/map-vendors.png) e clique nas células. Em Tabela, Edição rápida troca o nível ou a validação sem reescrever as evidências.
8. No assistente, experimente “POC de SentinelOne AI Security e demonstração de AI SIEM”. Em Filtros da consulta, selecione equipe ou certificação vigente e envie uma nova pergunta.

## Verificação

```bash
npm run typecheck
npm test
npm run build
# Com o servidor local ativo em outro terminal
npx playwright install chromium
npm run test:e2e
```

O Playwright também aceita o Chromium do sistema e a variável CHROMIUM. O comando padrão não grava dados. Use TEST_URL para outra origem. O teste de escrita requer E2E_WRITE=true, modo de desenvolvimento e **base descartável recém-semeada**. Para o teste de recusa de gravação, use E2E_READONLY=true com a instância em leitura. CAPTURE=true registra imagens em docs/screenshots.

## Referências

- [Estado, validação e próximos passos](PROGRESS.md) · [Roadmap](ROADMAP.md) · [Requisitos](PRODUCT_REQUIREMENTS.md)
- [Arquitetura](ARCHITECTURE.md) · [Dados e ERD](DATABASE.md) · [Assistente](AI_ARCHITECTURE.md) · [Integrações](INTEGRATIONS.md)
- [Sistema visual](DESIGN_SYSTEM.md) · [Figma](https://www.figma.com/design/rbj01eCALW7CggZKZx1Hsv?node-id=3-2) · [Capturas](docs/screenshots)
- [Segurança](SECURITY.md) · [Operação e containers](DEPLOYMENT.md) · [Manutenção do código](AGENTS.md)
