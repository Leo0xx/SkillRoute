# SkillRoute

Aplicação interna em português para encontrar pessoas com competências técnicas validadas, comparar requisitos e preparar uma conversa no Microsoft Teams. Versão 0.6.0 com diretório de atendimento por fabricante, demonstração independente e sem autenticação ou RBAC individual.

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

## Atualizar uma demonstração das versões 0.1 a 0.5

Faça backup conforme [DEPLOYMENT.md](DEPLOYMENT.md). Pare o servidor web, mantenha o banco ativo e use a mesma base local de demonstração. Confira APP_MODE=development e DEMO_DATA=true.

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run db:vendors
npm run dev
```

Com o mecanismo WebAssembly, substitua os dois comandos `npx prisma` por `PRISMA_SCHEMA_ENGINE_BINARY=/bin/false npx prisma generate` e `node prisma/deploy-wasm.mjs`. A extensão do exemplo associa as imagens locais e inclui fabricantes ausentes, sem recriar os produtos ou as notas. O script é exclusivo para a carga fictícia. As migrations alteram a estrutura. O comando db:vendors inclui também Arista Networks e Gigamon.

A primeira visita lê a preferência que o navegador informa e grava Claro ou Escuro neste perfil. Para acompanhar mudanças do dispositivo, selecione Sistema. Veja o catálogo [claro](docs/screenshots/vendors-light.png) e [escuro](docs/screenshots/vendors-dark.png).

## Diretório de cibersegurança

Use a mesma instalação local e mantenha o `.env` apontado para a base padrão `skillroute`. O comando `cyber` seleciona outro banco, usa a interface de loopback e bloqueia alterações HTTP, IA externa e Teams. A demonstração em 3000 continua independente. Os nomes reais e o CSV de origem ficam fora do repositório.

**Primeira instalação do diretório** — Crie a base uma única vez. Use o CSV autorizado em UTF-8 com cabeçalho `nome;fabricantes` e uma linha por pessoa. Separe fabricantes por vírgulas. Veja o [exemplo fictício](tests/fixtures/directory.csv). Mantenha o arquivo privado fora da pasta do projeto, com acesso restrito.

```bash
docker compose exec -T db createdb -U skillroute skillroute_cyber
npm run build
npm run cyber -- migrate
npm run cyber -- preview ../skillroute-local/equipe.csv
npm run cyber -- apply ../skillroute-local/equipe.csv
npm run cyber -- start
```

**Retomar** — Com a base e o build prontos, basta subir o serviço db e executar `npm run cyber -- start`. Acesse [o diretório local](http://127.0.0.1:3200). Para atualizar o código, pare o servidor em 3200, faça backup, gere o build e rode migrate antes de reiniciar. Use a alternativa de build com WebAssembly acima se necessário. Evite compartilhar o computador. Para acesso automático pela VPN, siga o [guia para Linux e Windows](#consulta-pela-vpn-sem-túnel-ssh). Quem tem acesso local pode consultar e exportar o diretório.

**Adicionar vínculos** — A prévia consulta a base já migrada. Mostra pessoas novas (added), vínculos novos (links), já existentes no arquivo e na base (unchanged) e omitidos que serão mantidos (preserved). Apenas apply grava. Divergência de grafia, ambiguidade ou cadastro inativo interrompem a operação. Reaplicar o mesmo arquivo preserva os vínculos existentes. Omitir uma linha não remove a atribuição. A identificação usa o nome completo, sem distinguir maiúsculas. Verifique homônimos e alterações de grafia antes de aplicar. Remoções e renomeações ainda exigem revisão manual.

**Testar sem dados reais** — Use a base de laboratório, também criada uma única vez. Os comandos abaixo usam o mesmo build e somente dados de teste.

```bash
docker compose exec -T db createdb -U skillroute skillroute_lab
ROSTER_LAB=true npm run cyber -- migrate
ROSTER_LAB=true npm run cyber -- apply tests/fixtures/directory.csv
ROSTER_LAB=true npm run cyber -- start
# Em outro terminal
ROSTER_LAB=true TEST_URL=http://127.0.0.1:3210 CAPTURE=true npm run test:e2e -- roster
```

Experimente “Quem atende Arista Network?” ou “Quem faz POC de Gigamon?”. A matriz de vínculos mostra as atribuições por fabricante. Competências dependem de avaliações. Confira o painel [claro](docs/screenshots/directory-light.png), [escuro](docs/screenshots/directory-dark.png), [móvel](docs/screenshots/directory-mobile.png) e a [matriz](docs/screenshots/directory-matrix.png). As capturas usam a equipe fictícia do laboratório.

### Fotos dos técnicos

No servidor com o diretório já populado, pare a instância em 3200, faça [backup da base privada](DEPLOYMENT.md) e atualize o código. Guarde o ZIP original fora do projeto, em pasta privada. Ajuste o caminho conforme necessário.

```bash
git pull --ff-only
npm ci
docker compose up -d --wait db
npm run build
npm run cyber -- migrate
npm run cyber -- photos "../skillroute-local/fotos tecnico.zip"
npm run cyber -- start
```

O ZIP deve conter uma foto por nome completo, por exemplo `Ana Costa.png`. O importador aceita PNG, JPEG e WebP estáticos em subpastas e ignora diferenças de acentos, espaços e caixa. Limites de 32 MiB para o ZIP, 64 MiB descompactados, 100 imagens, 16 MiB e 32 megapixels por imagem. Sem correspondência única entre as pessoas ativas, o lote inteiro é recusado. Repetir o mesmo ZIP não duplica registros. Para substituir uma foto, importe só a nova e recarregue a página. Pessoas omitidas conservam suas fotos. Não há upload pela web.

Se for ativar o serviço HTTPS a seguir, omita a última linha da sequência acima. O Git não transporta os dados privados. É necessário importar o arquivo uma vez em cada base do diretório. A demonstração e o laboratório usam iniciais.

## Experimentar o fluxo da demonstração

1. Abra Skills Matrix e filtre por SentinelOne, AI Security, Apresentação técnica e nível mínimo Autônomo. Em Filtros, selecione Validada.
2. Abra uma célula para consultar o histórico, alterar o nível ou acessar o perfil. No modo de árvore, expanda o produto.
3. Prepare o contato pelo Teams e edite a mensagem. Para os endereços fictícios a abertura é desabilitada.
4. Na visão geral, pergunte “Quem pode apresentar SentinelOne AI Security?” e depois “E quem poderia fazer uma POC?”. Teste “Implementação de Delinea EPM” para o caso sem cobertura.
5. Em Cadastros, crie fabricantes, produtos, módulos, atividades e colaboradores. Cadastre a competência vinculando item e tipo. Registre a avaliação na matriz. Use Ctrl + K ou Cmd + K para navegar.
6. Em Produtos, abra um fabricante sem produtos e use Cadastrar primeiro produto. Para escolher ou remover um logo, edite o fabricante em Cadastros.
7. Em Skills Matrix, escolha as pessoas em Colunas, mude o agrupamento, abra o [mapa por fabricante](docs/screenshots/map-vendors.png) e clique nas células. Em Tabela, ative Edição rápida e selecione a célula, ou pressione F2. Edite o nível e a validação na [janela da célula](docs/screenshots/matrix-edit-1440.png). Esc cancela. Use as setas para navegar, Home e End para os extremos da linha e Ctrl ou Cmd com essas teclas para os extremos da tabela. Enter no modo de consulta abre o histórico.
8. No assistente, experimente “POC de SentinelOne AI Security e demonstração de AI SIEM”. Em Filtros da consulta, selecione equipe ou certificação vigente e envie uma nova pergunta.
9. Pergunte “Quem faz POC de Identity Security?” e [escolha o fabricante](docs/screenshots/assistant-choice.png). Experimente “E na Delinea?” depois de escolher SentinelOne. No laboratório do diretório, consulte “Quais fabricantes Bruno Lima atende?” para ver o perfil e as marcas.

## Gestão na demonstração

Use somente dados fictícios em 3000. As opções de manutenção exigem o modo de desenvolvimento. A porta 3200 continua restrita a consultas.

- Em [Vínculos](docs/screenshots/assignments.png), selecione um técnico, marque os fabricantes de cibersegurança, revise a diferença e confirme. A mudança atualiza o perfil, a busca e a matriz de vínculos. Atribuir um fabricante não avalia uma competência.
- Para vários técnicos, escolha **Importar CSV** e baixe o modelo preenchido com os vínculos atuais. Use UTF-8, até 100 KB e mil linhas de dados. O cabeçalho aceita `id;nome;fabricantes` em qualquer ordem. O ID é opcional e resolve homônimos. Separe os fabricantes da mesma pessoa por vírgula. Campos podem estar entre aspas duplas, sem aspas, quebras de linha ou ponto e vírgula no conteúdo. Use pessoas e fabricantes ativos já cadastrados.
- O padrão é adicionar. A substituição afeta apenas as pessoas com fabricantes preenchidos. Uma pessoa omitida ou com a lista em branco preserva seus vínculos. Para limpar todos, use a edição individual. Verifique a [prévia](docs/screenshots/assignments-review.png) e confirme as remoções explicitamente. Se o estado mudar antes de confirmar, recarregue e revise.
- Em [Certificações](docs/screenshots/credentials.png), filtre por pessoa, fabricante ou situação. Cadastre, edite, valide ou arquive o registro. Reative pelo módulo Cadastros. A evidência é textual. O prazo inclui o dia do vencimento em Brasília. Confira também a [versão escura](docs/screenshots/credentials-dark.png) e [móvel](docs/screenshots/credentials-mobile.png).
- Em [Atividades](docs/screenshots/activity.png) ou Histórico do perfil, consulte as alterações por origem, tipo ou pessoa. A seta de **Exportar CSV** oferece Excel nas matrizes, certificações, cobertura e lacunas, com a seleção em uso.

## Importar avaliações

Acesse [Skills Matrix → Importar](http://127.0.0.1:3000/skills?view=import) na demonstração. Faça um backup da base antes de alterar dados. Use apenas dados fictícios. O escopo do arquivo é independente dos filtros da tela anterior.

1. Baixe um dos [modelos CSV](docs/screenshots/import-start.png) ou use a própria exportação da matriz. São aceitos CSV em UTF-8 com vírgula ou ponto e vírgula e XLSX com valores simples. Se houver várias abas visíveis, selecione uma. A primeira linha preenchida é o cabeçalho. Remova fórmulas e linhas que não deseja importar, inclusive as ocultas.
2. [Mapeie as colunas](docs/screenshots/import-columns.png). No formato matriz, selecione a coluna de competências e use os nomes dos colaboradores nas demais. No formato tabular, associe colaborador, competência e nível. Identifique uma pessoa por nome, e-mail ou `#ID`. Identifique a competência por `#ID` ou pelo caminho exato do modelo, como `SentinelOne › AI Security · Apresentação técnica`. IDs são locais a cada banco.
3. Use os níveis 0 a 4 ou os nomes da legenda. O zero é uma avaliação e uma célula em branco é ignorada. O padrão cria somente notas ausentes. Também é possível atualizar as existentes ou fazer as duas operações.
4. Confira a [revisão](docs/screenshots/import-review.png) e o [resultado no celular](docs/screenshots/import-mobile.png). Os indicadores filtram a lista. Repetições idênticas são ignoradas. Conflitos, valores inválidos e cadastros ausentes bloqueiam o lote completo. Baixe o relatório CSV, ajuste o arquivo e repita a prévia.
5. Autorize explicitamente as substituições e confirme a importação. Notas novas e alteradas ficam em **Aguardando validação**. As que mantêm o mesmo nível preservam o status e o prazo. Consulte Atividades pelas origens Matriz CSV ou Matriz XLSX. Um conflito de versão exige nova revisão.

