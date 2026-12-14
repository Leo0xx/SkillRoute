# Operação local e preparação para uso interno

A instalação inicial, incluindo criação do .env e carga fictícia, está no README. Não há deployment público. Não apontar a demonstração para dados de funcionários reais.

## Configuração do processo

| Variável | Comportamento |
| --- | --- |
| POSTGRES_PASSWORD | Senha aleatória do banco local. Use caracteres hexadecimais para interpolar na URL sem escape adicional. |
| DATABASE_URL | Conexão usada pelo Prisma. No host, use 127.0.0.1:5439. No Compose, web usa db:5432. |
| APP_MODE | development habilita escrita apenas com dados demo, endereço local e origem exata. read-only e valores desconhecidos negam escrita. |
| APP_BASE_URL | Origem completa, sem barra final. O POST do assistente também exige essa origem. |
| DEMO_DATA | true permite a carga local e impede ativação de chats reais. |
| AI_* | Provedor opcional desligado. Consulte AI_ARCHITECTURE.md antes de configurar. |
| TEAMS_* | Consulte INTEGRATIONS.md. O contêiner de consulta mantém o envio externo desativado. |

Não há endpoint de manutenção de rede. Até haver política aprovada, qualquer manutenção deve ocorrer em ambiente segregado sob controle de infraestrutura. Para demonstração local use o servidor de desenvolvimento. Para piloto com dados aprovados será necessário definir um processo administrativo restrito. O app não implementa autenticação ou RBAC individual.

## Segundo processo local em contêiner

Depois de criar e popular o banco no host, use Docker BuildKit com memória para compilação do Next.js. O serviço web é opcional e só publica a porta de leitura no loopback.

```bash
docker compose --profile web up -d --build web
docker compose ps
docker compose logs --tail=50 web db
curl -fsS http://127.0.0.1:3100/api/data -o /dev/null
docker compose --profile web stop web
```

Se o proxy interno utiliza CA própria, forneça apenas o certificado público no segredo de build, com CORP_CA apontando para o PEM local. O segredo não é copiado para a imagem final.

```bash
docker build --secret id=proxy_ca,src="$CORP_CA" -t skillroute-web .
docker compose --profile web up -d --no-build web
```

Para atualizar, faça backup, revise a mudança de versão, instale com npm ci, gere o cliente e aplique `npx prisma migrate deploy`. Alternativa para o ambiente sem engine nativo após gerar o cliente é `node prisma/deploy-wasm.mjs`. Não repita a carga de demonstração em bases internas. Reconstrua a imagem e verifique API, leitura e logs antes de liberar. Em caso de falha, reverta para a imagem compatível e valide a restauração em nova base. Pare os serviços com `docker compose --profile web down` preservando o volume.

## Backup e restauração de ensaio

Manter cópia criptografada em diretório restrito fora do repositório. No exemplo, BACKUP_DIR aponta para esse diretório. Usar nome de base novo a cada ensaio.

```bash
umask 077
backup="${BACKUP_DIR:?Defina o diretório}/skillroute-$(date +%Y%m%d-%H%M%S).dump"
docker compose exec -T db pg_dump -Fc -U skillroute skillroute > "$backup"
docker compose exec -T db createdb -U skillroute skillroute_restore
docker compose exec -T db pg_restore --no-owner --exit-on-error -U skillroute -d skillroute_restore < "$backup"
docker compose exec -T db psql -U skillroute -d skillroute_restore -c 'SELECT count(*) FROM "Assessment";'
```

## Diagnóstico e rede

- Erro 503 na leitura pode indicar banco indisponível ou sem schema. Conferir healthcheck, senha original do volume, migrations e logs. Trocar apenas a variável de senha não altera uma base existente.
- Erro 403 em POST pode indicar modo de leitura ou divergência de Host, protocolo, porta ou Origin. Não flexibilizar CORS.
- Se não houver dados após a preparação, conferir DEMO_DATA, APP_MODE e se a base já continha registros.
- Antes de um piloto, direcionar DNS privado ao reverse proxy aprovado, com TLS corporativo, limites de requisição e regras de acesso de rede. Remover publicação da porta do banco, separar credenciais de migração, revisar cabeçalhos e encaminhar somente a aplicação. Não confiar em cabeçalhos de proxy de origem não autorizada. Validar restauração e o checklist de SECURITY.md. Essas etapas de infraestrutura não foram executadas em rede corporativa.

## Instâncias locais a partir da versão 0.3

O diretório local usa a base skillroute_cyber na porta HTTP 3200. O laboratório usa skillroute_lab e 3210. O procedimento de criação e atualização está no [README](README.md). Os dois processos precisam do build de produção. Pare as instâncias antes de substituir o build. O perfil web do Compose continua destinado à demonstração em leitura. O comando cyber utiliza o Node no host e PostgreSQL local.

Faça backup de cada base separadamente, com o nome correto no comando pg_dump. O exemplo de backup acima cobre apenas a demonstração. Para o diretório, guardar o CSV autorizado permite reconstruir a lista inicial em caso de perda do ambiente. O arquivo inicial não recupera IDs e histórico de alterações. Não excluir o volume compartilhado para reiniciar um ambiente de testes.

## Atualização para a versão 0.4

Após o backup, pare as instâncias da aplicação, mantenha o banco ativo e atualize as dependências pelo lockfile. Aplique as quatro migrações na demonstração e gere o build seguindo o README. Para cada diretório já instalado, execute `npm run cyber -- migrate`, com `ROSTER_LAB=true` apenas para o laboratório. A prévia agora exige banco migrado. A atualização não requer reimportação nem seed do diretório. Inicie cada instância em sua porta e verifique a projeção de leitura antes de usar. A imagem web antiga exige novo build.

## Atualização da versão 0.4 ou 0.5 para 0.6

Com as quatro migrações já aplicadas, não há mudança de schema. Após o backup, pare as instâncias web, atualize as dependências com npm ci e gere novamente o build. Não recarregue a equipe. A etapa de importação de notas é exclusiva da demonstração local. Para ensaio de volume use uma base descartável conforme README. Continue mantendo o diretório real somente em leitura e em loopback.

O diretório aceita um proxy opcional para um cliente VPN exclusivo. Consulte a seção de VPN no README antes de ativar. O processo local permanece restrito ao loopback.
