# SkillRoute • ponto de retomada

Atualizado em 13 de dezembro de 2026. Versão 0.3.0. A referência de escopo é PRODUCT_REQUIREMENTS.md. O projeto começou com um README de uma linha. **Autenticação e RBAC individual estão fora do escopo atual.** Sem deployment público.

## Entregue na versão 0.3.0

- Arista Networks e Gigamon no catálogo com os PNG originais. “Arista Network” e “Arista” são aliases. Agora há 27 fabricantes e 28 arquivos de marca.
- Diretório de cibersegurança em banco local separado da demonstração. Oito técnicos, 29 vínculos e 20 dos 21 fabricantes em escopo com técnico indicado. Riverbed é o único ainda sem atribuição. As seis marcas de infraestrutura continuam pesquisáveis sem técnicos, alertas ou metas de cobertura no diretório.
- Painel, consulta por fabricante, busca global e de pessoas, perfil, comparação, grafo, [matriz de vínculos](docs/screenshots/directory-matrix.png), CSV da seleção e lacunas de atendimento. Os indicadores de atendimento permitem consultar a equipe antes das primeiras avaliações.
- Consulta local por fabricante, validação de termos de produto e resposta específica para infraestrutura. Corrigida a consulta “Veeam está sem técnico?”, que retornava a lista geral. O vínculo não concede nível. Sem avaliações, o assistente informa a ausência de comprovação para POC e outras atividades.
- Importador CSV local aditivo e transacional, com prévia dos totais. Os nomes e vínculos autorizados ficam fora do Git. O laboratório possui oito pessoas fictícias e 27 vínculos para testes e capturas. Consulte o [painel claro](docs/screenshots/directory-light.png), [escuro](docs/screenshots/directory-dark.png) e [móvel](docs/screenshots/directory-mobile.png).

## Base entregue na versão 0.2.0

- Catálogo com os 26 PNG e WebP fornecidos para 25 fabricantes. Todos os arquivos do segundo ZIP foram preservados byte a byte. Lenovo e ExaGrid incluídos. Proofpoint alterna entre os dois originais. Só Parallels recebe fundo branco no tema escuro. Sem recoloração em qualquer tema. [Claro](docs/screenshots/vendors-light.png) e [escuro](docs/screenshots/vendors-dark.png).
- Tema detectado antes da primeira renderização e gravado por perfil do navegador. A opção Sistema é dinâmica. Sem sincronização de preferência entre dispositivos. Com armazenamento bloqueado a preferência dura até recarregar.
- Vínculo da marca em Cadastros com prévia, herança pelos descendentes e atalho para o primeiro produto. O exemplo mantém 23 produtos e 1.610 avaliações. Os 14 fabricantes adicionais não receberam produtos ou competências inventadas.
- [Matriz](docs/screenshots/skills-1280.png) com colunas selecionáveis, agrupamento por fabricante ou produto, recolhimento, edição rápida em formulário acima da grade e [três opções de mapa](docs/screenshots/map-vendors.png). Visualização de revisões em páginas de 20. A lista de pessoas pode incluir uma pessoa ainda sem nota.
- Assistente local com requisitos separados por produto, indicação de lacunas individuais e divisão quando a equipe cobre a demanda em conjunto. Seletores de equipe, departamento e certificação vigente.
- Menos varreduras na montagem da matriz. O servidor remove inativos e seus descendentes em leitura e restringe o acesso às revisões.

## Implementado