Limites por lote de 2 MB para o arquivo e de 2 MB para o JSON convertido, 5.000 notas, 5.000 linhas de dados e 200 colunas. Há limites adicionais para o conteúdo do XLSX em [SECURITY.md](SECURITY.md). Divida planilhas maiores. A ferramenta não cria pessoas ou competências automaticamente.

## Verificação

```bash
npm run typecheck
npm test
npm run benchmark
npm run build
# Com o servidor local ativo em outro terminal
npx playwright install chromium
npm run test:e2e
E2E_A11Y=true npm run test:e2e -- --grep "WCAG automático"
```

O benchmark mede algoritmos em memória com dados sintéticos. A análise automática de acessibilidade cobre uma seleção de páginas e temas. O Playwright também aceita o Chromium do sistema e a variável CHROMIUM. O comando padrão não grava dados. Use TEST_URL para outra origem. O teste de escrita requer E2E_WRITE=true, modo de desenvolvimento e **base descartável recém-semeada**. Para o teste de recusa de gravação, use E2E_READONLY=true com a instância em leitura. CAPTURE=true registra imagens em docs/screenshots.

### Teste opcional de volume

O cenário de volume **altera mil notas**. Use exclusivamente uma base descartável de demonstração, com ao menos mil avaliações ativas. O exemplo assume o banco principal local chamado skillroute, sem parâmetros na URL. Mude o sufixo nos dois comandos se já existir uma base de teste com esse nome. Com o build pronto, execute em um terminal separado.

