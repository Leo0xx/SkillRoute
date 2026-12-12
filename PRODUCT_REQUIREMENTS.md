# SkillRoute — Internal Skills Intelligence & Demand Routing Platform

## 1. Instruções ao agente de desenvolvimento

Atue como um time sênior de desenvolvimento de software, assumindo as responsabilidades de:

- Software Architect;
- Senior Full Stack Engineer;
- Senior UI/UX Designer;
- Product Designer;
- Database Architect;
- AI Engineer;
- Application Security Engineer;
- QA Engineer;
- DevOps Engineer.

Seu objetivo é projetar, desenvolver, testar e documentar uma aplicação web corporativa completa, funcional, moderna, intuitiva, segura e de fácil manutenção, denominada provisoriamente **SkillRoute**.

Não desenvolva somente um protótipo visual. O objetivo é construir uma aplicação real, com frontend, backend, banco de dados, regras de negócio, persistência de informações e funcionalidades operacionais.

Antes de iniciar:

1. Leia integralmente este documento.
2. Analise as imagens de referência fornecidas.
3. Inspecione o ambiente de desenvolvimento e o repositório existente.
4. Identifique as ferramentas MCP disponíveis, especialmente o Figma MCP.
5. Defina a arquitetura da aplicação.
6. Projete o modelo de dados.
7. Estabeleça um design system consistente.
8. Organize o desenvolvimento em fases.
9. Inicie a implementação efetiva.
10. Execute testes e valide visualmente as funcionalidades desenvolvidas.

Não se limite a apresentar um planejamento. Após definir a arquitetura e as etapas necessárias, inicie o desenvolvimento da aplicação.

Quando houver decisões técnicas que não estejam explicitamente definidas neste documento, utilize boas práticas de engenharia de software, priorizando simplicidade, segurança, manutenção e experiência do usuário.

Documente essas decisões.

---

# 2. Contexto do projeto

## 2.1. Problema atual

Uma empresa distribuidora de soluções de tecnologia possui equipes de pré-vendas responsáveis por diferentes fabricantes, produtos, módulos e especialidades técnicas.

Entre as atividades dessas equipes estão:

- Apresentações comerciais;
- Apresentações técnicas;
- Demonstrações de produtos;
- Provas de conceito (POCs);
- Implementações;
- Análises de termos de referência;
- Dimensionamentos;
- Licenciamento;
- Troubleshooting;
- Integrações;
- Consultorias;
- Treinamentos;
- Suporte técnico.

Atualmente, existe dificuldade no direcionamento correto dessas demandas.

Em determinados casos, solicitações são encaminhadas para colaboradores que não possuem o conhecimento necessário para executar a atividade.

Exemplos:

- Agendar uma apresentação técnica de SentinelOne AI Security com um analista que possui conhecimento apenas em EDR/XDR;
- Solicitar uma análise de termo de referência para um profissional que não possui experiência nessa atividade;
- Direcionar uma POC de determinado produto para um analista que conhece seus conceitos, mas não consegue conduzir uma prova de conceito de forma autônoma;
- Não saber quais colaboradores possuem conhecimento em determinado fabricante;
- Depender excessivamente de um único especialista;
- Não possuir visibilidade sobre lacunas de conhecimento da equipe.

Anteriormente, foi criada uma matriz de polivalência em Excel para auxiliar nesse processo.

Entretanto, a utilização de planilhas tornou a experiência pouco intuitiva, dificultou a atualização das informações e reduziu a adesão dos colaboradores.

## 2.2. Solução proposta

Desenvolver uma plataforma web interna que transforme a matriz de polivalência tradicional em uma ferramenta moderna de inteligência de competências e direcionamento de demandas.

A aplicação deverá permitir:

- Mapear as competências técnicas dos colaboradores;
- Visualizar competências de diferentes formas;
- Pesquisar especialistas;
- Filtrar por fabricante, produto, módulo e atividade;
- Identificar profissionais aptos a executar determinada demanda;
- Identificar lacunas de conhecimento;
- Visualizar riscos de concentração de conhecimento;
- Facilitar a atualização da matriz;
- Auxiliar gestores na tomada de decisões;
- Consultar informações utilizando linguagem natural por meio de um chatbot;
- Entrar em contato diretamente com os profissionais pelo Microsoft Teams.

O principal fluxo operacional deverá ser:

**Identificar uma demanda → Encontrar a competência necessária → Localizar os profissionais capacitados → Selecionar um profissional → Entrar em contato pelo Microsoft Teams.**

Esse fluxo representa o núcleo da aplicação.

As demais funcionalidades devem complementar esse objetivo.

---

# 3. Escopo e restrições do projeto

## 3.1. Aplicação exclusivamente interna

O SkillRoute será uma aplicação corporativa de uso interno.

Não existe, neste momento, intenção de comercialização, distribuição externa, monetização ou transformação em um serviço SaaS.

A aplicação atenderá uma única empresa, podendo possuir diversos departamentos, equipes, gestores e colaboradores.

Utilize arquitetura single-tenant.

Não implemente:

- Multi-tenancy;
- Cadastro de múltiplas organizações;
- Cadastro público de usuários;
- Landing pages comerciais;
- Planos de assinatura;
- Sistemas de pagamento;
- Faturamento;
- White-label;
- Onboarding de clientes externos;
- Funcionalidades de marketing;
- Recursos destinados exclusivamente à comercialização.

A arquitetura deverá permitir evolução futura, mas não introduza complexidades que não sejam necessárias para resolver o problema atual.

## 3.2. Infraestrutura privada

A aplicação será disponibilizada em infraestrutura privada.

O acesso deverá ocorrer exclusivamente por meio:

- Da rede corporativa;
- Da VPN corporativa;
- De outros mecanismos internos autorizados pela equipe de TI.

Não considere a exposição pública da aplicação à internet como requisito.

Prepare a aplicação para execução em um servidor interno, máquina virtual ou ambiente de containers.

O banco de dados não deverá ser diretamente acessível pelos usuários da aplicação.

A arquitetura deverá permitir o uso de:

- DNS interno;
- Reverse proxy;
- Certificados TLS corporativos;
- Firewall;
- Segmentação de rede;
- Backups internos.

A aplicação deverá funcionar sem depender de serviços externos, com exceção de integrações opcionais e devidamente configuradas, como um provedor de inteligência artificial.

## 3.3. Autenticação — fora do escopo inicial

Não implemente autenticação de usuários nesta primeira etapa.

Não desenvolva:

- Tela de login;
- Tela de cadastro;
- Recuperação de senha;
- Gerenciamento de senhas;
- SSO;
- OAuth;
- OpenID Connect;
- SAML;
- Integração com Microsoft Entra ID;
- Integração com Active Directory;
- Autenticação LDAP;
- Autenticação LDAPS;
- MFA;
- Sincronização de identidades.

A empresa utiliza possivelmente Active Directory on-premises, mas sua estrutura de identidade ainda será estudada internamente.

Portanto, não assuma que Microsoft Entra ID esteja disponível ou seja o mecanismo de autenticação escolhido.

Prepare a arquitetura para permitir a implementação futura de:

- Active Directory on-premises;
- LDAP/LDAPS;
- Microsoft Entra ID;
- Autenticação integrada ao ambiente corporativo;
- Outros provedores de identidade;
- RBAC baseado em identidades autenticadas.

Separe o cadastro de colaboradores das futuras contas de acesso à aplicação.

Um colaborador cadastrado na matriz de competências não deve, necessariamente, representar uma conta autenticável.

Não vincule as regras de negócio diretamente a um provedor de identidade específico.

## 3.4. Comportamento sem autenticação

Durante o desenvolvimento local, todas as funcionalidades administrativas poderão ser testadas utilizando dados fictícios.

Não implemente seletores de usuário, perfis simulados ou verificações exclusivamente no frontend como substitutos de autenticação real.

Até que a autenticação seja implementada:

- Não será possível identificar com confiança quem está acessando a aplicação;
- Não será possível aplicar RBAC individual;
- Não será possível atribuir alterações a um funcionário específico com segurança;
- Não será possível manter históricos privados de conversas associados a uma identidade corporativa;
- Não será possível garantir que determinadas páginas sejam acessadas apenas por gestores.

Prepare a aplicação com modos de operação configuráveis:

### Development Mode

Ambiente local, utilizando dados fictícios, com funcionalidades de consulta e administração habilitadas.

### Internal Read-Only Mode

Modo recomendado para um piloto na rede corporativa antes da implementação da autenticação.

Permite:

- Consultar informações;
- Pesquisar competências;
- Visualizar dashboards;
- Utilizar o chatbot, quando autorizado;
- Gerar links para o Microsoft Teams;
- Navegar pelas visualizações disponíveis.

Operações de alteração deverão ser bloqueadas também no backend.

### Restricted Maintenance

Permita que responsáveis pela manutenção atualizem os registros por meio de ferramentas administrativas locais ou interfaces restritas por controles de infraestrutura aprovados pela equipe de TI.

Não exponha endpoints administrativos anônimos para toda a rede corporativa por padrão.

A disponibilidade na rede interna ou VPN não deve ser considerada um substituto para autenticação e autorização.

Não utilize informações reais dos colaboradores em ambientes demonstrativos sem aprovação da empresa.

---

# 4. Público-alvo

A aplicação atenderá principalmente três grupos.

## 4.1. Equipe comercial

Necessidades:

- Encontrar profissionais capacitados;
- Entender quem pode atender determinada demanda;
- Pesquisar fabricantes e produtos;
- Utilizar o chatbot;
- Solicitar auxílio técnico;
- Entrar em contato pelo Teams.

A experiência deverá ser extremamente simples, inclusive para usuários sem conhecimento técnico aprofundado.

## 4.2. Equipe de pré-vendas

Necessidades:

- Consultar competências;
- Visualizar especialidades de outros analistas;
- Encontrar profissionais para apoio técnico;
- Consultar informações sobre produtos;
- Visualizar certificações;
- Identificar possibilidades de desenvolvimento.

Após a implementação futura da autenticação, os analistas poderão atualizar suas próprias competências conforme permissões estabelecidas.

## 4.3. Gestores

Necessidades:

- Visualizar a capacidade técnica da equipe;
- Identificar lacunas de conhecimento;
- Identificar dependência de especialistas;
- Direcionar treinamentos;
- Acompanhar evolução das competências;
- Gerenciar fabricantes, produtos e colaboradores;
- Validar competências;
- Gerar relatórios.

As experiências poderão ser visualmente diferenciadas, mas a restrição efetiva de acesso por perfil será implementada somente quando existir autenticação.

---

# 5. Identidade visual e experiência do usuário

## 5.1. Direção artística

A interface deverá possuir um visual premium, moderno, sofisticado, minimalista e altamente intuitivo.

A experiência deverá ser inspirada em aplicações modernas do macOS e plataformas corporativas contemporâneas.

Utilize como referências:

- Apple macOS;
- Apple Human Interface Guidelines;
- Linear;
- Raycast;
- Notion;
- Vercel;
- SentinelOne Singularity Platform;
- Microsoft Fluent Design;
- Dashboards administrativos e financeiros premium.

Analise cuidadosamente as quatro imagens fornecidas junto a este prompt.

Extraia delas os seguintes conceitos:

### Referência 1 — HRdream

