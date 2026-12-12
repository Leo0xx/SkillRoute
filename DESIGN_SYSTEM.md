# SkillRoute • sistema visual

Referências interpretadas em conjunto. HRdream orienta leitura e espaçamento do diretório. As duas referências SentinelOne orientam agrupamento lateral, densidade das tabelas, detalhes em drawer e contraste entre planos grafite. ACRU orienta a grade assimétrica, números em destaque e gráficos com legendas próximas. Sem fotos de terceiros ou avatar de sessão.

Inter local com fallback nativo. Título 28/34, seção 16/22, corpo 14/21, metadados 12/18, indicadores tabulares 30/36. Escala espacial de 4 px. Cantos de 8 a 16 px, sombras leves, superfícies opacas nos dados. Transparência pontual em controles sobrepostos. Ícones lineares Lucide. Marca substituível inspirada em caminhos conectados.

Claro usa fundo #F6F7FB, superfícies brancas, texto #191B2B, destaque índigo #5B52ED. Escuro usa #101116, cartões #1B1D25, texto #F4F5FA, destaque #A29AFF. Sistema segue o dispositivo. Níveis 0 a 4 usam cinza, âmbar, azul, verde e roxo, sempre com número ou nome. Traço para ausência. Estados de foco, erro, carregamento, vazio e movimento reduzido.

Escopo inicial no [Figma](https://www.figma.com/design/rbj01eCALW7CggZKZx1Hsv) inclui tokens semânticos, variantes de componentes, auto layout e fluxo de consulta. Verificar bindings, legibilidade e consistência com as telas locais.

## Implementação

Tokens e breakpoints em src/app/style.css, ícone em src/app/icon.svg e public/brand.svg. Barra lateral recolhível, cabeçalho translúcido, busca global por Ctrl ou Cmd + K, foco visível, modais Radix, mensagens de confirmação e navegação móvel por menu. Gráficos SVG e CSS usam as consultas compartilhadas. As iniciais são geradas localmente. As ondas no campo do assistente são vetoriais. O modo do sistema é resolvido antes da hidratação e acompanha a preferência do dispositivo. Os filtros salvos e a aparência ficam no navegador.

O plano do Figma aceitou um modo por coleção. Foram criadas duas coleções de cores com nomes semânticos equivalentes. O protótipo tem variantes de botão, nível, navegação e campo. O arquivo apresenta uma seleção de componentes. O inventário completo de estados, vistas responsivas e documentação visual continua em aberto.
