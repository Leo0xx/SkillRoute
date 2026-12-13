# Busca conversacional

O assistente é uma consulta sobre a matriz. Funciona em português sem serviço externo. Na demonstração, a faixa “Sem LLM” identifica o interpretador por termos. A conversa vive apenas na memória do componente React. Ao sair da tela ou iniciar nova conversa, o histórico é descartado.

## Caminho da pergunta

1. A visão geral envia o texto à tela de conversa sem colocá-lo na URL. A rota POST /api/assistant aceita até 500 caracteres e um contexto curto de IDs.
2. O servidor lê o catálogo e as avaliações no PostgreSQL. O interpretador local normaliza acentos, procura nomes e aliases cadastrados e associa termos como POC e demo a tipos. Se houver nomes idênticos, pede o fabricante. “E quem pode fazer uma POC?” reutiliza o produto. A consulta por lacunas usa diretamente as metas.
3. Para cada combinação de item e atividade, o motor exige colaborador ativo, avaliação validada, vigente e nível mínimo 3, ou 4 para especialista. Sem atividade explícita, usa a melhor atividade elegível naquele escopo. O cartão mostra exatamente qual foi usada.
4. Ordenação por quantidade de requisitos atendidos, menor nível entre os atendidos, data da primeira competência, número de credenciais pertinentes e ID. Resultados parciais são identificados. O motor não infere carga, disponibilidade nem mérito profissional geral.
5. O navegador apresenta cartões React com links para o perfil, comparação e contato. Destinatários e mensagem não vêm do provedor.

## Provedor opcional

A habilitação exige aprovação da empresa. O adaptador OpenAI-compatible lê AI_ENABLED=true, AI_PROVIDER=openai-compatible, AI_BASE_URL (base HTTPS, incluindo a versão se necessária), AI_MODEL e, se necessário, AI_API_KEY. O código acrescenta /chat/completions. A configuração fica no processo servidor. O Compose demonstrativo força o provedor desligado.

A chamada transmite a pergunta, o contexto imediato e a taxonomia com nomes e aliases. Limites de 8 segundos, 220 tokens de saída e 16 mil caracteres de taxonomia. Sem redirecionamento. O modelo só sugere parâmetros de searchAnalysts. O backend valida nome da ferramenta, cardinalidade, chaves, limites, IDs e níveis. Nenhum SQL, HTML ou texto livre do provedor é executado ou apresentado. Perguntas podem conter dados sensíveis por iniciativa do solicitante. Exigir política de uso, contrato, limites de custo, logs sanitizados e controle de saída antes de conectar um serviço.

A validação do contrato tem testes locais. Não houve chamada a modelo externo. O contrato externo permanece restrito a itens, tipos e nível. Ele cruza todos os tipos com cada item. A associação específica por trecho abaixo é do interpretador local.

## Demandas compostas e filtros

O interpretador local separa trechos com “e”, vírgula, sinal de mais ou ponto e vírgula. Quando cada trecho indica um item, monta pares de item e atividade. “POC de AI Security e demonstração de AI SIEM” produz dois requisitos. “POC de SentinelOne AI Security e conhecimento em Identity Security” usa o fabricante do primeiro trecho para resolver o nome repetido. O segundo trecho aceita qualquer atividade elegível daquele produto. O valor interno 0 em type representa atividade livre. Os limites são seis itens, seis tipos e doze pares explícitos. Requisitos parciais mostram o que falta. A sugestão de divisão depende de todos os requisitos terem cobertura em conjunto.

Os seletores de departamento, equipe e certificação aplicam um recorte no servidor antes de buscar resultados e lacunas. Uma certificação precisa estar emitida, ativa, validada e dentro da validade pelo calendário de Brasília. O recorte aparece em cada pergunta e é descartado em Nova conversa. Esses filtros estruturados permanecem no servidor local. O texto digitado pelo usuário pode repetir informações, inclusive sensíveis.

A linguagem livre continua limitada. O vocabulário de perguntas é finito e termos fora dele podem exigir reformulação. Confirme sempre os critérios mostrados. Ainda faltam interpretação livre completa dos filtros, melhores esclarecimentos, feedback e streaming.

## Consulta local do diretório

No modo de diretório ou com vínculos ativos, o servidor usa o interpretador local. Os comandos de diretório também desativam o provedor externo. Perguntas de atendimento retornam contatos agrupados por fabricante. Para POC, implementação, produto específico ou especialidade, o servidor distingue contatos das correspondências validadas. Atribuir um fabricante jamais cria uma nota ou confirma autonomia. O termo “Arista Network” resolve o mesmo fabricante de “Arista” e “Arista Networks”.

Sem metas obrigatórias, a pergunta geral de lacunas no diretório informa fabricantes sem técnico. Consultas sobre infraestrutura recebem uma indicação de escopo. A consulta inversa reconhece “Quais fabricantes NOME atende?” e “Vínculos de NOME”. Usa o nome completo ou o primeiro nome inequívoco dentro da seleção. A resposta contém IDs de pessoa e fabricantes. O navegador resolve os nomes na projeção local e permite abrir perfil e catálogo.

## Esclarecimentos e contexto na versão 0.5

Ao encontrar produtos homônimos, a consulta simples oferece opções por fabricante. Termos extras que não sejam do catálogo, das atividades ou do vocabulário conhecido interrompem a busca quando há um item reconhecido ou uma pergunta de lacunas. O assistente pode sugerir até seis consultas com produtos cadastrados da marca. Clicar inicia uma nova consulta com o texto mostrado e os filtros atuais. Não há escolha automática por semelhança. Em uma demanda composta pode ser necessário reescrever o trecho ambíguo.

“E na Delinea?” mantém o nível e a atividade da pergunta anterior. Se havia um produto único, tenta encontrar seu nome no novo fabricante. Se não houver correspondência única, pede nova seleção. As lacunas são calculadas para as competências, produtos e atividades solicitados. O diretório sem metas informa a indisponibilidade para consultas de cobertura específica. Perguntas gerais de atendimento continuam contando marcas sem técnico.