- Organização de informações sobre colaboradores;
- Sidebar simples;
- Cards compactos;
- Dashboard de fácil compreensão;
- Hierarquia visual clara;
- Light Mode elegante.

### Referências 2 e 3 — SentinelOne

- Dark Mode corporativo;
- Sidebar categorizada;
- Navegação hierárquica;
- Densidade de informações;
- Painéis laterais;
- Indicadores de status;
- Gráficos integrados à interface;
- Aparência de plataforma tecnológica consolidada.

### Referência 4 — Dashboard financeiro ACRU

- Layout modular;
- Cards de diferentes tamanhos;
- Aproveitamento eficiente do espaço;
- Gráficos visualmente sofisticados;
- Hierarquia tipográfica;
- Indicadores numéricos;
- Visual minimalista;
- Organização semelhante a um Bento Grid.

Combine essas referências em uma identidade visual própria.

Não copie diretamente nenhuma das interfaces.

A aplicação deve transmitir:

- Inteligência;
- Organização;
- Tecnologia;
- Sofisticação;
- Eficiência;
- Confiabilidade;
- Facilidade de uso.

O resultado não deve parecer um sistema administrativo legado, um projeto acadêmico ou um dashboard genérico gerado por inteligência artificial.

## 5.2. Design inspirado no macOS

Utilize:

- Superfícies visualmente suaves;
- Cantos arredondados;
- Bordas discretas;
- Sombras sutis;
- Hierarquia tipográfica bem definida;
- Espaçamento consistente;
- Transparências pontuais;
- Backdrop blur;
- Menus contextuais modernos;
- Command Palette;
- Painéis laterais;
- Animações naturais;
- Tooltips;
- Microinterações;
- Transições suaves;
- Avatares;
- Skeleton loading;
- Toast notifications.

Explore conceitos de glassmorphism e materiais translúcidos inspirados no macOS, mas de forma moderada.

Utilize transparência principalmente em:

- Menus flutuantes;
- Command Palette;
- Barra superior;
- Overlays;
- Seletores;
- Popovers.

Não aplique transparência excessiva em tabelas, textos, gráficos ou informações críticas.

A legibilidade é mais importante que efeitos visuais.

## 5.3. Tipografia

Utilize uma combinação de:

- Inter;
- Geist;
- System UI;
- Fontes nativas do sistema operacional, quando disponíveis.

Exemplo de font stack:

```css
font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
```

Defina uma hierarquia tipográfica consistente para:

- Títulos;
- Subtítulos;
- Indicadores numéricos;
- Textos;
- Labels;
- Metadados;
- Tabelas;
- Legendas;
- Tooltips.

Não utilize fontes pequenas demais para informações importantes.

## 5.4. Light Mode

Paleta inicial sugerida:

| Elemento | Cor |
|---|---|
| Background principal | #F5F5F7 |
| Sidebar | #FAFAFC |
| Cards | #FFFFFF |
| Superfície secundária | #F0F0F3 |
| Texto principal | #18181B |
| Texto secundário | #71717A |
| Bordas | #E4E4E7 |
| Accent color | #6366F1 |
| Accent hover | #4F46E5 |
| Success | #16A34A |
| Warning | #D97706 |
| Danger | #DC2626 |

O Light Mode deverá possuir aparência limpa, confortável e sofisticada.

Evite superfícies completamente brancas sem separação visual.

## 5.5. Dark Mode

Paleta inicial sugerida:

| Elemento | Cor |
|---|---|
| Background principal | #101114 |
| Sidebar | #15161A |
| Cards | #1B1D22 |
| Superfície elevada | #23252B |
| Texto principal | #F4F4F5 |
| Texto secundário | #A1A1AA |
| Bordas | #2C2E35 |
| Accent color | #818CF8 |
| Accent hover | #6366F1 |
| Success | #4ADE80 |
| Warning | #FBBF24 |
| Danger | #F87171 |

O Dark Mode deverá ser projetado individualmente.

Não implemente apenas uma inversão das cores do Light Mode.

Priorize tons neutros, grafite e cinza escuro, com detalhes em índigo ou roxo.

## 5.6. Alternância de temas

Disponibilize:

- Light;
- Dark;
- System.

A opção System deverá acompanhar as preferências do sistema operacional.

Persista a preferência localmente no navegador.

Evite flash de tema incorreto durante o carregamento inicial.

Garanta compatibilidade de todos os componentes e gráficos com ambos os temas.

## 5.7. Design tokens

Centralize em tokens:

- Cores;
- Tipografia;
- Border radius;
- Espaçamento;
- Sombras;
- Estados de interação;
- Duração de animações;
- Breakpoints;
- Cores de gráficos;
- Cores semânticas.

Utilize CSS variables para facilitar manutenção e alterações de tema.

## 5.8. Identidade da aplicação

Nome provisório: **SkillRoute**.

Crie um logotipo minimalista que represente conceitos como:

- Conhecimento;
- Conexões;
- Rotas;
- Especialidades;
- Redes;
- Direcionamento.

O nome e o logotipo devem ser facilmente substituíveis futuramente, inclusive pela identidade visual da empresa.

Não invista tempo em branding comercial ou materiais de marketing.

---

# 6. Utilização do Figma MCP

O ambiente de desenvolvimento poderá possuir integração com o Figma através do Model Context Protocol (MCP).

Utilize o Figma MCP sempre que suas capacidades estiverem disponíveis e forem úteis ao desenvolvimento.

Antes de utilizar a integração:

- Identifique as ferramentas disponíveis;
- Leia suas instruções;
- Verifique permissões;
- Identifique se é possível criar arquivos, editar componentes ou apenas consultar designs;
- Verifique os recursos de leitura de contexto visual;
- Respeite os limites do ambiente conectado.

Caso seja possível criar ou editar arquivos no Figma:

1. Crie um design system para SkillRoute.
2. Defina estilos e variáveis.
3. Configure Light Mode e Dark Mode.
4. Crie componentes reutilizáveis.
5. Utilize Auto Layout.
6. Crie variantes.
7. Projete as principais interfaces.
8. Defina interações e fluxos.
9. Utilize o contexto estruturado do design para implementar o código.

Estrutura sugerida:

```text
00 — Foundations
01 — Design Tokens
02 — Components
03 — Dashboard
04 — Skills Matrix
05 — Product Explorer
06 — People Directory
07 — AI Assistant
08 — Knowledge Graph
09 — Analytics
10 — Administration
11 — Responsive Layouts
12 — User Flows
```

Componentes a serem projetados:

- Buttons;
- Inputs;
- Selects;
- Search bars;
- Dropdown menus;
- Dialogs;
- Cards;
- Sidebar;
- Header;
- Breadcrumbs;
- Data tables;
- Badges;
- Avatars;
- Tooltips;
- Drawers;
- Chart cards;
- Skill indicators;
- Chat messages;
- Analyst recommendation cards;
- Graph nodes.

Crie os componentes com estados:

- Default;
- Hover;
- Focus;
- Active;
- Selected;
- Disabled;
- Loading;
- Error.

Não utilize o Figma exclusivamente para gerar imagens estáticas das telas.

O objetivo é manter consistência entre o design e os componentes reais da aplicação.

Caso o MCP esteja indisponível, não interrompa o desenvolvimento.

Implemente o design system diretamente no código e documente a limitação.

---

# 7. Arquitetura tecnológica

Utilize uma stack moderna, consolidada e de fácil manutenção.

Stack preferencial:

| Camada | Tecnologia |
|---|---|
| Frontend | Next.js com App Router |
| Linguagem | TypeScript |
| Biblioteca de interface | React |
| Estilização | Tailwind CSS |
| Componentes | shadcn/ui e Radix UI |
| Ícones | Lucide React |
| Animações | Motion |
| Gráficos | Recharts |
| Diagramas interativos | React Flow |
| Layout de grafos | Dagre ou ELK |
| Tabelas | TanStack Table |
| Virtualização | TanStack Virtual |
| Estado local | Zustand, quando necessário |
| Formulários | React Hook Form |
| Validação | Zod |
| Backend | Next.js Server e Route Handlers |
| Banco de dados | PostgreSQL |
| ORM | Prisma |
| IA | Provider abstraction |
| Testes unitários | Vitest |
| Testes E2E | Playwright |
| Containerização | Docker |
| Orquestração local | Docker Compose |
| Versionamento | Git |

Consulte a documentação oficial das tecnologias e utilize versões estáveis e compatíveis.

Não introduza dependências apenas porque estão disponíveis.

## 7.1. Padrão arquitetural

Utilize um monólito modular.

Mantenha frontend e backend no mesmo projeto inicialmente.

Separe responsabilidades entre:

- Interface;
- Componentes reutilizáveis;
- Serviços;
- Regras de negócio;
- Repositórios;
- Acesso ao banco de dados;
- Integrações;
- Validações;
- Analytics;
- Recommendation Engine;
- AI Assistant.

Não utilize microsserviços, Kubernetes, filas distribuídas ou arquiteturas complexas sem necessidade comprovada.

## 7.2. Arquitetura conceitual

```text
Usuários
    │
Rede Corporativa / VPN
    │
Reverse Proxy / TLS
    │
SkillRoute Web Application
    │
    ├── Interface React
    ├── Backend Next.js
    ├── Business Logic
    ├── Analytics Engine
    ├── Recommendation Engine
    ├── AI Assistant
    └── Teams Deep Link Generator
            │
            ├── PostgreSQL interno
            └── Provedor de IA autorizado (opcional)
```

O provedor de IA não deverá ser necessário para que a aplicação funcione.

Todas as consultas tradicionais, filtros, gráficos e funcionalidades de pesquisa devem funcionar independentemente da IA.

---

# 8. Estrutura de navegação

Crie uma sidebar lateral recolhível.

Inspire-se na organização da SentinelOne, combinada com o minimalismo do macOS e do Linear.

Estrutura sugerida:

```text
SkillRoute

WORKSPACE
  Overview
  AI Assistant

EXPLORE
  Skills Matrix
  Product Explorer
  People Directory
  Knowledge Graph

INSIGHTS
  Product Coverage
  Skill Gap Analysis
  Certifications
  Reports

DEVELOPMENT
  Learning Paths

ADMINISTRATION
  People & Teams
  Vendors & Products
  Competencies
  Skill Validation
  Import & Export
  Activity Logs
  Integrations
  Settings
```

Módulos futuros opcionais:

```text
OPERATIONS
  Demand Management
  Availability
  Workload Analytics
```

Não apresente páginas incompletas como funcionalidades disponíveis.

Módulos ainda não implementados poderão ser ocultados da navegação.

## 8.1. Sidebar

A sidebar deverá possuir:

- Logotipo;
- Nome da aplicação;
- Categorias;
- Ícones;
- Indicador da página ativa;
- Botão de recolhimento;
- Tooltips no modo compacto;
- Controle de tema;
- Configurações;
- Informações da versão.

Não exiba um avatar de usuário autenticado enquanto não houver autenticação.

## 8.2. Header

O header deverá possuir:

- Breadcrumbs;
- Busca global;
- Command Palette;
- Controle de tema;
- Ações contextuais;
- Indicador do ambiente, quando necessário.

## 8.3. Command Palette

Implemente uma Command Palette acessível por:

- Ctrl + K no Windows;
- Cmd + K no macOS.

Permita pesquisar:

- Pessoas;
- Fabricantes;
- Produtos;
- Módulos;
- Competências;
- Certificações;
- Páginas;
- Ações rápidas.

