# SkillRoute • sistema visual

Referências interpretadas em conjunto. HRdream orienta leitura e espaçamento do diretório. As duas referências SentinelOne orientam agrupamento lateral, densidade das tabelas, detalhes em drawer e contraste entre planos grafite. ACRU orienta a grade assimétrica, números em destaque e gráficos com legendas próximas. Sem fontes externas de fotos ou avatar de sessão.

Inter local com fallback nativo. Título 28/34, seção 16/22, corpo 14/21, metadados 12/18, indicadores tabulares 30/36. Escala espacial de 4 px. Cantos de 8 a 16 px, sombras leves, superfícies opacas nos dados. Transparência pontual em controles sobrepostos. Ícones lineares Lucide. Marca substituível inspirada em caminhos conectados.

Claro usa fundo #F6F7FB, superfícies brancas, texto #191B2B, destaque índigo #5B52ED. Escuro usa #101116, cartões #1B1D25, texto #F4F5FA, destaque #A29AFF. Sistema segue o dispositivo. Níveis 0 a 4 usam cinza, âmbar, azul, verde e roxo, sempre com número ou nome. Traço para ausência. Estados de foco, erro, carregamento, vazio e movimento reduzido.

Escopo inicial no [Figma](https://www.figma.com/design/rbj01eCALW7CggZKZx1Hsv) inclui tokens semânticos, variantes de componentes, auto layout e fluxo de consulta. Verificar bindings, legibilidade e consistência com as telas locais.

## Implementação

Tokens e breakpoints em src/app/style.css, ícone em src/app/icon.svg e public/brand.svg. Barra lateral recolhível, cabeçalho translúcido, busca global com indicação de Ctrl K no Windows e Linux ou ⌘ K em dispositivos Apple, foco visível, modais Radix, mensagens de confirmação e navegação móvel por menu. Gráficos SVG e CSS usam as consultas compartilhadas. Os avatares circulares usam a foto local autorizada do diretório, com recorte proporcional centralizado a 35% da altura. Se ausente ou indisponível, usam iniciais geradas localmente. O nome completo continua visível nos dois temas. As ondas no campo do assistente são vetoriais. A resolução do tema ocorre antes da hidratação. Sem preferência salva, `prefers-color-scheme` define o primeiro valor de `localStorage.theme` como `light` ou `dark`. A chave preserva escolhas anteriores. Somente a opção explícita `system` acompanha mudanças em tempo real. Abas da mesma origem e perfil sincronizam a escolha via evento storage. A escolha é compartilhada por quem usa o mesmo perfil. Bloquear o armazenamento mantém o tema da sessão atual, sem garantia após recarregar. Limpar os dados do site reinicia a detecção.

## Marcas de fabricantes

`VendorMark` exibe os 28 arquivos originais locais para 27 marcas, incluindo os pacotes adicionais de Gigamon e Arista Networks, sem conversão, filtros de cor ou opacidade. A interface usa contenção proporcional e compensa o espaço transparente interno de cada imagem. Arquivos com larguras diferentes usam caixas distintas para símbolos e marcas horizontais. O texto adjacente identifica o fabricante mesmo quando a arte original tem pouco contraste. O ícone de edifício indica fabricante desconhecido, opção neutra ou erro de carregamento.

- Proofpoint usa `Proofpoint-black.png` no tema claro e `Proofpoint-white.png` no escuro, inclusive ao alternar com o menu.
- Parallels mantém uma pequena base branca somente no escuro para o texto preto. As demais marcas têm fundo transparente nos dois temas. Manter inclusive as tonalidades escuras e amarelas dos originais.
- Conferir [claro](docs/screenshots/vendors-light.png) e [escuro](docs/screenshots/vendors-dark.png). A biblioteca Figma inicial continua como referência e não inclui esta atualização do catálogo.

O plano do Figma aceitou um modo por coleção. Foram criadas duas coleções de cores com nomes semânticos equivalentes. O protótipo tem variantes de botão, nível, navegação e campo. O arquivo apresenta uma seleção de componentes. O inventário completo de estados, vistas responsivas e documentação visual continua em aberto.

## Vínculos de atendimento

O painel distingue técnicos, fabricantes atendidos, vínculos e fabricantes sem técnico indicado. Os nomes levam ao perfil e as marcas ao catálogo. A matriz mantém cabeçalho e primeira coluna fixos durante a rolagem. O visto indica vínculo, o traço indica sua ausência. Cor de nível e alertas de conhecimento ficam reservados às competências avaliadas e às metas configuradas. Em telas estreitas as marcas na primeira coluna dão lugar aos nomes por extenso. Confira a [matriz](docs/screenshots/directory-matrix.png) e o [painel móvel](docs/screenshots/directory-mobile.png).

## Revisão e certificações

A página Vínculos separa a edição individual da importação. Na revisão, inclusão e remoção têm texto, símbolo e cor. O botão de gravação permanece indisponível até o aceite de remoções. Os indicadores de Certificações também funcionam como filtros. Em dispositivos móveis, os dados de cada registro passam a uma ficha vertical.

A matriz virtualizada informa cabeçalhos, linhas, células e índices para tecnologias assistivas. Os ajustes de contraste foram limitados à interface, preservando as marcas. O menu de exportação agrupa os formatos. Confira a [revisão](docs/screenshots/assignments-review.png), as certificações [em tema escuro](docs/screenshots/credentials-dark.png) e [em tela estreita](docs/screenshots/credentials-mobile.png).

## Interação com a tabela e o assistente

O editor de avaliação fica ancorado à célula e muda de posição quando falta espaço. O foco entra no seletor de nível e volta para a célula ao cancelar. Há uma parada de Tab no conjunto de notas visíveis. As setas percorrem as notas pulando separadores de grupo. Veja a [edição em desktop](docs/screenshots/matrix-edit-1440.png) e a [edição móvel](docs/screenshots/matrix-edit-390.png). As [sugestões do assistente](docs/screenshots/assistant-choice.png) exibem o texto completo da nova pergunta e o logo original do fabricante.

## Assistente de importação

O fluxo de avaliações apresenta quatro etapas com o passo atual em destaque. No [mapeamento](docs/screenshots/import-columns.png) o usuário confere uma amostra de até cinco linhas. Na [revisão](docs/screenshots/import-review.png) os indicadores filtram os resultados e a tabela mostra valores anteriores e propostos. Regiões com rolagem aceitam foco por teclado. Abaixo de 740 px, cada avaliação é apresentada como uma [ficha](docs/screenshots/import-mobile.png) com rótulos explícitos.
