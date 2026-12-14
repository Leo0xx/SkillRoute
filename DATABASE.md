# Modelo relacional

```mermaid
erDiagram
  Department ||--o{ Team : inclui
  Team ||--o{ Employee : possui
  Catalog o|--o{ Catalog : pai
  Catalog ||--o{ Competency : escopo
  SkillType ||--o{ Competency : atividade
  Competency ||--o{ Assessment : recebe
  Employee ||--o{ Assessment : realiza
  Employee ||--o{ VendorAssignment : atende
  Catalog ||--o{ VendorAssignment : fabricante
  Assessment ||--|{ Revision : historico
  Employee ||--o{ Credential : obtem
  Employee ||--o| EmployeePhoto : retrato
  Catalog ||--o{ Credential : referente
```

Catalog representa uma árvore tipada de fabricantes, produtos e módulos e também áreas gerais. A relação pai-filho evita colunas nulas por profundidade. Aliases de pesquisa pertencem ao nó. Um tipo de atividade pode ser reutilizado em muitos nós. A meta e a obrigatoriedade ficam na competência. Uma única avaliação corrente por pessoa e competência. Ausência da linha significa não avaliado. Nível 0 é explícito. Cada alteração gera revisão e evento na mesma transação. Inativação preserva as chaves e o histórico. Datas em UTC.

Cobertura = competências obrigatórias que atingem a meta / competências obrigatórias. Sem denominador, mostrar “Não configurado”. Conta apenas colaboradores ativos, nível ≥ 3, validação vigente. Certificação não concede nível. Snapshots agregados são registros de instantes, nunca projeções de tendência.

O contrato físico é prisma/schema.prisma. A migração 0001_core inclui índices e restrições adicionais para raízes da árvore, níveis e metas positivas. Alterações de pai ou de vínculo de uma competência existente exigem novo item. A inativação de um departamento, equipe ou nó remove seus descendentes da projeção operacional, sem apagar registros. A revisão padrão ocorre em 365 dias. Alterar essa periodicidade afeta as próximas avaliações.

Revision captura nível, status, notas, evidência e data de revisão de cada versão. Activity registra operação, entidade, identificador, origem e instante. Snapshot guarda agregados globais por alteração. Os primeiros 15 pontos do seed são ilustrativos e exclusivos da demonstração. O último ponto e os posteriores são calculados na transação. Expiração pelo passar do tempo altera a consulta corrente, mas não gera um novo snapshot até a próxima gravação.

O seed não limpa nem sobrescreve uma base com departamentos, catálogo ou tipos existentes. Cria 25 pessoas, das quais 24 ativas, 4 equipes, 27 fabricantes, 23 produtos, um módulo, uma área geral, 16 tipos, 162 competências, 1.610 avaliações e 33 credenciais demonstrativas. Domínio de e-mail reservado example.com.

A migração `0002_vendor_logo` adiciona `Catalog.logoKey` opcional e uma restrição que só admite chaves em fabricantes. A chave identifica a arte no manifesto local em `src/domain/vendors.ts`. Nulo permite resolver pelo nome ou alias da marca. `none` força o ícone neutro. Uma chave explícita sobrevive a renomeações. Os dois arquivos Proofpoint representam um só vínculo. Produtos e módulos usam a identidade da raiz, sem duplicar o vínculo.

O comando `npm run db:vendors` valida a demonstração e, em uma transação, associa logos por nome quando a chave está vazia e acrescenta marcas ausentes. Os 16 fabricantes sem produtos podem receber cadastros posteriormente. Mantê-los vazios evita criar metas ou elevar a cobertura artificialmente. Nenhuma avaliação anterior é alterada.

A edição rápida exige o mesmo token de atualização da edição detalhada. Omissão de notas ou evidência conserva o valor anterior. Uma string vazia enviada pelo formulário completo limpa o campo. Cada revisão preserva o resultado da alteração.

## Diretório e migração 0003_vendor_assignments

E-mail e UPN são opcionais e permanecem únicos quando informados. A chave primária de VendorAssignment é o par employeeId e vendorId. Um índice reverso atende consultas por fabricante. A chave estrangeira composta para Catalog e as restrições de tipo e escopo rejeitam vínculos com descendentes e fabricantes fora da seleção. O escopo é decidido na raiz. A árvore inteira continua pesquisável.

O diretório importa a taxonomia compartilhada com 27 fabricantes. ExaGrid, Lenovo, Nutanix, Parallels, Veeam e Zadara recebem inScope falso somente no diretório e no laboratório. Dos 23 produtos da taxonomia, 15 pertencem a fabricantes em escopo. As 105 combinações iniciais desses produtos com sete atividades são opcionais. A carga não inclui avaliações, notas, credenciais, contatos, metas obrigatórias ou períodos anteriores. Uma equipe genérica agrupa as pessoas até haver uma estrutura organizacional confirmada.

O importador valida o arquivo completo, recusa duplicatas e resolve aliases pelo manifesto de marcas. O modo apply usa transação serializável, exige banco vazio ou inicializado pelo diretório e recusa identidades ambíguas, inativas ou em outra equipe. A importação é aditiva. Eventos e snapshots são gravados quando pessoas ou vínculos são adicionados. A prévia consulta o banco e conta inclusões, vínculos repetidos e omitidos. A CLI grava um evento por lote na equipe. A edição HTTP na demonstração registra inclusões e remoções por pessoa na mesma transação das alterações e do snapshot.

## Certificações e migração 0004_credential_validation

Credential ganhou identifier, verificationUrl, evidence, validated e updatedAt. A validação começa falsa. A migração marca como validados registros de formação do exemplo com domínio example.com e evento de demonstração, exceto Formação 3. A carga nova inclui casos pendentes. Não há inferência de nota. Pessoa e item do catálogo permanecem fixos na edição. A alteração exige a versão lida e grava um evento.

A emissão e a expiração são dias de calendário. O vencimento vale até o fim do dia em America/Sao_Paulo. A ordem de classificação é arquivada, expirada, aguardando validação, sem vencimento, próxima do vencimento (até 30 dias) e ativa. A renovação requer atualizar ou cadastrar a credencial. A tabela Activity registra ações sobre credenciais e vínculos. Somente avaliações possuem versões completas em Revision.

## Importação de avaliações na versão 0.6

O schema continua na migração 0004. O par pessoa e competência identifica uma avaliação. As decisões passam pela projeção de pessoas e competências ativas. Cabeçalhos e nomes são comparados sem diferença de caixa ou acentos. Homônimos exigem e-mail ou identificador inequívoco. Alterações usam updatedAt na prévia para verificar concorrência. Mudar a validade da competência antes de confirmar também invalida a prévia.

Uma nota nova ou modificada recebe a data da operação, o prazo de revisão da competência e status pending. A nota anterior continua em Revision. Evidências e observações existentes são mantidas. Notas de mesmo nível, campos vazios e repetições idênticas não geram eventos. O lote inteiro é revertido em caso de falha. O arquivo não é armazenado no PostgreSQL.

## Migração 0005_employee_photo

EmployeePhoto armazena uma miniatura WebP opcional por pessoa. A chave employeeId referencia Employee com remoção em cascata. O banco limita o conteúdo binário a 512 KiB. O importador associa nomes completos em transação serializável e registra um evento por imagem alterada. Fotos não afetam as métricas nem os vínculos. A rota de dados informa somente IDs com foto. A consulta individual verifica se pessoa, equipe e departamento continuam ativos.