Exemplo:

```text
Pesquisar no SkillRoute...

> SentinelOne
> AI Security
> Leonardo
> Encontrar especialista
> Skills Matrix
> Alternar tema
```

A pesquisa deverá ser rápida, tolerante a pequenas variações de nomes e apresentar resultados agrupados por categoria.

---

# 9. Dashboard / Overview

O dashboard será a página inicial da aplicação.

Deverá fornecer uma visão consolidada da capacidade técnica da organização.

Utilize um layout inspirado em Bento Grid, com cards de diferentes tamanhos e hierarquia visual.

Evite apresentar dezenas de cards idênticos.

## 9.1. Cabeçalho

Título sugerido:

**Visão geral de competências**

Descrição:

“Explore o conhecimento da sua equipe, encontre especialistas e direcione demandas com mais eficiência.”

Inclua um campo de acesso rápido ao chatbot:

“Qual especialista você está procurando?”

Ao enviar uma pergunta, direcione o usuário ao AI Assistant mantendo o contexto informado.

## 9.2. Indicadores principais

Crie cards de KPI para:

- Colaboradores ativos;
- Fabricantes cadastrados;
- Produtos e módulos;
- Competências mapeadas;
- Competências validadas;
- Cobertura técnica;
- Competências críticas;
- Produtos sem cobertura.

Cada indicador deverá possuir:

- Valor;
- Label;
- Ícone;
- Tooltip explicativo;
- Ação de drill-down;
- Tendência histórica, quando existirem dados suficientes.

Não invente percentuais de evolução.

## 9.3. Cobertura por fabricante

Utilize um gráfico de barras horizontais.

Exemplo demonstrativo:

```text
SentinelOne       ███████████████████  92%
Picus Security    ████████████████     78%
Delinea           █████████████        65%
Cato Networks     ███████████          55%
Nutanix           ███████████████      75%
Veeam             █████████████████    85%
```

Os valores reais deverão ser calculados a partir do banco de dados.

Ao clicar em uma barra, navegue para os detalhes do fabricante.

## 9.4. Distribuição de conhecimento

Crie um Donut Chart apresentando:

- Sem conhecimento;
- Básico;
- Assistido;
- Autônomo;
- Especialista.

Apresente competências não avaliadas separadamente.

Exiba a quantidade total de avaliações no centro do gráfico.

## 9.5. Heatmap de cobertura

Crie um mapa de calor relacionando:

- Produtos;
- Tipos de competência;
- Quantidade de profissionais capacitados.

Exemplo:

| Produto | Apresentação | Demo | POC | Implementação |
|---|---:|---:|---:|---:|
| SentinelOne EDR | 8 | 7 | 5 | 4 |
| SentinelOne AI SIEM | 5 | 4 | 2 | 1 |
| SentinelOne AI Security | 3 | 2 | 1 | 0 |
| Picus SCV | 4 | 4 | 3 | 2 |
| Delinea EPM | 2 | 1 | 0 | 0 |

Exemplo fictício.

A intensidade da cor deverá refletir a cobertura em relação à meta.

Ao clicar em uma célula, apresente os colaboradores e os níveis correspondentes.

## 9.6. Produtos e competências críticas

Crie um card destacando:

- Competências sem profissionais autônomos;
- Produtos com apenas um especialista;
- Avaliações desatualizadas;
- Competências pendentes de validação;
- Produtos com baixa cobertura.

Exemplo:

**Delinea EPM — Implementação**

Nenhum profissional autônomo validado.

**SentinelOne AI Security — POC**

Apenas um profissional autônomo validado.

Cada alerta deverá possuir um link para investigação dos detalhes.

## 9.7. Evolução histórica

Utilize um Line Chart para apresentar:

- Evolução da cobertura técnica;
- Evolução das competências validadas;
- Evolução das competências críticas.

Filtros:

- 30 dias;
- 90 dias;
- 6 meses;
- 12 meses;
- Período personalizado.

Utilize snapshots históricos reais ou registros de alterações.

Não simule tendências em ambientes reais.

## 9.8. Atividades recentes

Apresente eventos como:

- Competência cadastrada;
- Avaliação atualizada;
- Competência validada;
- Novo colaborador;
- Novo produto;
- Certificação cadastrada;
- Importação concluída.

Sem autenticação, identifique corretamente a origem da alteração, sem atribuí-la a um usuário cuja identidade não foi verificada.

---

# 10. Modelo de conhecimento

Não trate o conhecimento de um fabricante ou produto como uma única nota.

Um profissional pode ser especialista em demonstrações de determinado produto e possuir apenas conhecimento básico em sua implementação.

A estrutura deverá ser granular.

Hierarquia conceitual:

```text
Departamento
  └── Equipe

Fabricante
  └── Produto
      └── Módulo / Subproduto
          └── Competência
              └── Avaliação do colaborador
```

Exemplo:

```text
SentinelOne
 └── Singularity Platform
     ├── Endpoint Security — EDR/XDR
     │   ├── Apresentação técnica
     │   ├── Demonstração
     │   ├── POC
     │   └── Implementação
     │
     ├── AI SIEM
     │   ├── Apresentação técnica
     │   ├── Demonstração
     │   ├── POC
     │   └── Integrações
     │
     ├── Identity Security
     ├── Cloud Security
     └── AI Security
```

A hierarquia deverá permitir diferentes profundidades conforme o fabricante.

Não obrigue todos os produtos a possuírem módulos.

Permita competências associadas diretamente a fabricantes, produtos, módulos ou áreas gerais de conhecimento.

## 10.1. Tipos de competência

Cadastre inicialmente:

- Conhecimento conceitual;
- Apresentação comercial;
- Apresentação técnica;
- Demonstração;
- Prova de conceito;
- Implementação;
- Troubleshooting;
- Suporte técnico;
- Análise de termo de referência;
- Dimensionamento;
- Licenciamento;
- Arquitetura de soluções;
- Integrações;
- Elaboração de proposta técnica;
- Treinamento;
- Consultoria.

Permita criar novos tipos sem alterar o código-fonte.

## 10.2. Competências independentes de fabricante

A estrutura deverá suportar conhecimentos como:

- Redes;
- Linux;
- Windows;
- Active Directory;
- Virtualização;
- Cloud Computing;
- Segurança da informação;
- Inteligência artificial;
- Programação;
- APIs;
- Containers;
- Comunicação;
- Gestão de projetos.

## 10.3. Níveis de conhecimento

Utilize cinco níveis iniciais.

| Nível | Nome | Definição |
|---|---|---|
| 0 | Sem conhecimento | Não possui conhecimento suficiente para a atividade |
| 1 | Básico | Compreende conceitos fundamentais |
| 2 | Assistido | Consegue executar com auxílio de outro profissional |
| 3 | Autônomo | Consegue executar de forma independente |
| 4 | Especialista | Executa demandas complexas e capacita outros profissionais |

Uma competência sem avaliação não deverá ser considerada automaticamente nível 0.

Utilize o estado separado:

**Não avaliado.**

Exemplo de cores semânticas:

| Estado | Cor |
|---|---|
| Não avaliado | Cinza neutro |
| Nível 0 | Cinza escuro |
| Nível 1 | Âmbar |
| Nível 2 | Azul |
| Nível 3 | Verde |
| Nível 4 | Roxo |

Combine cores, labels, números e ícones.

Não dependa exclusivamente das cores para comunicar informações.

## 10.4. Avaliações

Cada avaliação deverá possuir:

- Colaborador;
- Competência;
- Nível;
- Status;
- Data da avaliação;
- Data da última atualização;
- Data de revisão;
- Observações opcionais;
- Evidências opcionais;
- Histórico.

Status:

- Autodeclarada;
- Aguardando validação;
- Validada;
- Rejeitada;
- Necessita revisão.

Prepare campos para identificação futura do responsável pela avaliação e do responsável pela validação.

Esses campos não deverão representar uma identidade autenticada enquanto não existir autenticação.

---

# 11. Skills Matrix

Este será um dos módulos mais importantes da aplicação.

A experiência deverá superar significativamente a utilização de uma planilha de Excel tradicional.

Disponibilize diferentes modos de visualização, compartilhando os mesmos dados e filtros.

## 11.1. Table View

Crie uma matriz interativa.

Exemplo:

| Competência | Leonardo | Rafael | Mariana | Gabriel |
|---|---:|---:|---:|---:|
| AI Security — Apresentação | 4 | 3 | 2 | — |
| AI Security — Demonstração | 4 | 2 | 1 | — |
| AI Security — POC | 3 | 2 | — | 1 |
| AI SIEM — Demonstração | 3 | 4 | 2 | 1 |
| AI SIEM — Implementação | 2 | 4 | 1 | — |

Dados exclusivamente ilustrativos.

Funcionalidades:

- Cabeçalhos fixos;
- Primeira coluna fixa;
- Scroll horizontal;
- Scroll vertical;
- Agrupamento por fabricante;
- Agrupamento por produto;
- Expansão e recolhimento;
- Ordenação;
- Busca;
- Filtros;
- Redimensionamento de colunas;
- Seleção de colunas;
- Virtualização;
- Controle de densidade;
- Exportação;
- Edição inline no modo administrativo permitido.

Utilize indicadores visuais modernos para os níveis.

Ao passar o cursor sobre uma célula, apresente um tooltip contendo:

- Colaborador;
- Competência;
- Nível;
- Status de validação;
- Última atualização.

Ao clicar, abra um drawer lateral contendo informações detalhadas e histórico.

## 11.2. Tree View

Crie uma visualização hierárquica expansível.

Exemplo:

```text
▼ SentinelOne
  ▼ AI Security
    ▼ Apresentação técnica
      ● Leonardo — Especialista
      ● Rafael — Autônomo

    ▼ Demonstração
      ● Leonardo — Especialista
      ● Mariana — Assistido

    ▼ POC
      ● Leonardo — Autônomo

  ▶ AI SIEM
  ▶ Identity Security
  ▶ Cloud Security

▶ Picus Security
▶ Delinea
▶ Cato Networks
```

Permita:

- Expandir todos;
- Recolher todos;
- Pesquisar nós;
- Filtrar níveis;
- Selecionar fabricantes;
- Abrir perfis;
- Entrar em contato pelo Teams.

## 11.3. Heatmap View

Crie uma visualização compacta que facilite identificar:

- Concentração de competências;
- Lacunas;
- Especialistas;
- Cobertura;
- Distribuição de conhecimento.

Permita alternar entre:

- Colaboradores versus competências;
- Produtos versus tipos de competência;
- Fabricantes versus colaboradores.

## 11.4. People View

Visualização centrada nos colaboradores.

Exemplo:

```text
Leonardo
 ├── SentinelOne
 │    ├── EDR/XDR
 │    ├── AI SIEM
 │    └── AI Security
 ├── Picus
 └── Delinea
```

Ao selecionar um produto, apresente os tipos de competência e os respectivos níveis.

## 11.5. Product View

Visualização centrada nos produtos.

Exemplo:

```text
SentinelOne AI Security
 ├── Apresentação técnica
 │    ├── Leonardo — Especialista
 │    └── Rafael — Autônomo
 ├── Demonstração
 └── POC
```

## 11.6. Filtros

Implemente filtros combináveis por:

