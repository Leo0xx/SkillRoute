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

## Ponto da versão 0.3.0

O atendimento por fabricante está disponível em consulta local, com importação aditiva de CSV pelo terminal. A lista de infraestrutura está fora dos alertas do diretório. O laboratório fictício permite reproduzir os fluxos de ponta a ponta. O catálogo, as avaliações e as metas de cada atividade dependem de validação da empresa.

1. Confirmar a atribuição pendente e detalhar o catálogo de cibersegurança. Definir identificadores estáveis antes de ampliar a importação para pessoas homônimas ou renomeadas.
2. Implementar conciliação com a base, prévia de alterações e revisão de remoções com histórico. Ampliar a cobertura dos testes de consultas ambíguas, acessibilidade e carga.
3. Completar credenciais, histórico, relatórios e trilhas. Preservar o isolamento da manutenção e revisar proteção de dados antes de um piloto interno.

## Ponto da versão 0.4.0

A demonstração tem edição individual e coletiva de vínculos com revisão de remoções. O diretório privado continua aditivo pela CLI. Certificações, histórico por pessoa, exportação XLSX e verificações automatizadas de acessibilidade já têm fluxos executáveis. O teste de volume atual mede algoritmos em memória.

1. Refinar consultas ambíguas e a experiência de edição da matriz. Validar cenários de navegação por teclado.
2. Ampliar a migração de matrizes para CSV e XLSX, com mapeamento, prévia e confirmação por avaliação. O importador atual é restrito a vínculos.
3. Validar o catálogo e as metas com a equipe. Preparar paginação, revisão por leitor de tela, testes de carga ponta a ponta e operação interna. Manter relatórios avançados e trilhas no backlog.

## Ponto da versão 0.5.0

A edição junto à célula, navegação por teclado, sugestões por fabricante e consulta inversa de atendimento já funcionam localmente. O próximo fluxo de governança é trazer avaliações existentes de planilhas com identificação explícita, conflito e histórico. Continuam em aberto o catálogo validado, acessibilidade manual, volume em PostgreSQL e preparação para a rede interna.

## Ponto da versão 0.6.0

O fluxo de avaliações recebe matrizes e tabelas CSV/XLSX vinculadas a cadastros ativos. Valida dados, oferece opções para notas existentes, exporta relatório e registra histórico. A migração completa de outros cadastros continua pendente.

1. Validar uma amostra anonimizada da matriz legada e o catálogo oficial. Planejar o mapeamento de nomes e colunas específicas e a importação de pessoas, equipes, produtos, competências e credenciais.
2. Medir e limitar a projeção da API principal com bases maiores. Revisar consultas de histórico em leitura e navegação assistiva em dispositivos reais.
3. Ampliar relatórios, filtros por período, impressão e trilhas após consolidar a matriz e o assistente. Preservar o diretório real em leitura até revisão de segurança.
