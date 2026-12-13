# Fronteiras de segurança

**Acesso exclusivamente local. Autenticação e RBAC individual estão fora do escopo atual.** Nenhuma verificação de modo identifica o operador. A origem dos eventos é o processo local, nunca uma pessoa autenticada. O diretório não representa contas de acesso.

- O servidor permite escrita HTTP apenas com APP_MODE=development, DEMO_DATA=true, APP_BASE_URL local HTTP e Host correspondente. A origem e o formato JSON são verificados no servidor. Outros modos, inclusive maintenance, bloqueiam essa rota. Host e Origin não substituem controle de rede ou autenticação.
- PostgreSQL é acessado pelo Prisma no servidor. Mutações validadas com Zod, listas explícitas de campos, chaves estrangeiras, unicidade, constraints e transação serializável. Avaliações com updatedAt divergente são recusadas. A inativação mantém relações e revisões.
- Sem CORS aberto. CSP básica bloqueia frames, plugins e origens externas. Scripts e estilos inline ainda são permitidos e o dev server requer eval. Política de referência no-referrer. As respostas de dados usam no-store.
- POST exige Content-Length e limita a 12.000 bytes declarados. O limite de 90 operações por minuto por categoria é global por processo. Não protege múltiplas réplicas. O proxy deve limitar corpo real, taxa e tempos. Em leitura, o servidor remove registros inativos, seus descendentes e eventos fora da projeção. Revisões verificam equipe, departamento, competência, tipo e ancestrais. Notas e evidências são omitidas da listagem geral e das revisões em leitura. O diretório ativo ainda inclui e-mail e UPN. A administração local exige os cadastros inativos para reativação.
- O seletor de logos só aceita chaves do manifesto do projeto, modo automático ou ícone neutro. O servidor rejeita caminhos arbitrários e chaves em produtos ou módulos. Os arquivos são recursos estáticos e não devem incluir dados restritos.
- O exportador coloca células entre aspas, escapa aspas internas e neutraliza prefixos de fórmulas. Não há upload nesta etapa. Não coloque informações pessoais sensíveis em texto livre.
- Não versionar .env, credenciais, backups ou dados corporativos. As capturas mostram somente dados fictícios. O provedor de IA e a abertura de contatos reais ficam desabilitados na instalação de demonstração.

## Diretório de atendimento

Apenas nomes e vínculos autorizados são importados na base privada local. O CSV deve estar fora do repositório, em diretório com permissão 700 e arquivo 600 ou equivalente. O laboratório aceita o caminho da amostra fictícia. Os testes com captura conferem a origem dos dados. Não copiar respostas, CSV exportado, logs com nomes ou capturas da base privada para Git, Figma, issues ou serviços externos.

O processo em 3200 força leitura HTTP, modo interno e integrações desligadas. Qualquer usuário ou processo com acesso a essa porta pode ler os nomes e vínculos. As buscas podem aparecer no histórico local do navegador. As bases compartilham o servidor PostgreSQL e a credencial local. A separação evita misturar o seed com os cadastros internos, mas o operador do banco ainda acessa todas as bases. Proteger também o volume, o diretório de backup e os arquivos exportados.

## Antes de qualquer piloto

Aprovar o tratamento de dados, retenção e regras de acesso. Reduzir a projeção pública da API, limitar logs, configurar TLS, restringir hosts, substituir permissões inline por nonces, separar papéis do banco para consultas e migrações, testar restauração e realizar revisão de acessibilidade e segurança. Implantar controle de saída e segregação de manutenção. Usar read-only até haver uma decisão de identidade. Não expor publicamente nem confiar apenas em VPN ou em botões ocultos.
