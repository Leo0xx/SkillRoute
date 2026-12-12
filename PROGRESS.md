# SkillRoute • ponto de retomada

Atualizado em 12 de dezembro de 2026. Primeira entrega vertical, versão 0.1.0. A referência de escopo é PRODUCT_REQUIREMENTS.md. O projeto começou com um README de uma linha. **Autenticação e RBAC individual estão fora do escopo atual.** Sem deployment público.

## Implementado

| Área | Estado desta entrega |
| --- | --- |
| Fundação | Next.js App Router, TypeScript strict, PostgreSQL 17, Prisma 7, migration inicial, seed sem sobrescrita e restrições de integridade |
| Visual | Marca, Inter local, temas claro, escuro e sistema, navegação recolhível, paleta Ctrl/Cmd + K, busca, estados de carregamento e erro, diálogos e drawer |
| Administração | Cadastro, edição e inativação de departamentos, equipes, pessoas, catálogo hierárquico, tipos, competências, metas e credenciais |
| Matriz | Tabela virtualizada, árvore expansível, mapa de calor, busca, filtros combináveis, URL compartilhável, preferências locais, CSV, edição pelo drawer e histórico de avaliações |
| Diretório e produtos | Cards e listas, perfil, comparação de duas a quatro pessoas, consulta por fabricante, produto, módulo, alias e competência |
| Contato | Rascunho contextual, cópia de UPN e texto, URL do Teams validada pelo código, bloqueio de demonstração |
| Busca | Consulta determinística de competências elegíveis, contexto curto, correspondências parciais e ausência de cobertura. Contrato de function calling para provedor opcional |
| Análises | Painel, barras, distribuição, metas, evolução, lacunas e candidatos assistidos. Grafo por produto e atividade com zoom, seleção e minimapa |
| Governança | Revisões, atividades, credenciais, exportação CSV e bloqueio de gravação no servidor em leitura |

## Decisões e limitações

- Aplicação single-tenant sem conta fictícia. Desenvolvimento administrativo só no loopback com dados de demonstração. Read-only por padrão. A manutenção restrita depende de segregação de infraestrutura.
- Catálogo unificado em árvore e avaliações únicas por pessoa e competência. O cálculo de cobertura considera somente metas obrigatórias e pessoas ativas com nível 3 ou 4, validação vigente e meta atingida. Períodos históricos anteriores à carga são ilustrativos. Nenhum resultado de recomendação é gerado pelo seed fora das avaliações.
- CSS com tokens, Radix para sobreposições, SVG para gráficos e React Flow para o grafo. [Figma](https://www.figma.com/design/rbj01eCALW7CggZKZx1Hsv?node-id=3-2) tem amostras de biblioteca e fluxo navegável em oito quadros. O plano aceitou apenas um modo por coleção, por isso há duas coleções.
- A API entrega uma projeção integral para a escala da demonstração. O filtro interativo usa essa projeção no cliente. A recomendação e as mutações passam pelo servidor. Sem sincronização ao vivo entre abas. Recarregar para receber alterações de outra sessão.
- O mecanismo nativo do Prisma recebeu HTTP 403 neste ambiente. A alternativa WebAssembly oficial da mesma revisão aplicou o SQL e registrou a migração em _prisma_migrations. O Docker usa o output standalone e uma CA temporária de build quando o proxy exige.
- Não houve envio de mensagens nem conexão com provedor de IA ou tenant real. A consulta à documentação da Microsoft não pôde ser concluída aqui. Ver INTEGRATIONS.md e AI_ARCHITECTURE.md.
- O escopo é incremental. Os requisitos das fases 0 a 5 ainda não estão integralmente cobertos, em especial acessibilidade auditada, performance em volume e governança.

## Validação local

- TypeScript strict, build de produção e sete testes unitários. Auditoria npm sem vulnerabilidades reportadas após atualização indireta de effect.
- Playwright em Chromium. Quatro larguras com dez rotas cada, sem overflow horizontal da página. Testes de navegação, tema, paleta, catálogo, grafo, filtros, árvore, pessoa, contato, conversa, pergunta subsequente e ausência de cobertura.
- Em banco descartável, cadastro hierárquico pela API, rejeição de nível inválido e conflito, edição e inativação de equipe pela UI, gravação de avaliação, persistência após reload, revisão e recálculo da métrica. Em processo separado, POST de mutação recusado com 403 em leitura.
- Build Docker local, consulta com HTTP 200 na instância de leitura, backup e restauração em outra base com 1.610 avaliações. Capturas em [docs/screenshots](docs/screenshots). Não foram feitos testes de carga, de penetração ou de integração real com ferramentas corporativas.

## Próximas prioridades

1. Fechar as lacunas da matriz. Implementar seletor de colunas, alternância de eixos do heatmap, agrupamento recolhível na tabela e edição inline. Revisar acessibilidade com leitor de tela e aumentar a cobertura móvel de formulários.
2. Evoluir a interpretação de demandas com várias atividades e produtos, filtros por equipe e certificação, esclarecimento de ambiguidades e homologação controlada do provedor. Medir custo e latência. Validar Teams com UPN autorizado e documentação oficial disponível.
3. Reduzir a projeção de leitura, paginar dados e histórico, enriquecer o grafo, o histórico individual, as visualizações de cobertura e o inventário no Figma.
4. Implementar importação guiada CSV/XLSX com preview, validações e transações, exportação XLSX, relatórios e trilhas de aprendizagem. Completar ciclo de vida das credenciais.
5. Revisar SECURITY.md e DEPLOYMENT.md antes de uso interno. Falta aprovar rede, TLS, backups agendados, retenção, acesso de manutenção e controles de produção.

Para retomar, executar o README, revisar o estado do banco e selecionar um item desta lista. Não apagar o volume de dados para testar.
