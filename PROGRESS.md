# SkillRoute • ponto de retomada

Atualizado em 14 de dezembro de 2026. Versão 0.6.0. A referência de escopo é PRODUCT_REQUIREMENTS.md. O projeto começou com um README de uma linha. **Autenticação e RBAC individual estão fora do escopo atual.** Sem deployment público.

## Entregue na versão 0.6.0

A retomada preservou os bancos e concluiu três etapas. Os dois primeiros pontos de retorno estão nos commits `29dd75a` e `1f53750`. A evolução da matriz, das certificações e do assistente está detalhada abaixo. O [README](README.md) reúne a operação local e os testes.

- [Importação de avaliações](docs/screenshots/import-start.png) por CSV e XLSX na demonstração, inclusive seleção de aba. Aceita uma pessoa por coluna ou uma avaliação por linha. Há dois modelos para baixar, [mapeamento](docs/screenshots/import-columns.png), [revisão com relatório](docs/screenshots/import-review.png) e [layout móvel](docs/screenshots/import-mobile.png). Corrigido o acesso por teclado à tabela com rolagem.
- O padrão cria avaliações ausentes. Atualizações exigem escolha e confirmação explícitas. Registros novos ou modificados aguardam validação. Células vazias preservam a nota anterior. Zero tem significado próprio. Conflitos bloqueiam o lote. Repetições idênticas e notas de mesmo valor não geram revisões.
- Controle de concorrência, inclusão e atualização em lote, revisão por nota, atividades por origem e um snapshot por transação. Nenhuma mudança de schema após a migração 0004. A base real segue exclusivamente em leitura HTTP. Os arquivos e as capturas do Git usam dados fictícios.

### Validação local da versão 0.6.0

- Build de produção via WebAssembly para o Prisma e Next.js no host, PostgreSQL 17 no Docker, TypeScript, Prettier, 31 testes unitários e npm audit sem vulnerabilidades reportadas.
- Playwright com 62 cenários em seis execuções. 21 gerais, 11 de escrita em base descartável, seis de leitura, sete no laboratório de atendimento, 16 de acessibilidade automática e um de volume e concorrência. Os testes incluem reimportação do XLSX completo da demonstração sem mudanças, escolha da segunda aba, fórmulas, macros, relatório, rejeição de prévia obsoleta, bloqueio de escrita e histórico.
- Na base descartável, a primeira implementação levou 15,5 s para atualizar 1.000 notas. Após agrupar comandos, o ensaio local registrou 72 ms para prévia e 441 ms para gravar. Tempos de execuções isoladas em ambiente compartilhado. Não representam metas de produção. Em duas confirmações concorrentes de 40 notas, uma foi aceita e a outra recebeu HTTP 409. Verificação SQL dos testes identificou 1.043 revisões e 1.043 eventos das origens Matriz CSV e Matriz XLSX. Todas as revisões preservaram as observações e evidências anteriores.
- A demonstração principal permanece com 1.610 avaliações. O diretório privado tem oito pessoas, 29 vínculos, zero avaliações e zero credenciais. Nenhuma importação de notas nos dois bancos. A rota de importação devolveu 403 no privado. Conferência de tema, vínculos e ausência de requisições externas repetida no navegador.

### Limites desta etapa

A importação de notas exige pessoas e competências já cadastradas. Ainda falta conferir casos reais de colunas e grafias com uma amostra anonimizada. São aceitos XLSX simples com valores, sem fórmulas na aba selecionada, e CSV UTF-8 sem campos multilinha. Até 2 MB de arquivo, 2 MB de JSON convertido e 5.000 notas por lote. A transação tem limite de 60 s. Os demais limites estão em [SECURITY.md](SECURITY.md). Não realize importação de planilhas corporativas no banco de demonstração.

## Entregue na versão 0.5.0