```bash
docker compose exec -T db createdb -U skillroute skillroute_volume &&
(
  set -a
  source .env
  set +a
  export DATABASE_URL="${DATABASE_URL}_volume"
  export APP_MODE=development DEMO_DATA=true APP_BASE_URL=http://127.0.0.1:3011
  node prisma/deploy-wasm.mjs && npx tsx prisma/seed.ts &&
    npm run start -- -p 3011
)
# Em outro terminal
TEST_URL=http://127.0.0.1:3011 E2E_WRITE=true E2E_VOLUME=true npm run test:e2e -- volume.spec.ts
```

## Referências

- [Estado, validação e próximos passos](PROGRESS.md) · [Roadmap](ROADMAP.md) · [Requisitos](PRODUCT_REQUIREMENTS.md)
- [Arquitetura](ARCHITECTURE.md) · [Dados e ERD](DATABASE.md) · [Assistente](AI_ARCHITECTURE.md) · [Integrações](INTEGRATIONS.md)
- [Sistema visual](DESIGN_SYSTEM.md) · [Figma](https://www.figma.com/design/rbj01eCALW7CggZKZx1Hsv?node-id=3-2) · [Capturas](docs/screenshots)
- [Segurança](SECURITY.md) · [Operação e containers](DEPLOYMENT.md) · [Manutenção do código](AGENTS.md)

## Consulta pela VPN sem túnel SSH

**Uso diário** — Conecte a VPN e abra o favorito `https://IP-PRIVADO-DO-SERVIDOR:3200`. Use **https://** explicitamente. Se o navegador pedir, selecione o certificado “SkillRoute dispositivo”. O cliente pode receber outro endereço a cada conexão, desde que esteja na faixa configurada. O IP do servidor deve permanecer fixo.

### 1. Preparar o servidor uma vez

Para uma instalação existente em Linux com systemd de usuário, Node 24.2 ou superior, OpenSSL 3, Docker Compose v2 e banco local já populado. Use a conta habitual com acesso ao Docker. O acesso por IP exige que a VPN preserve a origem do cliente. Confirme a faixa do DHCP vista pelo servidor e restrinja a entrada TCP 3200 à mesma faixa no firewall. Mantenha o PostgreSQL no loopback. Não faça redirecionamento de portas na internet.

Pare pelo terminal os processos antigos de `cyber -- start` e `vpn.mjs` com Ctrl+C. Para atualizar o projeto e carregar as fotos, siga [Fotos dos técnicos](#fotos-dos-técnicos) até a importação, sem iniciar o servidor manual. Se já atualizou e fez o build, não precisa repetir.

Os endereços abaixo são fictícios. Troque o primeiro pelo endereço privado **do servidor** e o segundo pela **faixa dos clientes da VPN**. O formato aceita o último octeto final ou o endereço final completo, ambos inclusivos, na mesma sub-rede /24. Por exemplo, `10.0.0.100-200` libera apenas as origens entre `10.0.0.100` e `10.0.0.200`, ainda sujeitas ao certificado.

```bash
cd ~/SkillRoute
ip -4 -brief address
npm run vpn -- setup 192.168.1.10 10.0.0.100-200
```

Execute em terminal privado sem gravação. Guarde a senha do PFX que aparece uma única vez e o SHA-256 do CER. O comando cria as credenciais sob `~/.config/skillroute-vpn/` com permissão restrita. Não sobrescreve uma configuração existente e não abre a porta.

### 2. Instalar os certificados uma vez no Windows

Use SFTP, por exemplo WinSCP, para trazer **somente** `SkillRoute.cer` e `SkillRoute.pfx` dessa pasta ao computador autorizado. Nunca transfira `server.key`. Abra o PowerShell na pasta recebida e compare o resultado abaixo com o SHA-256 exibido no servidor antes de instalar.

```powershell
(Get-FileHash .\SkillRoute.cer -Algorithm SHA256).Hash
```

1. Se os valores coincidirem e a política da empresa permitir uma autoridade local, abra `SkillRoute.cer`. Em **Instalar certificado**, selecione **Usuário atual** e **Autoridades de Certificação Raiz Confiáveis**. Isso adiciona confiança ao perfil do Windows. Em equipamento gerenciado, siga a política da TI. Não ignore alertas de certificado.
2. Abra `SkillRoute.pfx` com **Usuário atual**, informe a senha e escolha **Pessoal**. Mantenha desmarcada a opção de exportar a chave. Feche e abra novamente o Edge ou o Chrome.
3. O PFX com a senha permite reproduzir o acesso. Após testar, remova as cópias de transporte do PFX no servidor e no computador conforme a política da empresa. O serviço precisa dos demais arquivos gerados.

### 3. Iniciar automaticamente

No Linux, na pasta do projeto, use a mesma conta da etapa 1. O último comando deve mostrar `Linger=yes`.

```bash
npm run vpn -- install
loginctl enable-linger "$USER"
loginctl show-user "$USER" -p Linger
```

Se o sistema pedir privilégios para habilitar o linger, solicite esse ajuste à administração. O linger mantém o gerenciador de serviços da sua conta ativo sem sessão aberta. O Docker também precisa iniciar com o Linux. O serviço roda o diretório e o acesso HTTPS juntos. Não inicie um segundo processo na porta 3200.

Conecte a VPN e abra, por exemplo, `https://192.168.1.10:3200`. Salve o endereço completo nos favoritos. Valide com o terminal fechado e após reconectar a VPN. Para testar sem instalar a unidade, use `npm run cyber -- secure` depois das etapas 1 e 2 e pare com Ctrl+C antes de instalar.

### Operação e revogação

- **Estado** — `systemctl --user status skillroute-vpn` e `journalctl --user -u skillroute-vpn -n 40 --no-pager`. O comando `npm run vpn -- check` verifica apenas o diretório local e o modo de leitura. Teste o endereço HTTPS no computador autorizado para verificar o caminho completo.
- **Atualização** — `systemctl --user stop skillroute-vpn`, backup, atualização do código, `npm ci`, `npm run build`, `npm run cyber -- migrate` e `systemctl --user start skillroute-vpn`. Não repita a emissão de certificados a cada atualização.
- **Interromper o acesso e desativar a inicialização** — `systemctl --user disable --now skillroute-vpn`. Isso também para o diretório local, preservando o banco. Para consulta somente no servidor, volte a `npm run cyber -- start`.
- **Perda do dispositivo, troca de servidor ou renovação** — Desative o serviço imediatamente. Retire a configuração antiga de uso movendo `~/.config/skillroute-vpn` para uma pasta privada de quarentena. Remova do Windows apenas os certificados correspondentes à emissão antiga. Repita as três etapas. Os certificados do servidor e cliente valem 365 dias. A emissão nova recusa o PFX antigo.
- **Diagnóstico** — Falha TLS indica, entre outras causas, PFX ausente ou expirado, autoridade não confiável ou IP incorreto. Erro 403 pode indicar origem fora da faixa, NAT, certificado diferente do esperado ou Host inválido. Em caso de NAT compartilhado, revise a rota com a equipe de rede antes de ampliar o acesso. Consulte [operação](DEPLOYMENT.md) e [segurança](SECURITY.md).

O modo manual anterior `node scripts/vpn.mjs <IP-servidor> <IP-cliente>` usa HTTP e exige IP fixo exclusivo em VPN criptografada. É incompatível com a faixa DHCP. O modo automático usa somente HTTPS com certificado obrigatório. Os testes locais usam `node --test tests/vpn.test.mjs` com a porta de loopback 3200 livre.

## Atualização do diretório pelo PuTTY

Para Ubuntu com o serviço de usuário skillroute-vpn ativo, branch main limpa, Node 24, Docker Compose e banco skillroute_cyber local. Execute com a conta da instalação, sem sudo. Mantenha a sessão aberta até terminar. Reserve espaço para o dump, o build e as dependências anteriores.

Na primeira vez, carregue o atualizador sem alterar o código em execução. O próprio script aplica a atualização.

```bash
cd ~/SkillRoute &&
git fetch origin main &&
git show FETCH_HEAD:scripts/update.sh > .git/skillroute-bootstrap.sh &&
bash .git/skillroute-bootstrap.sh
```

Nas próximas vezes, de qualquer pasta, execute apenas

```bash
~/SkillRoute/scripts/update.sh
```

O script compara a revisão instalada em .next/skillroute-revision com origin/main. Sem marcador, recompila mesmo após um pull manual, reinstala as dependências e verifica migrações pendentes. Depois, executa npm ci e migrações conforme os arquivos alterados. Se a versão já estiver instalada, verifica o serviço sem interrompê-lo. O serviço fica indisponível durante a compilação. Aguarde a confirmação e confira o HTTPS no navegador. O teste automático consulta o diretório local em leitura, sem usar o certificado pessoal.

Consulte DEPLOYMENT.md para backup e recuperação. Teste o fluxo isolado com `bash tests/update.sh` e a VPN com `node --test tests/vpn.test.mjs` em ambiente de desenvolvimento.