| Área | Estado desta entrega |
| --- | --- |
| Fundação | Next.js App Router, TypeScript strict, PostgreSQL 17, Prisma 7, três migrations, seed sem sobrescrita e restrições de integridade |
| Visual | Marca, Inter local, temas claro, escuro e sistema, navegação recolhível, paleta Ctrl/Cmd + K, busca, estados de carregamento e erro, diálogos e drawer |
| Administração | Cadastro, edição e inativação de departamentos, equipes, pessoas, catálogo hierárquico, tipos, competências, metas e credenciais |
| Matriz | Tabela virtualizada, árvore expansível, mapa de calor, busca, filtros combináveis, URL compartilhável, preferências locais, CSV, edição pelo drawer e histórico de avaliações |
| Diretório e produtos | Cards e listas, perfil, comparação de duas a quatro pessoas, consulta por fabricante, produto, módulo, alias e competência |
| Contato | Rascunho contextual, cópia de UPN e texto, URL do Teams validada pelo código, bloqueio de demonstração |
| Busca | Consulta determinística de competências elegíveis, contexto curto, correspondências parciais e ausência de cobertura. Contrato de function calling para provedor opcional |
| Análises | Painel, barras, distribuição, metas, evolução, lacunas e candidatos assistidos. Grafo por produto e atividade com zoom, seleção e minimapa |
| Governança | Revisões, atividades, credenciais, exportação CSV e bloqueio de gravação no servidor em leitura |

## Decisões e limitações

- A autorização para dados reais abrange apenas nomes e fabricantes atendidos. Não foram inferidos e-mail, UPN, nível, certificação ou aptidão. O cargo técnico e o agrupamento de equipe são genéricos. As imagens e os testes versionados usam dados fictícios. A base de demonstração original continua com suas avaliações, inclusive as de infraestrutura.
- Manter o diretório autorizado exclusivamente no loopback, em leitura, sem Teams e sem IA externa. Mesmo com bancos distintos, operadores locais podem consultar os dados. Sem gestão de acesso, não compartilhar a porta. A importação atual usa nome completo e exige revisão para homônimos e mudanças de nome.

