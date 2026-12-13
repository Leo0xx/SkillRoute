# SkillRoute • arquitetura

Uma empresa, um monólito modular. Aplicação local em Next.js App Router e TypeScript strict, PostgreSQL 17 via Prisma e adaptador pg. O navegador não acessa o banco. Sem login, contas, perfis artificiais ou RBAC individual.

1. Componentes React usam URLs para navegação e filtros. Tema e preferências de exibição pertencem ao navegador.
2. Route Handlers expõem o catálogo e métricas, consultam recomendações e autorizam mutações conforme o modo do processo. Validação Zod antes de gravar. O servidor define origem, timestamps e histórico.
3. Repositório Prisma monta uma projeção de consulta para o porte da demonstração, sem N+1. Uma alteração recarrega essa projeção. Para catálogos maiores, paginar no servidor antes do piloto.
4. Funções puras compartilhadas calculam cobertura e elegibilidade. A busca conversacional chama o motor no servidor. Nenhuma decisão depende de um LLM.
5. Integrações isoladas. Teams só prepara uma mensagem. Sem Graph, telemetria de produto ou IA externa por padrão.

## Sequência de entrega
Primeiro o modelo e o vocabulário visual, depois o caminho completo de cadastro, busca, avaliação e contato. Em seguida assistente, análise e governança. A infraestrutura privada exige revisão antes de qualquer piloto. Identidades e autorização por pessoa ficarão em uma camada separada do cadastro de colaboradores.

## Organização física

- src/app contém a shell de navegação, tema e rotas HTTP. Uma rota catch-all lida com deep links e o histórico do navegador. A página é cliente por causa do estado compartilhado entre visões interativas.
- src/features concentra os componentes por tarefa. src/components/shared.tsx contém contratos de navegação, seleção, diálogos e componentes comuns. React Flow é carregado só ao abrir o grafo.
- src/domain contém a projeção do catálogo, elegibilidade, cobertura, busca e construtor de URL. src/server contém a persistência, políticas HTTP, validação das gravações, recomendação e o adaptador opcional de IA.
- Prisma acessa o PostgreSQL com pool de cinco conexões por processo. O GET /api/data monta a projeção em transação de leitura repetível. GET /api/history?id= retorna revisões sob demanda. POST /api/data recebe comandos discriminados por entidade. POST /api/assistant valida uma pergunta e o contexto imediato.
- A interface usa CSS com variáveis e SVG próprios para as visualizações simples. Dependências específicas resolvem acessibilidade dos modais, virtualização e grafo. O lockfile fixa as dependências e o override de effect mantém a linha 3 corrigida. Reavaliar o override e a revisão do engine WebAssembly ao atualizar Prisma.

## Evolução na versão 0.2.0

A projeção operacional indexa pessoas, tipos e avaliações por chave antes de montar as linhas. Em leitura, o servidor aplica essa projeção antes de enviar os dados. O histórico usa páginas de 20 revisões em ordem decrescente de ID. Quando houver mais, passar o valor de `X-Next-Cursor` no parâmetro `before` da próxima consulta. Novos registros na primeira página não deslocam as páginas antigas.

Os parâmetros `columns`, `group` e `axis` descrevem a seleção e as vistas da matriz em links compartilhados. A seleção das pessoas vale também para o CSV. O nível zero permanece distinto da ausência de avaliação. O editor rápido persiste alterações pela mesma transação do painel detalhado. O assistente aceita filtros estruturados opcionais em `scope`, aplicados pelo servidor local.

## Diretório de atendimento na versão 0.3.0

O banco local de demonstração, o laboratório e o diretório autorizado usam o mesmo schema em bases separadas. O comando em scripts/cyber.mjs seleciona o destino local e o modo de execução. A carga via prisma/roster.ts reaproveita prisma/taxonomy.ts e o manifesto de marcas. O cadastro de pessoas não cria contas.

A projeção em src/domain/project.ts exclui do cálculo os descendentes de raízes fora do escopo e os vínculos de pessoas inativas. O catálogo permanece completo. Desde a versão 0.4, scripts/cyber.mjs define DIRECTORY_MODE=true. Esse sinal, independente da quantidade de vínculos, abre o painel, o grafo, a matriz, a cobertura e as lacunas na visão de atendimento. A demonstração mantém o foco em competências mesmo após a primeira atribuição. O assistente separa contatos por fabricante dos resultados avaliados.

## Gestão e histórico na versão 0.4

POST /api/assignments recebe uma seleção individual ou um CSV de vínculos. O servidor indexa nomes e aliases, calcula a diferença sobre o estado ativo e devolve um resumo SHA-256 do plano, catálogo e tipo de entrada. Na confirmação repete o cálculo em transação serializável. Diferenças devolvem HTTP 409. Remoções exigem aceite explícito. O cliente recarrega a projeção após o commit.

GET /api/activity retorna até 20 itens e o cursor next. Passe esse valor em before para continuar. Os parâmetros person, entity e source filtram os eventos. Em leitura uma transação de leitura repetível delimita os recursos ativos, com custo de reconstruir a projeção. A página inicial usa apenas os eventos recentes. A consulta paginada não altera os eventos anteriores.

O navegador gera XLSX sob demanda com write-excel-file/browser e os mesmos valores do CSV. Isso evita outro caminho de acesso ao banco. O custo de memória e o tamanho do arquivo dependem da seleção. A avaliação de carga em memória é reproduzível com npm run benchmark.

## Pesquisa e navegação na versão 0.5

O assistente consulta o núcleo em leitura repetível para obter um conjunto coerente antes de aplicar os filtros. A consulta inversa de vínculos ocorre no servidor local. As sugestões são perguntas textuais e passam pelo mesmo interpretador, descrito em AI_ARCHITECTURE.md.

A tabela mantém a chave da célula por competência e pessoa. Nos saltos longos, a virtualização monta a faixa de destino antes de restaurar o foco. O editor Radix Popover ancora no botão existente, exige confirmação e usa o mesmo POST de avaliação e controle de concorrência do painel lateral.

## Importação de avaliações na versão 0.6

O fluxo em /skills?view=import carrega o leitor de planilhas sob demanda. O navegador lê CSV ou seleciona a aba XLSX com fflate e DOMParser. Normaliza a matriz ou tabela para uma lista de linha, colaborador, competência e nível. Só essa lista, o formato e a política de atualização vão para POST /api/import. O relatório de conferência é gerado localmente.

A API aplica a política de escrita, valida a estrutura e consulta o núcleo em transação serializável. A prévia inclui uma decisão por célula preenchida. A confirmação recalcula o lote e o resumo SHA-256, incluindo as versões e os prazos das competências. HTTP 409 indica necessidade de revisar a base. O resumo não é credencial. O servidor sempre decide as mudanças e força status pendente.

Na confirmação, Prisma agrupa atualizações por nível e prazo e retorna os valores efetivamente salvos. A criação das revisões e dos eventos também ocorre em lote. A transação fecha com um snapshot. Os comandos de atualização individual mantêm a mesma fórmula de prazo e descrição de evento. O tempo máximo da transação de importação é de 60 segundos.
