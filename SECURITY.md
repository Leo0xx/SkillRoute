# Fronteiras de segurança

**Acesso local por padrão ou via proxy privado opcional conforme README. Autenticação e RBAC individual estão fora do escopo atual.** Nenhuma verificação de modo identifica o operador. A origem dos eventos é o processo local, nunca uma pessoa autenticada. O diretório não representa contas de acesso.

- O servidor permite escrita HTTP apenas com APP_MODE=development, DEMO_DATA=true, APP_BASE_URL local HTTP e Host correspondente. A origem e o formato JSON são verificados no servidor. Outros modos, inclusive maintenance, bloqueiam essa rota. Host e Origin não substituem controle de rede ou autenticação.
- PostgreSQL é acessado pelo Prisma no servidor. Mutações validadas com Zod, listas explícitas de campos, chaves estrangeiras, unicidade, constraints e transação serializável. Avaliações e certificações com updatedAt divergente são recusadas. A inativação mantém relações e revisões.
- Sem CORS aberto. CSP básica bloqueia frames, plugins e origens externas. Scripts e estilos inline ainda são permitidos e o dev server requer eval. Política de referência no-referrer. As respostas de dados usam no-store.
- POST exige Content-Length e limita a 12.000 bytes declarados, exceto /api/assignments com até 128.000 bytes e /api/import com até 2.000.000 de bytes em JSON. O limite de 90 operações por minuto por categoria é global por processo. Não protege múltiplas réplicas. O proxy deve limitar corpo real, taxa e tempos. Em leitura, o servidor remove registros inativos, seus descendentes e eventos fora da projeção. Revisões verificam equipe, departamento, competência, tipo e ancestrais. Notas e evidências são omitidas da listagem geral e das revisões em leitura. Em leitura, e-mail, evidência, URL e identificador de credencial ficam ocultos. UPN e tenant só são enviados com Teams ligado fora da demonstração. A administração local exige os cadastros inativos para reativação.
- O seletor de logos só aceita chaves do manifesto do projeto, modo automático ou ícone neutro. O servidor rejeita caminhos arbitrários e chaves em produtos ou módulos. Os arquivos são recursos estáticos e não devem incluir dados restritos.
- O exportador CSV coloca células entre aspas, escapa aspas internas e neutraliza prefixos de fórmulas. O Excel trata texto explicitamente como string. Os dois arquivos podem conter nomes. Guarde-os como os dados originais. Não coloque informações pessoais sensíveis em texto livre.
- Não versionar .env, credenciais, backups ou dados corporativos. As capturas mostram somente dados fictícios. O provedor de IA e a abertura de contatos reais ficam desabilitados na instalação de demonstração.

## Importação e evidências

A interface de vínculos admite CSV simples na demonstração local. O navegador envia os dados para prévia e confirmação. O servidor valida os campos, recusa prefixos de fórmula, limita a mil linhas e não armazena o arquivo. Os eventos registram os fabricantes alterados por pessoa. O resumo SHA-256 detecta mudanças na prévia e não concede autorização. A operação exige a mesma política de escrita da administração.

O importador de avaliações lê somente CSV e XLSX no navegador. Use planilhas de origem conhecida e dados fictícios. O limite do arquivo é de 2.000.000 de bytes. Para XLSX há um limite de 150 entradas e soma de até 12 MB dos maiores tamanhos declarados entre comprimido e original por entrada. O leitor descompacta somente partes XML esperadas, rejeita caminhos suspeitos, arquivos binários de macros, DTD, declarações de entidade e fórmulas nas células da aba escolhida. Não executa macros ou fórmulas. O código prioriza compatibilidade com planilhas simples e não é um antivírus.

A seleção considera apenas abas visíveis, mas inclui linhas e colunas ocultas dentro da aba escolhida. Limites de 40 mil células por aba, 500 caracteres por valor, 200 colunas e 5 mil notas no lote. A prévia e a gravação enviam os valores mapeados em JSON. O servidor rejeita prefixos de fórmulas e não aceita validação enviada por planilha. O botão de relatório gera um arquivo local que precisa ser protegido. CSV, XLS, XLSX e XLSM locais foram incluídos nos arquivos de exclusão de Git e Docker. A única exceção Git é o CSV fictício de teste.

As evidências de certificação são textuais. Links de verificação exigem HTTPS sem usuário ou senha na URL. A aplicação não busca conteúdo remoto. Confirme o destino antes de abrir um link informado por terceiros.

## Diretório de atendimento

Apenas nomes, fotos e vínculos autorizados são importados na base privada local. O CSV e o ZIP devem estar fora do repositório, em diretório com permissão 700 e arquivo 600 ou equivalente. O laboratório aceita o caminho da amostra fictícia. Os testes com captura conferem a origem dos dados. Não copiar respostas, CSV exportado, logs com nomes ou capturas da base privada para Git, Figma, issues ou serviços externos.

O processo em 3200 força leitura HTTP, modo interno e integrações desligadas. Qualquer usuário ou processo com acesso à porta de loopback pode ler os nomes, fotos e vínculos. As buscas podem aparecer no histórico local do navegador. As bases compartilham o servidor PostgreSQL e a credencial local. A separação evita misturar o seed com os cadastros internos, mas o operador do banco ainda acessa todas as bases. Proteger também o volume, o diretório de backup e os arquivos exportados.

A importação privada do ZIP produz miniaturas de até 256 px sem EXIF. Nunca colocar o arquivo ou as fotos em public, Git, imagens Docker, registros de testes ou serviços externos. A API fornece as fotos com Cache-Control privado e no-store. O otimizador de imagens do Next.js está desativado para não compartilhar cópias em cache entre as instâncias. Preservar a restrição de acesso ao banco e a suas cópias de segurança.

## Acesso privado com DHCP

O serviço opcional exige HTTPS com TLS 1.2 ou superior, uma origem na faixa privada configurada e o certificado de cliente emitido para esta instalação. Valida a cadeia TLS e a impressão SHA-256 do certificado apresentado. A origem é o endereço real do socket. O IP atribuído pelo DHCP pode ser reutilizado por outro computador. Por isso, o proxy HTTP legado continua limitado a um único IP estável e não aceita intervalos.

O instalador emite um par servidor/cliente e descarta a chave da autoridade e a chave temporária sem senha do cliente. Verifique o SHA-256 antes de confiar na autoridade no perfil do Windows. O CER é público. Proteja o PFX e sua senha separadamente. O certificado identifica quem possui a chave, sem identificar a pessoa. Não há conta, SSO, RBAC ou revogação individual. Em caso de suspeita de cópia da chave, desative o serviço e faça nova emissão pelo [guia de VPN](README.md#operação-e-revogação).

O gateway valida Host e Origin, encaminha GET e HEAD e admite POST somente ao assistente local. Next e PostgreSQL permanecem no loopback. O acesso local direto continua sem certificado. A VPN e o firewall devem restringir a rota até o IP privado do servidor. Não tornar o serviço público nem registrar arquivos de credenciais ou endereços internos no Git.

## Antes de qualquer piloto

Aprovar o tratamento de dados, retenção e regras de acesso. Reduzir a projeção pública da API, limitar logs, configurar TLS, restringir hosts, substituir permissões inline por nonces, separar papéis do banco para consultas e migrações, testar restauração e realizar revisão de acessibilidade e segurança. Implantar controle de saída e segregação de manutenção. Usar read-only até haver uma decisão de identidade. Não expor publicamente nem confiar apenas em VPN ou em botões ocultos.
