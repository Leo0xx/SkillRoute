# Plano incremental

0. Arquitetura, ERD, tokens, biblioteca de componentes e navegação.
1. PostgreSQL, migrações, seed e fluxo cadastro → matriz → especialista → Teams.
2. Consulta local determinística, contexto, ausência e ambiguidade. Provedor opcional somente após autorização.
3. Análises, comparação, grafo, evolução e detalhamento.
4. Governança, validações, credenciais, importações, relatórios e desenvolvimento.
5. Homologação para infraestrutura privada, restauração, segurança, acessibilidade e carga.

Identidade, autenticação, RBAC individual, calendário e gestão de demandas ficam fora do escopo atual. Consulte PROGRESS.md para o recorte já validado.

## Ponto da versão 0.2.0

As fases 0 a 4 têm entregas parciais. Esta etapa cobre aparência, marcas, agrupamentos e edição rápida, demandas compostas locais, filtros, histórico paginado de avaliações e redução dos dados em leitura. A próxima sequência sugerida é corrigir ambiguidades da busca, validar acessibilidade e volume, completar credenciais e iniciar a importação com prévia transacional. Os critérios pendentes antes da fase 5 estão em SECURITY.md e PROGRESS.md.