- [Editor na célula](docs/screenshots/matrix-edit-1440.png) com F2, salvamento explícito, preservação de evidências e cancelamento por Esc. As setas pulam grupos e os saltos percorrem as linhas virtualizadas. A interface se adapta à [tela móvel](docs/screenshots/matrix-edit-390.png).
- [Escolha do fabricante](docs/screenshots/assistant-choice.png) no assistente, verificação de requisitos desconhecidos, troca de fabricante com preservação de produto quando possível e recorte das lacunas por produto e atividade.
- Consulta inversa de marcas por técnico no diretório com acesso ao perfil e ao catálogo. O servidor consulta os registros ativos na mesma transação de leitura. A linguagem continua baseada em regras e um nome ambíguo exige esclarecimento.

### Validação local da versão 0.5.0

Build otimizado, TypeScript, Prettier e 26 testes unitários passaram. A auditoria npm não reportou vulnerabilidades. Em Chromium, 19 casos gerais, nove de escrita isolada, cinco de leitura, sete de diretório fictício e 15 verificações com axe, incluindo o editor e as sugestões móveis. As oito consultas inversas privadas coincidem com o cadastro. O navegador confirmou os dois temas e o escopo sem chamadas externas. Nenhuma gravação foi feita na equipe real.

## Entregue na versão 0.4.0

- [Gestão de vínculos](docs/screenshots/assignments.png) na demonstração. Edição por pessoa e CSV de cadastros existentes com modelo, [revisão](docs/screenshots/assignments-review.png), confirmação de remoções, detecção de concorrência, histórico e transação. Os seis fabricantes de infraestrutura ficam fora da seleção. Atribuições não geram notas.
- A CLI do diretório compara a entrada com a base e informa diferenças. Continua aditiva. A escolha do painel de atendimento agora independe da existência do primeiro vínculo.
- [Certificações](docs/screenshots/credentials.png) com validação, vigência pelo calendário de Brasília, filtros, indicadores, edição protegida por versão e arquivamento. Evidência textual. As buscas só aceitam certificações vigentes e validadas. [Modo escuro](docs/screenshots/credentials-dark.png) e [móvel](docs/screenshots/credentials-mobile.png).
- [Atividades](docs/screenshots/activity.png) paginadas com filtros, histórico do perfil, exportação CSV e XLSX de matrizes, certificações, cobertura e lacunas. As telas de leitura ocultam os campos internos das credenciais e o e-mail. O diretório privado não expõe UPN.
- Melhorias de contraste, semântica da matriz e indexação para filtros e prévias. O código da versão anterior foi recuperado após a interrupção e o build e os testes foram repetidos.

## Validação local da versão 0.4.0

- Nova base descartável com quatro migrações e seed, build otimizado, TypeScript estrito, Prettier, 23 testes unitários e auditoria npm sem vulnerabilidades reportadas. Em PostgreSQL foram exercitados conflitos, atualização, remoção, validação e consulta de histórico. O banco privado foi apenas consultado na retomada. Os 29 vínculos conferem com o CSV. Testado em duas paletas, sem solicitações externas pela página e com recusa de edição por HTTP.
- Chromium em cinco execuções por modo. 17 cenários gerais, nove de escrita em base descartável, cinco de leitura e seis do laboratório fictício. 14 verificações automáticas com axe em páginas selecionadas. Os testes não substituem revisão manual com leitor de tela. Conferência das duas planilhas geradas com leitor independente, incluindo cabeçalhos congelados, recorte e ausência de fórmulas.
- Medianas locais de cinco execuções após aquecimento em memória. Prévia de 1.000 pessoas e 3.000 vínculos em 4,1 ms, projeção de 50.000 avaliações em 7,9 ms e filtro em 5,5 ms. Os tempos variam com o ambiente. Banco, rede, navegador e concorrência não fazem parte dessa medição.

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
| Fundação | Next.js App Router, TypeScript strict, PostgreSQL 17, Prisma 7, quatro migrations, seed sem sobrescrita e restrições de integridade |
| Visual | Marca, Inter local, temas claro, escuro e sistema, navegação recolhível, paleta Ctrl/Cmd + K, busca, estados de carregamento e erro, diálogos e drawer |
| Administração | Cadastro, edição e inativação de departamentos, equipes, pessoas, catálogo hierárquico, tipos, competências, metas e credenciais |
| Matriz | Tabela virtualizada, árvore expansível, mapa de calor, busca, filtros combináveis, URL compartilhável, preferências locais, CSV e Excel, edição pelo drawer e histórico de avaliações |
| Diretório e produtos | Cards e listas, perfil, comparação de duas a quatro pessoas, consulta por fabricante, produto, módulo, alias e competência |
| Contato | Rascunho contextual, cópia de UPN e texto, URL do Teams validada pelo código, bloqueio de demonstração |
| Busca | Consulta determinística de competências elegíveis, contexto curto, correspondências parciais e ausência de cobertura. Contrato de function calling para provedor opcional |
| Análises | Painel, barras, distribuição, metas, evolução, lacunas e candidatos assistidos. Grafo por produto e atividade com zoom, seleção e minimapa |
| Governança | Revisões, atividades, credenciais, gestão de vínculos, importação de notas, exportação CSV e Excel e bloqueio de gravação no servidor em leitura |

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

