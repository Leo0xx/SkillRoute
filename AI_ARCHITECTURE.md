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

A validação do contrato tem testes locais. Não houve chamada a modelo externo. O interpretador local ainda não cobre toda a linguagem natural. Ele cruza cada atividade com cada item citado. Demandas com atividades diferentes para produtos diferentes devem ser consultadas em separado. Termos desconhecidos podem ser ignorados quando há um fabricante conhecido. Verificar os critérios exibidos antes de escolher a pessoa. Falta suporte completo a filtros conversacionais de equipe e certificação, streaming e feedback.