- Departamento;
- Equipe;
- Colaborador;
- Fabricante;
- Produto;
- Módulo;
- Tipo de competência;
- Nível mínimo;
- Status de validação;
- Certificação;
- Data de atualização;
- Status ativo ou inativo.

Exemplo de consulta:

```text
Fabricante: SentinelOne
Produto: AI Security
Competência: Demonstração
Nível mínimo: Autônomo
Validação: Validada
```

O resultado deverá apresentar somente os colaboradores correspondentes.

Permita:

- Limpar todos os filtros;
- Exibir filtros ativos;
- Salvar filtros localmente;
- Compartilhar URLs filtradas;
- Alternar visualizações sem perder os filtros.

---

# 12. Product Explorer

Crie um catálogo interativo de fabricantes e produtos.

## 12.1. Fabricantes

Exiba cards contendo:

- Nome;
- Logotipo, quando autorizado;
- Descrição;
- Quantidade de produtos;
- Quantidade de profissionais capacitados;
- Cobertura técnica;
- Indicador de criticidade.

Permita alternar entre cards e tabela.

## 12.2. Página de fabricante

Apresente:

- Informações gerais;
- Produtos;
- Módulos;
- Profissionais;
- Competências;
- Cobertura;
- Certificações;
- Lacunas de conhecimento.

## 12.3. Página de produto

Cada produto deverá possuir uma página dedicada.

Exemplo:

**SentinelOne — AI Security**

Exiba:

- Descrição;
- Fabricante;
- Módulos;
- Competências cadastradas;
- Quantidade de profissionais capacitados;
- Quantidade de especialistas;
- Cobertura técnica;
- Distribuição de conhecimento;
- Certificações relacionadas;
- Profissionais recomendados;
- Lacunas de conhecimento.

Inclua abas:

- Overview;
- Skills;
- People;
- Coverage;
- Certifications;
- History.

## 12.4. Gráficos

Utilize:

- Radar Chart de cobertura por competência;
- Barras de profissionais capacitados;
- Distribuição de níveis;
- Heatmap;
- Evolução histórica.

## 12.5. Ações

Disponibilize:

- Encontrar especialista;
- Abrir no AI Assistant;
- Visualizar matriz;
- Comparar profissionais;
- Entrar em contato pelo Teams;
- Editar informações em modo administrativo.

---

# 13. People Directory

Crie um diretório corporativo de colaboradores.

Disponibilize:

- Card View;
- List View;
- Table View.

Cada colaborador deverá possuir:

- Nome;
- Avatar opcional;
- Cargo;
- Departamento;
- Equipe;
- E-mail corporativo;
- UPN utilizado no Microsoft Teams;
- Especialidades;
- Competências;
- Certificações;
- Status ativo ou inativo.

Caso não exista fotografia cadastrada, utilize um avatar com as iniciais do nome.

Não obtenha fotografias externas sem autorização.

## 13.1. Perfil individual

Crie uma página dedicada ao colaborador.

O cabeçalho deverá exibir:

- Avatar;
- Nome;
- Cargo;
- Equipe;
- Especialidades principais;
- Botão de contato pelo Teams;
- Botão para copiar e-mail.

Abas:

- Overview;
- Skills;
- Certifications;
- Development;
- History.

## 13.2. Visão geral

Apresente:

- Principais especialidades;
- Fabricantes dominados;
- Produtos dominados;
- Competências validadas;
- Certificações;
- Áreas em desenvolvimento.

## 13.3. Gráficos individuais

Utilize:

- Radar Chart por tipo de competência;
- Barras por fabricante;
- Distribuição de níveis;
- Evolução histórica.

Não apresente um score genérico de valor profissional.

As informações devem representar adequação a competências específicas, não uma avaliação absoluta do funcionário.

## 13.4. Comparação de colaboradores

Permita selecionar de dois a quatro colaboradores.

Compare:

- Fabricantes;
- Produtos;
- Competências;
- Níveis;
- Certificações;
- Status de validação;
- Atualidade das avaliações.

Destaque diferenças relevantes para determinada demanda.

Exemplo:

```text
Comparação — SentinelOne AI Security

                         Leonardo     Rafael
Apresentação técnica         4           3
Demonstração                 4           2
POC                          3           2
Implementação                2           1
```

Não transforme a comparação em ranking geral de funcionários.

---

# 14. Knowledge Graph

Desenvolva um módulo de visualização gráfica interativa das conexões de conhecimento.

Utilize preferencialmente React Flow, com mecanismos adequados de layout automático.

Tipos de nós:

- Fabricante;
- Produto;
- Módulo;
- Competência;
- Colaborador;
- Certificação.

Exemplo conceitual:

```text
                  SentinelOne
                       │
       ┌───────────────┼───────────────┐
       │               │               │
    EDR/XDR         AI SIEM       AI Security
                                       │
                     ┌─────────────────┼───────────────┐
                     │                 │               │
               Apresentação           Demo            POC
                     │                 │               │
                ┌────┴────┐            │               │
                │         │            │               │
             Leonardo   Rafael      Leonardo        Leonardo
                4         3            4               3
```

Funcionalidades:

- Zoom;
- Pan;
- Minimap;
- Fit View;
- Fullscreen;
- Expansão de nós;
- Recolhimento de nós;
- Pesquisa;
- Filtros;
- Seleção;
- Destaque de conexões;
- Layout automático;
- Orientação horizontal;
- Orientação vertical;
- Drawer de detalhes;
- Legenda.

Diferencie visualmente os tipos de nós.

Sugestões:

- Fabricantes: cards com logotipo ou ícone;
- Produtos: cards retangulares;
- Competências: nós compactos;
- Colaboradores: avatares;
- Certificações: ícones de credencial.

Ao selecionar um colaborador, destaque suas conexões.

Ao selecionar um produto, destaque profissionais capacitados.

Ao selecionar uma competência, apresente os respectivos níveis e profissionais.

Não renderize indiscriminadamente todos os registros.

Utilize filtros e expansão sob demanda para evitar grafos visualmente poluídos e problemas de performance.

---

# 15. AI Assistant

Desenvolva um chatbot integrado à aplicação.

Nome sugerido:

**SkillRoute AI**

Seu objetivo será permitir que qualquer colaborador encontre profissionais capacitados utilizando linguagem natural.

O chatbot deverá funcionar como uma camada de inteligência sobre os dados estruturados da matriz de competências.

Não deverá atuar como um chatbot genérico que responde utilizando exclusivamente seu conhecimento prévio.

## 15.1. Interface

Crie uma experiência inspirada em:

- ChatGPT;
- Claude;
- Raycast AI;
- Linear;
- Interfaces conversacionais modernas.

Utilize a identidade visual do SkillRoute.

A interface deverá possuir:

- Área principal de mensagens;
- Nova conversa;
- Input expansível;
- Sugestões de perguntas;
- Respostas com streaming, quando suportado;
- Indicador de processamento;
- Botão para interromper geração;
- Cards interativos;
- Tabelas;
- Links internos;
- Botão para copiar resposta;
- Feedback.

O estado inicial deverá ser visualmente sofisticado e minimalista.

Título:

“Encontre a expertise certa.”

Subtítulo:

“Descreva sua demanda e encontre os profissionais capacitados para ajudar.”

Sugestões:

- Quem pode apresentar SentinelOne AI Security?
- Preciso de um especialista em Delinea.
- Quem pode conduzir uma POC de Picus?
- Quem pode analisar um termo de referência de EDR?
- Quais produtos possuem baixa cobertura técnica?
- Compare os especialistas de AI SIEM.
- Quem conhece Active Directory e Identity Security?

## 15.2. Histórico de conversas

Enquanto não houver autenticação:

- Utilize contexto temporário de conversa;
- Permita, opcionalmente, histórico local no navegador;
- Disponibilize ação para limpar o histórico;
- Não apresente o histórico como um recurso privado vinculado a um funcionário;
- Não disponibilize um histórico global de conversas acessível por todos;
- Evite persistência desnecessária de informações corporativas sensíveis.

Prepare a estrutura para históricos individuais autenticados futuramente.

## 15.3. Interpretação das demandas

A IA deverá interpretar:

- Fabricante;
- Produto;
- Módulo;
- Competência;
- Nível mínimo;
- Departamento;
- Equipe;
- Certificação;
- Contexto da solicitação;
- Múltiplas competências, quando necessário.

Exemplo:

Usuário:

“Preciso de uma apresentação de AI Security da SentinelOne. Temos algum analista?”

Interpretação:

```json
{
  "vendor": "SentinelOne",
  "product": "AI Security",
  "competency": "Apresentação",
  "minimumLevel": 3
}
```

Se houver ambiguidade relevante, como apresentação comercial ou técnica, o chatbot poderá solicitar esclarecimento ou apresentar os resultados separadamente.

## 15.4. Function Calling / Tool Calling

Não permita que a IA invente informações sobre os colaboradores.

Implemente Function Calling para que o modelo consulte o backend.

Ferramentas sugeridas:

```text
searchAnalysts
searchVendors
searchProducts
searchCompetencies
getAnalystProfile
getAnalystSkills
getProductCoverage
getSkillGaps
compareAnalysts
getCertifications
getKnowledgeGraph
generateTeamsContactLink
```

Exemplo:

```json
{
  "tool": "searchAnalysts",
  "arguments": {
    "vendor": "SentinelOne",
    "product": "AI Security",
    "competency": "Apresentação técnica",
    "minimumLevel": 3,
    "validationStatus": "validated"
  }
}
```

O backend deverá:

1. Validar os parâmetros.
2. Resolver fabricantes, produtos e aliases.
3. Consultar o PostgreSQL.
4. Aplicar filtros e regras de negócio.
5. Classificar os profissionais elegíveis.
6. Retornar dados estruturados.
7. Permitir que o LLM formule uma resposta fundamentada.

Não permita que o modelo execute SQL arbitrário.

Não permita acesso direto do modelo ao banco de dados.

## 15.5. Fluxo da arquitetura de IA

```text
Pergunta do usuário
        │
        ▼
AI Assistant
        │
        ▼
LLM — interpretação da intenção
        │
        ▼
Function Calling
        │
        ▼
Backend — validação dos parâmetros
        │
        ▼
PostgreSQL
        │
        ▼
Recommendation Engine
        │
        ▼
Resultado estruturado
        │
        ▼
Resposta textual + cards interativos
        │
        ▼
Contato pelo Microsoft Teams
```

O chatbot deverá receber somente os dados necessários para responder à solicitação.

## 15.6. Resposta com cards interativos

Exemplo de resposta:

“Encontrei dois profissionais com competências validadas para realizar uma apresentação técnica de SentinelOne AI Security de forma independente.”

Card:

**Leonardo Arruda**

Cybersecurity Pre-Sales

Melhor correspondência técnica.

- Apresentação técnica: Especialista;
- Demonstração: Especialista;
- POC: Autônomo;
- Status: Validado.

Ações:

- Visualizar perfil;
- Entrar em contato pelo Teams;
- Comparar profissionais.

Segundo card:

**Rafael Costa**

Cybersecurity Pre-Sales

- Apresentação técnica: Autônomo;
- Demonstração: Assistido;
- Status: Validado.

Todos os exemplos acima são ilustrativos e não representam avaliações reais.

Os cards deverão ser componentes React renderizados a partir de dados estruturados retornados pelo backend.

Não dependa da geração de HTML pelo modelo de linguagem.

## 15.7. Contexto conversacional