- Aplicação single-tenant sem conta fictícia. Desenvolvimento administrativo só no loopback com dados de demonstração. Read-only por padrão. A manutenção restrita depende de segregação de infraestrutura.
- Catálogo unificado em árvore e avaliações únicas por pessoa e competência. O cálculo de cobertura considera somente metas obrigatórias e pessoas ativas com nível 3 ou 4, validação vigente e meta atingida. Períodos históricos anteriores à carga são ilustrativos. Nenhum resultado de recomendação é gerado pelo seed fora das avaliações.
- CSS com tokens, Radix para sobreposições, SVG para gráficos e React Flow para o grafo. [Figma](https://www.figma.com/design/rbj01eCALW7CggZKZx1Hsv?node-id=3-2) tem amostras de biblioteca e fluxo navegável em oito quadros. O plano aceitou apenas um modo por coleção, por isso há duas coleções.
- A API de consulta ainda entrega todos os registros operacionais ativos de uma vez. A administração local recebe também os inativos. O filtro interativo usa essa projeção no cliente. A recomendação e as mutações passam pelo servidor. Apenas o tema sincroniza ao vivo entre abas. Recarregar para receber alterações de outra sessão.
- O mecanismo nativo do Prisma recebeu HTTP 403 neste ambiente. A alternativa WebAssembly oficial da mesma revisão aplicou o SQL e registrou a migração em _prisma_migrations. O Docker usa o output standalone e uma CA temporária de build quando o proxy exige.
- Não houve envio de mensagens nem conexão com provedor de IA ou tenant real. A consulta à documentação da Microsoft não pôde ser concluída aqui. Ver INTEGRATIONS.md e AI_ARCHITECTURE.md.
- O escopo é incremental. Os requisitos das fases 0 a 5 ainda não estão integralmente cobertos, em especial acessibilidade auditada, performance em volume e governança.

## Validação local

- Comparação dos oito cadastros e de todos os vínculos com o arquivo local. Reaplicação sem novas pessoas ou vínculos. Conferência direta no navegador dos dois temas, perfil, logo, 29 células marcadas e única pendência. Nenhuma requisição externa da página durante a conferência. Sem captura da base privada.
- Em transação descartada no laboratório, o PostgreSQL rejeitou vínculos duplicados, marca fora de escopo e produto em lugar de fabricante. Conferência byte a byte dos dois novos PNGs com os ZIPs.

- TypeScript estrito, formatação, build otimizado do Next.js sem avisos de compilação e 17 testes unitários. A auditoria npm não apontou vulnerabilidades.
- Playwright em Chromium, 29 cenários em quatro execuções por modo. Seis validam o diretório fictício em duas paletas e nas larguras de 390 e 1440 px, incluindo busca, exportação e grafo. Os 14 cenários gerais incluem 10 rotas a 390, 820, 1280 e 1920 px, navegação, aparência, histórico de preferência, CSV, assistente e mapas. Os seis cenários de escrita usam base descartável com as três migrations. Os três de leitura verificam bloqueio HTTP 403, visibilidade dos registros e sigilo das observações.
- Verificação visual e automatizada das duas paletas, caminhos originais, bytes servidos, ausência de filtros e transparência. Conferidos também dois perfis, troca do sistema, abas e armazenamento indisponível. O teste de captura espera a decodificação dos logos visíveis.
- Atualização da base local com backup prévio, execução repetida da extensão sem duplicação e carga em base nova. Testados os vínculos de logo e produto, rejeição de caminho inválido, nível zero, conflito de atualização, recálculo e paginação sem repetição. As escritas de teste não atingiram a demonstração principal.
- Banco PostgreSQL local em Docker. O build desta etapa foi executado com Node no host. O contêiner web da versão anterior foi parado. A imagem web atual precisa ser reconstruída e validada antes do uso via Compose. A versão anterior já havia passado por backup e restauração.

## Em andamento e pontos de atenção

1. Antes de um piloto, priorizar políticas de acesso, segregação de manutenção, TLS, restrição de rede, retenção, restauração agendada e testes de carga. O diretório continua expondo contatos dos ativos na rede onde for executado. Manter no loopback. Usar dados fictícios em qualquer teste compartilhado.
2. Na busca, termos desconhecidos junto de um fabricante conhecido ainda podem gerar resultados amplos. O suporte a pares diferentes por produto é do interpretador local. Filtros de pessoa são seletores. Validar documentação e fluxo de Teams com UPN autorizado, provedor de IA real somente após aprovação.
3. O uso de cores originais reduz o contraste de algumas marcas. O nome textual segue visível. O Figma inicial ainda não espelha esta versão. Revisar acessibilidade com leitor de tela, formulários móveis e desempenho do mapa com muitas pessoas.
4. Completar o ciclo de vida das credenciais, detalhamento do grafo, relatórios, histórico individual e paginação principal da API. O editor rápido fica acima da tabela. Edição diretamente dentro de cada célula continua pendente.

## Ainda não iniciado

Importação guiada de CSV/XLSX pela interface, exportação XLSX e PDF, trilhas de aprendizagem, streaming e feedback de conversa, homologação corporativa. Autenticação, Active Directory e RBAC individual ficam para uma decisão futura.

## Retomada

1. Conferir `docker compose ps` e iniciar o banco com `docker compose up -d --wait db` se necessário. Preservar o volume. Para o diretório já carregado, usar `npm run cyber -- start` em 3200. Se faltar o build, seguir o [README](README.md). A demonstração editável usa `npm run dev` em 3000. No clone novo, o arquivo privado precisa ser fornecido separadamente. A amostra de teste usa 3210.
2. Confirmar o responsável pela Riverbed e quais produtos, módulos e atividades detalhar para os fabricantes ainda sem catálogo específico. Registrar níveis apenas com informação autorizada e metas após validação.
3. Evoluir a prévia para mostrar diferenças com o banco, tratar conflitos e planejar remoções auditáveis antes da edição de vínculos. Priorizar minimização dos dados, testes de acessibilidade e volume. Consulte [ROADMAP.md](ROADMAP.md).