## Validação local da versão 0.3.0

- Comparação dos oito cadastros e de todos os vínculos com o arquivo local. Reaplicação sem novas pessoas ou vínculos. Conferência direta no navegador dos dois temas, perfil, logo, 29 células marcadas e única pendência. Nenhuma requisição externa da página durante a conferência. Sem captura da base privada.
- Em transação descartada no laboratório, o PostgreSQL rejeitou vínculos duplicados, marca fora de escopo e produto em lugar de fabricante. Conferência byte a byte dos dois novos PNGs com os ZIPs.

- TypeScript estrito, formatação, build otimizado do Next.js sem avisos de compilação e 17 testes unitários. A auditoria npm não apontou vulnerabilidades.
- Playwright em Chromium, 29 cenários em quatro execuções por modo. Seis validam o diretório fictício em duas paletas e nas larguras de 390 e 1440 px, incluindo busca, exportação e grafo. Os 14 cenários gerais incluem 10 rotas a 390, 820, 1280 e 1920 px, navegação, aparência, histórico de preferência, CSV, assistente e mapas. Os seis cenários de escrita usam base descartável com as três migrations. Os três de leitura verificam bloqueio HTTP 403, visibilidade dos registros e sigilo das observações.
- Verificação visual e automatizada das duas paletas, caminhos originais, bytes servidos, ausência de filtros e transparência. Conferidos também dois perfis, troca do sistema, abas e armazenamento indisponível. O teste de captura espera a decodificação dos logos visíveis.
- Atualização da base local com backup prévio, execução repetida da extensão sem duplicação e carga em base nova. Testados os vínculos de logo e produto, rejeição de caminho inválido, nível zero, conflito de atualização, recálculo e paginação sem repetição. As escritas de teste não atingiram a demonstração principal.
- Banco PostgreSQL local em Docker. O build desta etapa foi executado com Node no host. O contêiner web da versão anterior foi parado. A imagem web atual precisa ser reconstruída e validada antes do uso via Compose. A versão anterior já havia passado por backup e restauração.

## Em andamento e pontos de atenção

1. Antes de um piloto, priorizar políticas de acesso, segregação de manutenção, TLS, restrição de rede, retenção, restauração agendada e testes de carga. Qualquer processo que acesse o diretório pode ler nomes e vínculos ativos. Manter no loopback. Usar dados fictícios em qualquer teste compartilhado.
2. O vocabulário da busca é limitado e perguntas pouco usuais podem exigir reformulação. O suporte a pares diferentes por produto é do interpretador local. Filtros de pessoa são seletores. Validar documentação e fluxo de Teams com UPN autorizado, provedor de IA real somente após aprovação.
3. O uso de cores originais reduz o contraste de algumas marcas. O nome textual segue visível. O Figma inicial ainda não espelha esta versão. Revisar acessibilidade com leitor de tela, formulários móveis e desempenho do mapa com muitas pessoas.
4. Detalhar o grafo, ampliar relatórios e paginar a API principal. A lista de atividades já é paginada, mas em leitura ainda reconstrói a projeção ativa. Fazer testes adicionais com tecnologias assistivas e grandes matrizes.

