# Integrações

## Microsoft Teams

O diálogo mostra o nome, cargo e UPN cadastrados, a competência quando selecionada e um rascunho editável. É possível copiar a mensagem ou o UPN. Só o clique explícito em “Abrir Teams” pode abrir o link. A aplicação nunca envia a mensagem.

O gerador em src/domain/teams.ts usa URL e URLSearchParams para o caminho https://teams.microsoft.com/l/chat/0/0 com users, message e tenantId opcional em formato UUID. Recusa mensagens vazias ou maiores que 800 caracteres, endereços inválidos e domínios de exemplo. Com DEMO_DATA=true ou TEAMS_ENABLED diferente de true não há link acionável.

Para uma futura homologação controlada, usar cadastro aprovado, DEMO_DATA=false, TEAMS_ENABLED=true e opcionalmente TEAMS_TENANT_ID. Confirmar a especificação vigente na [documentação Microsoft](https://learn.microsoft.com/en-us/microsoftteams/platform/concepts/build-and-test/deep-link-teams), testar web e desktop e verificar o rascunho antes de enviar. O acesso à documentação online foi bloqueado neste ambiente. Os testes cobrem geração da URL e bloqueio de exemplos. Não foi testado um tenant real. Evitar qualquer conteúdo confidencial na URL, inclusive por causa de históricos locais.

## Figma

[Arquivo editável](https://www.figma.com/design/rbj01eCALW7CggZKZx1Hsv) com amostras, coleções Light e Dark, tipografia, componentes e dois fluxos navegáveis. O Figma MCP foi usado no desenho inicial. Não há dependência do Figma no runtime. O arquivo não é uma réplica sincronizada de cada tela. Os gráficos completos, os estados e o comportamento responsivo evoluem no código.

## Outros serviços

O provedor configurável está descrito em AI_ARCHITECTURE.md. Não há Active Directory, Entra ID, LDAP, Microsoft Graph, sincronização de calendários, bots ou webhooks.

No diretório local, o UPN é opcional. O botão de contato fica oculto sem esse dado. A importação de vínculos não deduz endereços a partir do nome. O processo cyber mantém Teams e interpretação externa desativados.

Na API de leitura, os campos de contato são reduzidos no servidor. O e-mail é omitido. O UPN e o identificador do tenant dependem de Teams habilitado em ambiente sem dados de demonstração. A geração de Excel acontece no navegador e dispensa Microsoft Graph.