O chatbot deverá compreender perguntas subsequentes.

Exemplo:

Usuário:

“Quem pode apresentar SentinelOne AI Security?”

Resposta:

“Encontrei dois profissionais.”

Usuário:

“E quem poderia fazer uma POC?”

O chatbot deverá preservar o contexto de SentinelOne AI Security e alterar a competência para POC.

Outro exemplo:

Usuário:

“E na Delinea?”

O assistente deverá compreender que houve alteração de fabricante, verificando se o restante do contexto continua aplicável.

## 15.8. Consultas com múltiplas competências

Exemplo:

“Preciso de um analista que consiga fazer uma POC de SentinelOne AI Security e que também tenha conhecimento em Identity Security.”

O sistema deverá consultar ambas as competências.

Diferencie claramente:

- Profissionais que atendem a todos os requisitos;
- Profissionais que atendem parcialmente;
- Possibilidade de dividir a demanda entre especialistas, caso ninguém atenda integralmente.

Não apresente correspondências parciais como completas.

## 15.9. Ausência de resultados

Caso não existam profissionais elegíveis, informe claramente.

Exemplo:

“Não encontrei profissionais com competência validada no nível Autônomo ou Especialista para implementação de Delinea EPM.”

Caso existam colaboradores de nível inferior:

“Existem dois profissionais com nível Assistido, mas eles necessitariam de acompanhamento.”

Diferencie:

- Ausência de competência;
- Ausência de avaliação;
- Ausência de validação;
- Ausência de cobertura autônoma.

Nunca invente um profissional ou atribua uma competência que não está registrada.

## 15.10. Recommendation Engine

Implemente um mecanismo determinístico de recomendação.

O LLM não deverá decidir sozinho quem é o profissional mais adequado.

Critérios obrigatórios:

- Colaborador ativo;
- Produto correspondente;
- Competência correspondente;
- Nível mínimo;
- Status de validação exigido;
- Atendimento aos requisitos da demanda.

Depois de aplicar os critérios obrigatórios, classifique os profissionais elegíveis.

Critérios iniciais de classificação:

- Nível de conhecimento;
- Atualidade da avaliação;
- Validação;
- Certificações relevantes, quando cadastradas;
- Correspondência com competências adicionais solicitadas.

A disponibilidade e a carga de trabalho não deverão ser utilizadas enquanto não houver dados confiáveis.

Não invente disponibilidade.

Evite uma fórmula de pontuação excessivamente complexa no MVP.

Utilize inicialmente ordenação por critérios explícitos e desempates consistentes.

Exemplo de explicação:

“Leonardo foi apresentado primeiro porque possui nível Especialista na competência solicitada, com avaliação validada e atualizada recentemente.”

Não utilize atributos pessoais sensíveis ou características protegidas para classificação.

Não apresente scores como probabilidades de sucesso.

## 15.11. Provedores de inteligência artificial

Implemente uma camada de abstração para suportar diferentes provedores.

Possibilidades:

- OpenAI API;
- Azure OpenAI;
- Modelos locais ou privados;
- Endpoints compatíveis;
- Outros provedores autorizados pela empresa.

Utilize configuração por variáveis de ambiente.

Exemplo conceitual:

```env
AI_ENABLED=false
AI_PROVIDER=
AI_MODEL=
AI_API_KEY=
AI_BASE_URL=
```

Adapte as variáveis ao provedor utilizado.

Não exponha credenciais ao frontend.

Não habilite envio de dados corporativos reais a provedores externos sem aprovação.

Quando nenhum provedor estiver configurado:

- A aplicação deverá continuar funcional;
- A pesquisa tradicional deverá permanecer disponível;
- O chatbot poderá apresentar um modo demonstrativo claramente identificado;
- Não simule uma integração de IA como se estivesse funcionando em produção.

## 15.12. Banco vetorial e RAG

Não introduza obrigatoriamente RAG ou banco vetorial nesta primeira versão.

A principal fonte de informações será um banco relacional estruturado.

Priorize:

- PostgreSQL;
- Consultas estruturadas;
- Function Calling;
- Pesquisa textual;
- Aliases;
- Filtros.

RAG poderá ser incorporado futuramente para:

- Documentação técnica;
- Manuais;
- Bases de conhecimento;
- Materiais de treinamento;
- Documentos internos.

## 15.13. Segurança da IA

Implemente:

- Validação de parâmetros;
- Allowlist de ferramentas;
- Rate limiting;
- Timeout;
- Limites de tokens;
- Controle de custos;
- Proteção contra prompt injection;
- Sanitização de outputs;
- Tratamento de erros;
- Minimização de dados;
- Proteção de API keys;
- Restrição de operações de escrita.

Trate todo conteúdo armazenado em observações, documentos e campos textuais como dados potencialmente não confiáveis.

A IA não deverá possuir ferramentas administrativas ou acesso a operações arbitrárias de escrita.

O chatbot deverá consultar informações e preparar ações, sem alterar competências ou enviar mensagens automaticamente.

---

# 16. Integração com Microsoft Teams

Esta será uma funcionalidade central.

O objetivo é permitir que o usuário identifique um profissional, selecione-o e abra diretamente uma conversa privada no Microsoft Teams com uma mensagem pré-preenchida.

Utilize inicialmente Microsoft Teams Deep Links.

Não implemente Microsoft Graph, Teams Bot ou Webhooks para esse fluxo inicial.

## 16.1. Estrutura do link

```text
https://teams.microsoft.com/l/chat/0/0?users=USER_UPN&message=ENCODED_MESSAGE
```

Inclua o parâmetro tenantId somente quando necessário e conhecido.

Valide a estrutura com a documentação oficial da Microsoft durante a implementação.

## 16.2. Função reutilizável

Exemplo conceitual:

```typescript
interface TeamsChatOptions {
  userPrincipalName: string;
  message: string;
  tenantId?: string;
}

export function buildTeamsChatUrl(
  options: TeamsChatOptions
): string {
  const url = new URL(
    "https://teams.microsoft.com/l/chat/0/0"
  );

  url.searchParams.set(
    "users",
    options.userPrincipalName
  );

  url.searchParams.set(
    "message",
    options.message
  );

  if (options.tenantId) {
    url.searchParams.set(
      "tenantId",
      options.tenantId
    );
  }

  return url.toString();
}
```

Valide o UPN, a mensagem e os parâmetros antes de gerar o link.

O destinatário deverá ser obtido do cadastro real do colaborador.

Não utilize endereços inventados pelo LLM.

## 16.3. Experiência de contato

Ao clicar no botão “Entrar em contato pelo Teams”, abra um diálogo moderno.

Exiba:

- Avatar;
- Nome do destinatário;
- Cargo;
- Produto;
- Tipo de demanda;
- Mensagem sugerida;
- Campo editável;
- Botão para copiar mensagem;
- Botão para abrir Teams;
- Botão para cancelar.

Exemplo de mensagem:

“Olá, Leonardo! Tudo bem? Preciso de uma apresentação técnica de SentinelOne AI Security para um cliente. Você poderia me ajudar?”

A mensagem deverá ser adaptada à demanda pesquisada.

## 16.4. Fluxo esperado

```text
Usuário consulta o AI Assistant
          │
          ▼
Seleciona um profissional
          │
          ▼
Clica em Contatar pelo Teams
          │
          ▼
Visualiza a mensagem sugerida
          │
          ▼
Edita, se necessário
          │
          ▼
Clica em Abrir Teams
          │
          ▼
Teams abre o chat do profissional
          │
          ▼
Usuário confirma e envia a mensagem
```

A aplicação não deverá enviar mensagens automaticamente.

A abertura no aplicativo desktop ou navegador dependerá do comportamento do Teams e da configuração do dispositivo.

Caso a mensagem não seja pré-preenchida ou o Teams não abra corretamente, disponibilize uma alternativa para copiar a mensagem e o endereço do destinatário.

Evite incluir informações confidenciais, segredos ou dados desnecessários na URL.

## 16.5. Pontos de integração

Disponibilize o contato pelo Teams em:

- AI Assistant;
- People Directory;
- Perfil do colaborador;
- Skills Matrix;
- Product Explorer;
- Knowledge Graph;
- Resultados de busca;
- Comparação de profissionais.

## 16.6. Integrações futuras

Prepare a arquitetura para suportar futuramente:

- Microsoft Graph;
- Calendário do Outlook;
- Consulta de disponibilidade;
- Sincronização de usuários;
- Adaptive Cards;
- Teams Workflows;
- Bot corporativo.

Essas integrações estão fora do escopo inicial e dependerão de estudo e autorização interna.

---

# 17. Product Coverage

Crie uma página dedicada à cobertura técnica.

A cobertura deverá representar a capacidade da equipe de atender às competências necessárias.

## 17.1. Definição

Uma competência requerida será considerada adequadamente coberta quando possuir uma quantidade mínima configurada de colaboradores:

- Ativos;
- Com nível Autônomo ou Especialista;
- Com avaliação validada;
- Com avaliação vigente.

Fórmula:

```text
Cobertura técnica =
Competências requeridas adequadamente cobertas
÷
Total de competências requeridas
× 100
```

Não inclua competências opcionais no denominador.

Caso não existam metas ou competências requeridas configuradas, apresente “Não configurado”.

## 17.2. Visualizações

Permita visualizar cobertura por:

- Empresa;
- Departamento;
- Equipe;
- Fabricante;
- Produto;
- Módulo;
- Tipo de competência.

## 17.3. Classificação inicial

| Profissionais autônomos validados | Classificação |
|---:|---|
| 0 | Sem cobertura |
| 1 | Crítica |
| 2 | Atenção |
| 3 ou mais | Adequada |

Permita configurar metas por competência.

Não obrigue todos os produtos a possuírem a mesma meta.

## 17.4. Gráficos

Utilize:

- Horizontal Bar Chart;
- Donut Chart;
- Heatmap;
- Gauge Chart;
- Line Chart;
- Stacked Bar Chart.

Permita drill-down até as avaliações correspondentes.

Diferencie cobertura validada de conhecimento autodeclarado.

---

# 18. Skill Gap Analysis

Crie um módulo de análise de lacunas de conhecimento.

Identifique automaticamente:

- Competências sem cobertura;
- Produtos sem profissionais autônomos;
- Competências com baixa redundância;
- Avaliações antigas;
- Competências sem validação;
- Produtos com poucos especialistas.

## 18.1. Single Point of Failure

Identifique competências cuja execução depende de um único colaborador.

Exemplo:

“SentinelOne AI Security — POC possui apenas um profissional autônomo validado.”

Exiba:

- Fabricante;
- Produto;
- Competência;
- Quantidade de profissionais;
- Profissional responsável pela cobertura atual;
- Meta de cobertura;
- Classificação de risco;
- Possíveis candidatos a desenvolvimento.

Sugira candidatos com base em competências assistidas ou conhecimentos relacionados efetivamente cadastrados.

Não invente experiência técnica.

## 18.2. Visualizações

Crie:

- Heatmap de gaps;
- Barras de competências críticas;
- Tabela de lacunas;
- Indicadores de concentração;
- Ranking de competências prioritárias para desenvolvimento.

Esse ranking deverá classificar necessidades organizacionais, não funcionários.

## 18.3. Finalidade

O módulo deverá auxiliar gestores a responder perguntas como:

- Quais produtos precisam de mais especialistas?
- Quais competências dependem de apenas uma pessoa?
- Quais treinamentos deveriam ser priorizados?
- Quais competências ainda não foram avaliadas?
- Onde existem riscos de falta de cobertura?

---

# 19. Certifications Management

Crie um módulo para cadastro e acompanhamento de certificações.

Cada certificação deverá possuir:

- Nome;
- Fabricante;
- Produto relacionado;
- Colaborador;
- Data de emissão;
- Data de expiração;
- Identificador da credencial, opcional;
- URL de validação, opcional;
- Evidência, opcional;
- Status.

Status:

- Ativa;
- Próxima do vencimento;
- Expirada;
- Sem vencimento;
- Aguardando validação.

Funcionalidades:

- Busca;
- Filtros;
- Cadastro;
- Edição;
- Arquivamento;
- Dashboard;
- Certificações por fabricante;
- Certificações por colaborador;
- Certificações próximas do vencimento;
- Exportação.

Certificações não deverão substituir automaticamente avaliações práticas de competência.

Não associe uma certificação a um nível de conhecimento sem critérios configurados.

---

# 20. Learning Paths

Desenvolva um módulo secundário de planos de desenvolvimento.

O objetivo é auxiliar gestores e analistas a evoluir competências identificadas como insuficientes.

Exemplo:

```text
Colaborador: Rafael
Competência: SentinelOne AI Security — Demonstração
Nível atual: Assistido
Nível desejado: Autônomo

Etapas:
1. Concluir treinamento.
2. Acompanhar uma demonstração.
3. Realizar demonstração supervisionada.
4. Executar avaliação prática.
5. Solicitar validação.
```

Cada plano deverá possuir:

- Colaborador;
- Competência;
- Nível atual;
- Nível desejado;
- Prazo;
- Etapas;
- Materiais;
- Evidências;
- Status;
- Progresso.

Utilize progress bars e indicadores visuais.

O AI Assistant poderá sugerir prioridades de desenvolvimento a partir dos gaps existentes.

Não invente treinamentos oficiais, certificações ou materiais inexistentes.

O módulo não deverá ser prioritário em relação à matriz de competências e ao chatbot.

---

# 21. Relatórios e Analytics

Crie relatórios gerenciais.

Relatórios sugeridos:

- Cobertura por fabricante;
- Cobertura por produto;
- Cobertura por equipe;
- Competências críticas;
- Especialistas por área;
- Avaliações pendentes;
- Evolução de competências;
- Certificações;
- Lacunas de conhecimento;
- Concentração de competências;
- Planos de desenvolvimento.

Permita:

- Filtros;
- Seleção de períodos;
- Comparações históricas;
- Drill-down;
- Exportação CSV;
- Exportação XLSX;
- Versão para impressão;
- Exportação PDF em uma fase posterior.

## 21.1. Catálogo de visualizações

Utilize os gráficos conforme a informação apresentada.

| Visualização | Finalidade |
|---|---|
| Horizontal Bar Chart | Cobertura por fabricante |
| Stacked Bar Chart | Distribuição de níveis |
| Donut Chart | Distribuição de avaliações |
| Line Chart | Evolução histórica |
| Heatmap | Lacunas e matriz de competências |
| Radar Chart | Perfil de cobertura |
| Treemap | Distribuição hierárquica |
| Network Graph | Conexões entre pessoas e conhecimentos |
| Tree Diagram | Hierarquia de produtos |
| Gauge Chart | Cobertura em relação à meta |
| Progress Bar | Planos de desenvolvimento |
| Sparkline | Tendências resumidas |

Não utilize gráficos apenas por apelo estético.

Cada visualização deverá comunicar uma informação relevante.

## 21.2. Interatividade

Sempre que aplicável, permita:

- Hover;
- Tooltips;
- Seleção;
- Filtros;
- Destaque;
- Drill-down;
- Alternância de períodos;
- Exportação dos dados correspondentes.

Os gráficos deverão utilizar cores consistentes em toda a aplicação.

---

# 22. Administração

Desenvolva funcionalidades administrativas completas, inicialmente disponíveis no ambiente local de desenvolvimento e em contextos de manutenção restritos.

## 22.1. Colaboradores

Permita:

- Cadastrar;
- Editar;
- Ativar;
- Desativar;
- Arquivar;
- Associar equipes;
- Associar departamentos;
- Configurar cargo;
- Configurar e-mail;
- Configurar UPN do Teams;
- Gerenciar competências;
- Gerenciar certificações.

Preserve históricos ao desativar registros.

## 22.2. Departamentos e equipes

Permita cadastrar estruturas como:

```text
Pré-vendas
 ├── Cybersecurity
 └── Infraestrutura

Comercial

Serviços Profissionais

Suporte Técnico
```

Não confunda equipes com organizações independentes.

## 22.3. Fabricantes e produtos

Implemente CRUD de:

- Fabricantes;
- Produtos;
- Módulos;
- Submódulos;
- Descrições;
- Categorias;
- Aliases;
- Status;
- Logotipos.

Permita:

- Reordenar elementos;
- Arquivar produtos;
- Identificar produtos descontinuados;
- Associar competências;
- Configurar metas.

## 22.4. Aliases

Cadastre nomes alternativos para auxiliar buscas tradicionais e consultas da IA.

Exemplo:

```text
AI SIEM
Singularity AI SIEM

EDR
Endpoint Security
EDR/XDR

Prompt Security
AI Security
```

Aliases deverão ser cadastrados e mantidos de acordo com o catálogo real utilizado pela empresa.

Não assuma automaticamente que nomes semelhantes representam exatamente o mesmo produto.

## 22.5. Competências

Permita:

- Criar tipos;
- Editar descrições;
- Definir níveis;
- Configurar critérios;
- Configurar metas;
- Definir periodicidade de revisão;
- Definir obrigatoriedade;
- Arquivar competências.

## 22.6. Validação

Implemente a estrutura necessária para registrar:

- Avaliação;
- Status de validação;
- Evidências;
- Data;
- Observações;
- Histórico.

O workflow completo de aprovação individual deverá ser integrado futuramente à autenticação e ao RBAC.

Não trate a seleção manual de um nome como comprovação de identidade do validador.

No ambiente de demonstração, permita testar os diferentes estados com dados fictícios.

---

# 23. Importação e exportação

A empresa já possui ou possuiu uma matriz de polivalência em Excel.

A aplicação deverá facilitar sua migração.

## 23.1. Formatos

Suporte inicialmente:

- XLSX;
- CSV.

## 23.2. Assistente de importação

Crie um fluxo guiado:

1. Upload do arquivo.
2. Identificação das planilhas.
3. Preview.
4. Mapeamento das colunas.
5. Identificação de colaboradores.
6. Identificação de produtos.
7. Identificação de competências.
8. Conversão dos níveis.
9. Validação.
10. Detecção de duplicidades.
11. Confirmação.
12. Importação.
13. Relatório de resultados.

## 23.3. Tipos de dados

Permita importar:

- Colaboradores;
- Equipes;
- Fabricantes;
- Produtos;
- Módulos;
- Competências;
- Avaliações;
- Certificações.

Suporte matrizes em que:

- Os colaboradores estejam organizados em colunas;
- As competências estejam organizadas em linhas.

Também disponibilize um formato tabular normalizado para facilitar futuras importações.

## 23.4. Validações

Identifique:

- Duplicidades;
- Valores inválidos;
- E-mails inválidos;
- Campos obrigatórios ausentes;
- Níveis desconhecidos;
- Produtos inexistentes;
- Colaboradores inexistentes.

Não sobrescreva informações silenciosamente.

Apresente opções explícitas para:

- Ignorar duplicidades;
- Atualizar registros;
- Criar novos registros;
- Cancelar importação.

Proteja importações e exportações contra arquivos maliciosos e formula injection.

## 23.5. Exportação

Permita exportar:

- Matriz completa;
- Matriz filtrada;
- Competências por colaborador;
- Competências por produto;
- Certificações;
- Relatórios de cobertura.

Forneça modelos de planilhas para download.

---

# 24. Gestão de demandas e disponibilidade — funcionalidades futuras

O objetivo inicial não é substituir ferramentas corporativas de CRM, chamados ou gerenciamento de projetos.

Portanto, não implemente um sistema completo de gestão de demandas antes que as funcionalidades principais estejam concluídas.

Prepare a possibilidade futura de:

- Registro de demandas;
- Atribuição de responsáveis;
- Histórico;
- Kanban;
- Status;
- Prioridades;
- Disponibilidade;
- Integração com calendário;
- Carga de trabalho;
- Workload balancing.

Caso a empresa já possua uma ferramenta para essas atividades, priorize integração em vez de duplicação.

Não apresente disponibilidade em tempo real sem uma fonte confiável.

Um calendário livre não significa necessariamente que um profissional possui capacidade operacional disponível.

Na primeira versão, a aplicação deverá focar em recomendar profissionais tecnicamente capacitados e facilitar o contato pelo Teams.

---

# 25. Banco de dados

Projete um banco de dados relacional normalizado utilizando PostgreSQL.

Entidades iniciais sugeridas:

| Entidade | Finalidade |
|---|---|
| departments | Departamentos |
| teams | Equipes |
| employees | Colaboradores |
| vendors | Fabricantes |
| products | Produtos |
| product_modules | Módulos hierárquicos |
| catalog_aliases | Nomes alternativos |
| skill_types | Tipos de competência |
| skill_levels | Níveis de conhecimento |
| competencies | Competências específicas |
| employee_skills | Avaliações dos colaboradores |
| skill_validations | Registros de validação |
| skill_history | Histórico de competências |
| coverage_requirements | Metas de cobertura |
| coverage_snapshots | Histórico de cobertura |
| certifications | Catálogo de certificações |
| employee_certifications | Certificações dos colaboradores |
| learning_paths | Planos de desenvolvimento |
| learning_path_tasks | Etapas |
| activity_logs | Histórico de operações |
| import_jobs | Importações |
| application_settings | Configurações |
| integrations | Configurações de integrações |

Entidades futuras:

- user_accounts;
- employee_identity_links;
- roles;
- permissions;
- user_role_assignments;
- ai_conversations;
- ai_messages;
- demands;
- demand_assignments;
- availability.

Não implemente tabelas de autenticação ou contas de usuário sem necessidade nesta etapa.

## 25.1. Relacionamentos

Estrutura conceitual:

```mermaid
erDiagram
    DEPARTMENT ||--o{ TEAM : contains
    TEAM ||--o{ EMPLOYEE : contains

    VENDOR ||--o{ PRODUCT : contains
    PRODUCT ||--o{ PRODUCT_MODULE : contains

    SKILL_TYPE ||--o{ COMPETENCY : defines
    PRODUCT ||--o{ COMPETENCY : relates
    PRODUCT_MODULE ||--o{ COMPETENCY : relates

    EMPLOYEE ||--o{ EMPLOYEE_SKILL : possesses
    COMPETENCY ||--o{ EMPLOYEE_SKILL : maps

    SKILL_LEVEL ||--o{ EMPLOYEE_SKILL : classifies
    EMPLOYEE_SKILL ||--o{ SKILL_HISTORY : records
    EMPLOYEE_SKILL ||--o{ SKILL_VALIDATION : validates

    COMPETENCY ||--o{ COVERAGE_REQUIREMENT : requires

    EMPLOYEE ||--o{ EMPLOYEE_CERTIFICATION : holds
    CERTIFICATION ||--o{ EMPLOYEE_CERTIFICATION : defines
```