## Ainda não iniciado

Importação em lote de outros cadastros pela interface, anexos de credenciais, exportação PDF, trilhas de aprendizagem, streaming e feedback de conversa, homologação corporativa. Autenticação, Active Directory e RBAC individual ficam para uma decisão futura.

## Retomada

1. Conferir `docker compose ps` e iniciar o banco com `docker compose up -d --wait db` se necessário. Preservar o volume. Para o diretório local, usar `npm run cyber -- start` em 3200. Se o serviço VPN estiver instalado, verificar `systemctl --user status skillroute-vpn` em vez de iniciar um segundo processo. Se faltar o build, seguir o [README](README.md). A demonstração editável usa `npm run dev` em 3000. No clone novo, o arquivo privado precisa ser fornecido separadamente. A amostra de teste usa 3210.
2. Confirmar o responsável pela Riverbed e quais produtos, módulos e atividades detalhar para os fabricantes ainda sem catálogo específico. Registrar níveis apenas com informação autorizada e metas após validação.
3. Avançar na compatibilidade da importação e planejar a paginação da projeção principal. Usar bases fictícias para testar restauração e concorrência. Conferir espaço livre antes de novas imagens Docker ou novos bancos descartáveis. Não remover o volume de dados. Consulte [ROADMAP.md](ROADMAP.md).

## 14 de dezembro de 2026
Proxy opcional para uma origem privada com diretório local somente leitura. Dois testes passaram com backend simulado via node --test tests/vpn.test.mjs. Validação na VPN real pendente.

### Fotos no diretório privado

Migração 0005 aplicada localmente com backup prévio do diretório. Importação pelo nome completo e segunda execução sem alterações. Conferidas as oito associações com os arquivos do ZIP e preservados os 29 vínculos. A demonstração e o laboratório não fornecem imagens privadas. Sem dados pessoais ou capturas da equipe no Git.

Build, TypeScript, 34 testes unitários, 8 cenários Playwright de diretório e fotos no laboratório. Conferência local do painel, pessoas, perfil, matriz, grafo e fallback em claro e escuro, a 390 e 1440 px. Bloqueado também o cache do otimizador de imagens entre instâncias. Para outra instalação, seguir [Fotos dos técnicos](README.md#fotos-dos-técnicos).

### Acesso por IP privado e porta

Serviço opcional de usuário para Linux, HTTPS com certificado de cliente e faixa DHCP inclusiva. O acesso diário usa o endereço do servidor na porta 3200 pela VPN. O roteiro de instalação, renovação e revogação está no [README](README.md#consulta-pela-vpn-sem-túnel-ssh).

Cinco testes de VPN passaram em loopback, incluindo os limites da faixa, mudança de IP, certificado ausente ou divergente, bloqueio de escrita e validação da origem. Unidade verificada com systemd-analyze --user verify. Ensaio isolado com Next, PostgreSQL, Chromium e PFX temporário, endereços simulados em loopback e verificação separada da cadeia TLS com Node. Não houve abertura da rede externa. Ainda é necessário instalar no servidor de destino e validar no Windows, na VPN real e após reiniciar o host. Sem alteração nas demais funcionalidades pendentes.

### Atalho da busca global

O cabeçalho exibe Ctrl K no Windows e Linux e ⌘ K em dispositivos Apple, conforme a plataforma informada pelo navegador. O tratamento do teclado foi preservado. TypeScript e quatro testes Playwright passaram, incluindo as três plataformas simuladas no Chromium e os temas claro e escuro.

## Atualizador do diretório

scripts/update.sh atualiza main por avanço direto, preserva o build anterior, verifica o dump e testa o serviço. bash tests/update.sh passou com Git real e npm, Docker e systemd simulados, incluindo falhas de backup, build, partida e migração. node --test tests/vpn.test.mjs passou nos cinco testes. Pendente validação no servidor Ubuntu real.
