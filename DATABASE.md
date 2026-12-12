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
  Assessment ||--|{ Revision : historico
  Employee ||--o{ Credential : obtem
  Catalog ||--o{ Credential : referente
```

Catalog representa uma árvore tipada de fabricantes, produtos e módulos e também áreas gerais. A relação pai-filho evita colunas nulas por profundidade. Aliases de pesquisa pertencem ao nó. Um tipo de atividade pode ser reutilizado em muitos nós. A meta e a obrigatoriedade ficam na competência. Uma única avaliação corrente por pessoa e competência. Ausência da linha significa não avaliado. Nível 0 é explícito. Cada alteração gera revisão e evento na mesma transação. Inativação preserva as chaves e o histórico. Datas em UTC.

Cobertura = competências obrigatórias que atingem a meta / competências obrigatórias. Sem denominador, mostrar “Não configurado”. Conta apenas colaboradores ativos, nível ≥ 3, validação vigente. Certificação não concede nível. Snapshots agregados são registros de instantes, nunca projeções de tendência.

O contrato físico é prisma/schema.prisma. A migração 0001_core inclui índices e restrições adicionais para raízes da árvore, níveis e metas positivas. Alterações de pai ou de vínculo de uma competência existente exigem novo item. A inativação de um departamento, equipe ou nó remove seus descendentes da projeção operacional, sem apagar registros. A revisão padrão ocorre em 365 dias. Alterar essa periodicidade afeta as próximas avaliações.

Revision captura nível, status, notas, evidência e data de revisão de cada versão. Activity registra operação, entidade, identificador, origem e instante. Snapshot guarda agregados globais por alteração. Os primeiros 15 pontos do seed são ilustrativos e exclusivos da demonstração. O último ponto e os posteriores são calculados na transação. Expiração pelo passar do tempo altera a consulta corrente, mas não gera um novo snapshot até a próxima gravação.

O seed não limpa nem sobrescreve uma base com departamentos, catálogo ou tipos existentes. Cria 25 pessoas, das quais 24 ativas, 4 equipes, 25 fabricantes, 23 produtos, um módulo, uma área geral, 16 tipos, 162 competências, 1.610 avaliações e 33 credenciais demonstrativas. Domínio de e-mail reservado example.com.

A migração `0002_vendor_logo` adiciona `Catalog.logoKey` opcional e uma restrição que só admite chaves em fabricantes. A chave identifica a arte no manifesto local em `src/domain/vendors.ts`. Nulo permite resolver pelo nome ou alias da marca. `none` força o ícone neutro. Uma chave explícita sobrevive a renomeações. Os dois arquivos Proofpoint representam um só vínculo. Produtos e módulos usam a identidade da raiz, sem duplicar o vínculo.

O comando `npm run db:vendors` valida a demonstração e, em uma transação, associa logos por nome quando a chave está vazia e acrescenta marcas ausentes. Os 14 fabricantes sem produtos podem receber cadastros posteriormente. Mantê-los vazios evita criar metas ou elevar a cobertura artificialmente. Nenhuma avaliação anterior é alterada.

A edição rápida exige o mesmo token de atualização da edição detalhada. Omissão de notas ou evidência conserva o valor anterior. Uma string vazia enviada pelo formulário completo limpa o campo. Cada revisão preserva o resultado da alteração.