Adapte o modelo para suportar competências independentes de fabricantes e produtos, além de hierarquias de profundidade variável.

## 25.2. Requisitos

Utilize:

- Chaves primárias;
- Chaves estrangeiras;
- Constraints;
- Índices;
- Unicidade;
- Transações;
- Timestamps;
- Arquivamento lógico;
- Integridade referencial.

Crie migrations reproduzíveis.

Crie seed scripts.

Documente o modelo de dados.

Evite duplicar dados derivados que possam ser calculados de forma consistente.

---

# 26. Preparação para autenticação futura

Embora a autenticação esteja fora do escopo inicial, a arquitetura deverá permitir sua implementação posteriormente.

Considere uma futura separação entre:

```text
Corporate Identity
        │
Authentication Provider
        │
Application User Account
        │
Employee Profile
        │
Roles and Permissions
```

Não implemente esse fluxo agora.

Prepare pontos de extensão sem criar mecanismos fictícios de autenticação.

Futuramente, a empresa poderá optar por:

- Active Directory on-premises;
- LDAP/LDAPS;
- Microsoft Entra ID;
- Kerberos;
- Autenticação integrada via reverse proxy;
- Outros mecanismos corporativos.

A decisão dependerá do estudo interno.

## 26.1. RBAC futuro

Prepare a organização das operações para permitir permissões como:

### Administrator

- Gerenciar colaboradores;
- Gerenciar fabricantes;
- Gerenciar competências;
- Configurar integrações.

### Manager

- Gerenciar equipe;
- Consultar indicadores;
- Validar competências;
- Criar planos de desenvolvimento.

### Analyst

- Consultar matriz;
- Atualizar competências próprias, quando permitido;
- Consultar colegas.

### Requester / Commercial

- Pesquisar especialistas;
- Utilizar chatbot;
- Consultar competências;
- Entrar em contato pelo Teams.

### Viewer

- Consultar informações autorizadas.

Não implemente esses papéis como uma barreira de segurança fictícia.

A autorização individual será implementada quando houver identidade autenticada.

---

# 27. Activity Logs e histórico

Implemente histórico de operações.

Registre:

- Criação de colaboradores;
- Atualização de competências;
- Alterações de produtos;
- Alterações de níveis;
- Importações;
- Exportações relevantes;
- Alterações de configuração;
- Registros de validação;
- Operações administrativas;
- Erros de integração.

Cada evento poderá possuir:

- Identificador;
- Tipo de ação;
- Recurso;
- Identificador do recurso;
- Data e hora;
- Origem da operação;
- Resultado;
- Metadados necessários.

Sem autenticação, não registre um nome de usuário como identidade verificada.

Exemplo correto:

```text
Origem: Importação administrativa local
Ação: Atualização de competência
Data: 12/12/2026 15:30
```

Exemplo incorreto:

```text
Usuário autenticado: Leonardo
```

Prepare o modelo para futuramente associar eventos a identidades autenticadas.

Não armazene secrets ou informações confidenciais desnecessárias nos logs.

---

# 28. Segurança da aplicação

A ausência inicial de autenticação não elimina a necessidade de segurança.

Adote Secure by Design.

Implemente controles contra:

- SQL Injection;
- Cross-Site Scripting;
- Broken Access Control;
- Mass Assignment;
- SSRF, quando aplicável;
- Requisições maliciosas;
- Uploads maliciosos;
- Exposição de secrets;
- Abuso de APIs;
- Prompt injection;
- Vazamento de informações.

Utilize:

- Validação server-side;
- Consultas parametrizadas;
- ORM;
- Security Headers;
- Content Security Policy;
- HTTPS no ambiente corporativo;
- Rate limiting;
- Limites de upload;
- Sanitização;
- Variáveis de ambiente;
- Secret management;
- Backups;
- Atualização de dependências.

Não exponha o PostgreSQL diretamente na rede de usuários.

Não habilite CORS permissivo sem necessidade.

Bloqueie operações administrativas no backend quando o ambiente estiver configurado como somente leitura.

Proteja endpoints de manutenção.

Não dependa de ocultar botões no frontend.

Desabilite funcionalidades demonstrativas inseguras no deployment corporativo.

Considere princípios da LGPD:

- Finalidade;
- Minimização;
- Necessidade;
- Transparência;
- Retenção;
- Segurança dos dados.

Evite armazenar:

- Documentos pessoais;
- Dados financeiros;
- Informações médicas;
- Dados sensíveis;
- Informações pessoais não relacionadas à finalidade da aplicação.

A aplicação deverá armazenar somente informações profissionais necessárias ao mapeamento de competências.

---

# 29. Dados demonstrativos

Crie um ambiente de demonstração completo, utilizando exclusivamente dados fictícios.

Equipes:

- Cybersecurity Pre-Sales;
- Infrastructure Pre-Sales;
- Professional Services;
- Technical Support.

Fabricantes:

- SentinelOne;
- Picus Security;
- Delinea;
- Cato Networks;
- Nutanix;
- Veeam;
- F5;
- Lenovo;
- Zadara;
- Parallels;
- ExaGrid.

Exemplos de catálogo:

### SentinelOne

- EDR/XDR;
- AI SIEM;
- Identity Security;
- Cloud Security;
- AI Security.

### Picus Security

- Security Control Validation;
- Attack Path Validation.

### Delinea

- Secret Server;
- Privileged Remote Access;
- Privilege Control for Servers;
- Endpoint Privilege Management;
- Identity Security.

Esses catálogos são exemplos para demonstração e deverão ser posteriormente ajustados conforme o portfólio real da empresa.

Crie entre 15 e 25 colaboradores fictícios, distribuídos entre equipes.

Inclua:

- Especialistas;
- Profissionais autônomos;
- Profissionais de nível assistido;
- Conhecimentos básicos;
- Competências não avaliadas;
- Avaliações validadas;
- Avaliações pendentes;
- Produtos com baixa cobertura;
- Produtos com cobertura adequada;
- Produtos sem cobertura;
- Certificações ativas;
- Certificações expiradas;
- Certificações próximas do vencimento;
- Histórico demonstrativo de evolução.

Garanta que os dados permitam testar todos os cenários principais.

Identifique claramente os dados como demonstrativos.

Utilize domínios de e-mail reservados para exemplos e desabilite a tentativa de abertura de chats reais para destinatários fictícios.

---

# 30. Idioma

A aplicação deverá utilizar português brasileiro como idioma padrão.

Preserve termos técnicos amplamente utilizados, como:

- Dashboard;
- AI Assistant;
- Skills Matrix;
- Product Explorer;
- Knowledge Graph;
- Heatmap;
- POC;
- Troubleshooting;
- Single Point of Failure.

Mantenha consistência entre os nomes utilizados nas páginas.

Prepare os textos para uma eventual internacionalização.

Não é necessário implementar múltiplos idiomas completos na primeira versão.

Utilize formatação brasileira para:

- Datas;
- Horários;
- Números;
- Percentuais.

Armazene timestamps em UTC e apresente-os no fuso horário configurado.

---

# 31. Performance e acessibilidade

Priorize Desktop First.

O uso principal ocorrerá em computadores corporativos, mas a aplicação também deverá funcionar em tablets e smartphones.

Para tabelas extensas, disponibilize alternativas responsivas em cards ou listas.

Implemente:

- Lazy loading;
- Paginação;
- Debounce;
- Virtualização;
- Otimização de queries;
- Índices;
- Code splitting;
- Carregamento sob demanda;
- Cache seguro;
- Invalidação de cache após alterações.

Siga práticas de acessibilidade alinhadas à WCAG 2.2 AA.

Garanta:

- Navegação por teclado;
- Estados de foco;
- Contraste;
- Labels acessíveis;
- Semântica HTML;
- Alternativas textuais;
- Compatibilidade com leitores de tela;
- Respeito à preferência reduced motion.

---

# 32. Deployment

A aplicação deverá ser executável em infraestrutura interna.

Utilize Docker e Docker Compose.

Arquitetura inicial:

```text
Corporate Network / VPN
          │
          ▼
Internal DNS
          │
          ▼
Reverse Proxy / HTTPS
          │
          ▼
SkillRoute Container
          │
          ▼
PostgreSQL Container
          │
          ▼
Persistent Storage / Backups
```

O banco de dados deverá utilizar volume persistente.

Não publique sua porta para a rede corporativa sem necessidade.

O reverse proxy poderá ser implementado utilizando a tecnologia aprovada internamente.

Documente:

- Instalação;
- Configuração;
- Variáveis de ambiente;
- Inicialização;
- Atualização;
- Migrations;
- Backup;
- Restore;
- Logs;
- Troubleshooting;
- Configuração de DNS;
- Configuração de TLS;
- Modos de operação;
- Configuração do provedor de IA.

Exemplo conceitual de variáveis:

```env
NODE_ENV=development

DATABASE_URL=

APP_MODE=development

APP_BASE_URL=http://localhost:3000

AI_ENABLED=false
AI_PROVIDER=
AI_MODEL=
AI_API_KEY=
AI_BASE_URL=

TEAMS_ENABLED=true
TEAMS_TENANT_ID=
```

Os nomes e valores poderão ser adaptados à implementação.

Crie um arquivo `.env.example` sem credenciais reais.

Nunca versione secrets.

O modo administrativo de desenvolvimento não deverá ser habilitado inadvertidamente em um deployment corporativo.

Não publique a aplicação na internet.

---

# 33. Estrutura do projeto

Organize o código por responsabilidades.

Estrutura sugerida:

```text
skillroute/
├── src/
│   ├── app/
│   │   ├── dashboard/
│   │   ├── skills/
│   │   ├── products/
│   │   ├── people/
│   │   ├── knowledge-graph/
│   │   ├── ai-assistant/
│   │   ├── analytics/
│   │   ├── certifications/
│   │   ├── development/
│   │   ├── administration/
│   │   └── api/
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── charts/
│   │   ├── tables/
│   │   ├── diagrams/
│   │   ├── chat/
│   │   └── shared/
│   │
│   ├── features/
│   │   ├── dashboard/
│   │   ├── skills/
│   │   ├── products/
│   │   ├── people/
│   │   ├── analytics/
│   │   ├── ai-assistant/
│   │   └── administration/
│   │
│   ├── server/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── recommendation/
│   │   ├── analytics/
│   │   ├── security/
│   │   └── integrations/
│   │       ├── ai/
│   │       └── teams/
│   │
│   ├── hooks/
│   ├── lib/
│   ├── schemas/
│   ├── types/
│   ├── styles/
│   └── config/
│
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
│
├── public/
├── tests/
├── docs/
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── AGENTS.md
└── README.md
```

Adapte a estrutura se houver uma abordagem mais adequada.

Evite:

- Arquivos excessivamente grandes;
- Componentes com responsabilidades múltiplas;
- Duplicação de regras;
- Código hardcoded;
- Dependências circulares;
- Regras de negócio exclusivamente no frontend.

Utilize TypeScript em modo strict.

---

# 34. Estratégia de testes

Implemente testes unitários, de integração e end-to-end.

## 34.1. Testes unitários

Cubra:

- Cálculo de cobertura;
- Níveis de competência;
- Filtros;
- Recommendation Engine;
- Resolução de aliases;
- Geração de Deep Links;
- Validação de parâmetros;
- Regras de importação;
- Classificação de gaps.

## 34.2. Testes de integração

Cubra:

- CRUD;
- Banco de dados;
- Importações;
- Atualizações de competências;
- Histórico;
- Métricas;
- Function Calling;
- Consultas com múltiplas competências;
- Restrições de operações em modo somente leitura.

## 34.3. Testes E2E

Utilize Playwright para testar:

1. Abertura da aplicação.
2. Navegação entre páginas.
3. Pesquisa por fabricante.
4. Filtragem da Skills Matrix.
5. Tree View.
6. Consulta de colaboradores.
7. Atualização de competência em ambiente permitido.
8. Atualização das métricas.
9. Consulta ao AI Assistant.
10. Ausência de resultados.
11. Seleção de profissional.
12. Geração do Deep Link do Teams.
13. Importação de Excel.
14. Alternância de tema.
15. Command Palette.
16. Knowledge Graph.
17. Bloqueio de operações administrativas no modo somente leitura.

## 34.4. Testes visuais

Capture screenshots das principais páginas em:

- Light Mode;
- Dark Mode;
- Desktop Full HD;
- Desktop de menor resolução;
- Tablet;
- Mobile, quando aplicável.

Inspecione visualmente:

- Espaçamento;
- Alinhamento;
- Tipografia;
- Contraste;
- Overflow;
- Responsividade;
- Consistência dos componentes;
- Legibilidade dos gráficos.

Não considere uma página pronta somente porque ela renderiza.

---

# 35. Roadmap de desenvolvimento

Desenvolva incrementalmente.

Não tente implementar todas as funcionalidades superficialmente em uma única etapa.

## Fase 0 — Planning & Design System

Entregáveis:

- Arquitetura;
- Modelo de banco;
- ERD;
- Design System;
- Identidade visual;
- Componentes;
- Light Mode;
- Dark Mode;
- Layout principal;
- Prototipação no Figma, quando disponível.

## Fase 1 — Core Application

Entregáveis:

- Estrutura do projeto;
- PostgreSQL;
- Prisma;
- Migrations;
- Seed;
- Sidebar;
- Header;
- Dashboard;
- Cadastro de colaboradores;
- Cadastro de equipes;
- Cadastro de fabricantes;
- Cadastro de produtos;
- Cadastro de competências;
- Skills Matrix;
- Filtros;
- Table View;
- Tree View;
- People Directory;
- Product Explorer;
- Teams Deep Links.

Objetivo:

Entregar uma aplicação que já resolva o problema de encontrar profissionais capacitados, independentemente da inteligência artificial.

## Fase 2 — AI & Intelligent Search

Entregáveis:

- AI Assistant;
- Function Calling;
- Consultas estruturadas;
- Recommendation Engine;
- Cards interativos;
- Contexto conversacional;
- Busca com múltiplas competências;
- Integração do chatbot com Teams;
- Tratamento de ausência de resultados;
- Segurança da IA;
- Suporte a provedores configuráveis.

## Fase 3 — Advanced Visualization

Entregáveis:

- Knowledge Graph;
- Heatmaps;
- Comparação de profissionais;
- Product Coverage;
- Skill Gap Analysis;
- Single Point of Failure;
- Gráficos avançados;
- Evolução histórica;
- Drill-down.

## Fase 4 — Governance & Management

Entregáveis:

- Certificações;
- Learning Paths;
- Importação de Excel;
- Exportação;
- Histórico;
- Relatórios;
- Metas de cobertura;
- Estrutura de validação;
- Indicadores gerenciais.

## Fase 5 — Internal Deployment

Entregáveis:

- Docker;
- Docker Compose;
- Configurações de rede;
- Reverse proxy;
- TLS;
- Modo somente leitura;
- Procedimentos administrativos restritos;
- Backups;
- Restore;
- Hardening;
- Testes;
- Documentação de deployment.

Essa fase deverá ser concluída antes da disponibilização corporativa.

## Fase futura — Corporate Identity

Fora do escopo atual.

Após estudo interno:

- Active Directory ou outro provedor;
- Autenticação;
- SSO, se aplicável;
- RBAC;
- Perfis individuais;
- Histórico privado de conversas;
- Workflow de aprovação;
- Auditoria vinculada a identidades;
- Autoatendimento para atualização de competências.

## Fase futura — Corporate Integrations

Fora do escopo inicial.

Possibilidades:

- Microsoft Graph;
- Outlook Calendar;
- Disponibilidade;
- Workload;
- Sincronização de colaboradores;
- Integração com CRM;
- Integração com sistemas de chamados;
- Gestão de demandas.

---

# 36. Critérios de aceitação

## 36.1. Fluxo administrativo

Em um ambiente de desenvolvimento ou manutenção autorizado, deverá ser possível:

1. Cadastrar um fabricante.
2. Cadastrar um produto.
3. Cadastrar módulos.
4. Cadastrar tipos de competência.
5. Cadastrar colaboradores.
6. Associar competências.
7. Definir níveis.
8. Registrar avaliações.
9. Consultar a matriz.
10. Editar registros.
11. Visualizar as métricas atualizadas.

## 36.2. Fluxo de pesquisa tradicional

Deverá ser possível:

1. Abrir a Skills Matrix.
2. Selecionar SentinelOne.
3. Selecionar AI Security.
4. Selecionar Apresentação Técnica.
5. Definir nível mínimo Autônomo.
6. Visualizar profissionais correspondentes.
7. Abrir um perfil.
8. Consultar competências.
9. Preparar uma mensagem.
10. Abrir o Microsoft Teams para um destinatário real cadastrado.

## 36.3. Fluxo de inteligência artificial

Deverá ser possível perguntar:

“Preciso de uma apresentação técnica de SentinelOne AI Security. Quem pode me ajudar?”

O sistema deverá:

1. Interpretar a solicitação.
2. Identificar fabricante e produto.
3. Identificar a competência.
4. Consultar o backend.
5. Consultar o banco de dados.
6. Identificar profissionais elegíveis.
7. Classificar os resultados.
8. Apresentar uma explicação.
9. Exibir cards dos profissionais.
10. Permitir visualizar perfis.
11. Preparar mensagem para Teams.
12. Abrir o Teams mediante ação do usuário.

## 36.4. Fluxo de ausência de cobertura

Quando não existirem profissionais capacitados, o sistema deverá:

- Informar a ausência;
- Explicar o critério utilizado;
- Diferenciar profissionais assistidos;
- Exibir alternativas parciais quando existirem;
- Nunca inventar resultados.

## 36.5. Qualidade visual

Todas as principais páginas deverão:

- Possuir visual consistente;
- Funcionar em Light Mode;
- Funcionar em Dark Mode;
- Possuir estados de loading;
- Possuir estados vazios;
- Possuir tratamento de erros;
- Ser responsivas;
- Possuir interações reais;
- Apresentar gráficos legíveis;
- Não apresentar navegação quebrada.

---

# 37. Documentação obrigatória

Crie os seguintes arquivos:

| Arquivo | Finalidade |
|---|---|
| PRODUCT_REQUIREMENTS.md | Requisitos deste documento |
| ARCHITECTURE.md | Arquitetura e decisões técnicas |
| DESIGN_SYSTEM.md | Identidade visual e componentes |
| DATABASE.md | Modelo de dados e relacionamentos |
| AI_ARCHITECTURE.md | Arquitetura do chatbot |
| INTEGRATIONS.md | Teams e integrações |
| SECURITY.md | Controles de segurança e limitações |
| DEPLOYMENT.md | Implantação interna |
| ROADMAP.md | Fases de implementação |
| PROGRESS.md | Estado atual do projeto |
| AGENTS.md | Instruções para agentes de desenvolvimento |
| README.md | Instalação e execução |

Mantenha a documentação atualizada.

O arquivo PROGRESS.md deverá indicar:

- Funcionalidades concluídas;
- Funcionalidades em desenvolvimento;
- Funcionalidades pendentes;
- Decisões tomadas;
- Limitações;
- Testes executados;
- Próximas prioridades.

Registre explicitamente que autenticação e RBAC individual estão fora do escopo atual.

---

# 38. Diretrizes de qualidade

Não implemente botões sem funcionalidade.

Não utilize gráficos com valores hardcoded como se fossem reais.

Não invente resultados da inteligência artificial.

Não apresente integrações simuladas como integrações funcionais.

Não implemente mecanismos de autenticação sem solicitação.

Não assuma que Microsoft Entra ID está disponível.

Não exponha a aplicação publicamente.

Não envie dados corporativos reais a provedores externos sem aprovação.

Não implemente funcionalidades comerciais.

Não introduza engenharia excessiva.

Não declare testes como executados se eles não foram executados.

Não declare funcionalidades concluídas sem implementação e validação.

Dê atenção especial à qualidade visual.

A aplicação deverá ter aparência de uma plataforma corporativa premium, mesmo sendo uma ferramenta de uso interno.

Evite padrões visuais genéricos de aplicações geradas por IA.

Utilize diferentes composições de:

- Cards;
- Tabelas;
- Dashboards;
- Diagramas;
- Painéis laterais;
- Gráficos;
- Estados de interação.

Mantenha consistência entre todas as páginas.

---

# 39. Prioridades do produto

A prioridade máxima deverá ser:

1. Skills Matrix.
2. AI Assistant.
3. People Directory.
4. Integração com Microsoft Teams.
5. Product Explorer.
6. Dashboard.
7. Knowledge Graph.
8. Product Coverage.
9. Skill Gap Analysis.
10. Administração.
11. Importação e exportação.
12. Certificações.
13. Learning Paths.
14. Relatórios avançados.

Embora o chatbot seja uma das principais experiências do produto, construa primeiro uma base de dados e um sistema de consulta confiáveis.

As funcionalidades devem continuar operacionais mesmo sem um provedor de IA.

---

# 40. Instrução final

Inicie o desenvolvimento do SkillRoute.

Utilize este documento como fonte principal dos requisitos.

Analise o ambiente disponível, as imagens de referência e as capacidades do Figma MCP.

Defina a arquitetura e o design system.

Crie a estrutura do projeto.

Configure o banco de dados.

Implemente uma primeira fatia funcional completa, conectando interface, backend e persistência.

Priorize a experiência visual e funcional da Skills Matrix, do People Directory e do Product Explorer, incluindo a capacidade de localizar especialistas e gerar contatos pelo Microsoft Teams.

Em seguida, implemente o AI Assistant e o Recommendation Engine.

Desenvolva as visualizações avançadas e os módulos gerenciais após estabelecer a base funcional.

Sempre que possível, execute a aplicação, teste os fluxos, capture screenshots, analise visualmente o resultado e corrija problemas.

Caso uma integração dependa de credenciais, permissões, infraestrutura ou informações ainda não disponíveis, implemente sua estrutura configurável, documente o requisito pendente e continue desenvolvendo as funcionalidades que não dependem dela.

Não interrompa todo o projeto pela ausência dessas informações.

O objetivo não é construir um SaaS comercial, uma rede social corporativa ou um sistema genérico de RH.

O objetivo é construir uma ferramenta interna moderna, altamente intuitiva e confiável que transforme o conhecimento técnico da equipe em informações úteis e acionáveis.

O resultado final deverá permitir que um colaborador descreva uma demanda, encontre os profissionais tecnicamente capacitados e entre em contato com eles em poucos segundos.