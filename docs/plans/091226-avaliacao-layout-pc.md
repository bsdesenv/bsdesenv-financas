# Parecer de UX: layout PC do Finanças

- **Data:** 09/12/2026
- **Status:** avaliação concluída; proposta implementada
- **Escopo:** Início, Extrato, Mês, Planilha, Ajustes, navegação e painéis laterais
- **Complementa:** docs/plans/091226-layout-inicio-moderno.md

## Síntese

O app já tem uma boa base de PC: navegação lateral persistente, ações de período no topo, lançamento rápido, cartões com hierarquia consistente e uma Planilha anual adequada à comparação de meses. Não recomendo refazer a identidade nem a estrutura inteira.

Os ganhos mais claros são usar melhor a largura em telas grandes e evitar que a Caixinha crie uma linha vazia no Início. O Mês também pode aproveitar melhor a área à direita em monitores largos. O Extrato e Ajustes se beneficiam da largura máxima atual para manter leitura confortável.

## Avaliação por tela

| Área | O que funciona | Oportunidade |
|---|---|---|
| Navegação e topo | Lateral com destinos nomeados e estado ativo; mês/ano, lançamento rápido, tema e ação principal ficam sempre localizáveis. | Entre 1024 e 1279 px, a lateral já é de PC, mas o Início passa a empilhar quase todos os cartões. A transição é utilizável; vale suavizar a composição e conferir a faixa de 1200–1280 px. |
| Início | “Disponível”, composição, contas a pagar, Plano do mês, Onde foi, avisos e lançamentos recentes formam um panorama completo. “Onde foi” abre a categoria correspondente. | Em telas a partir de 1280 px, a Caixinha ocupa uma linha inteira apesar de ser um cartão baixo. No recorte de 1280 px, alguns nomes de categorias aparecem truncados. |
| Extrato | Busca, filtros, exportação, totais de entradas/saídas e agrupamento por dia dão contexto sem perder os valores. | O limite de 980 px favorece a leitura e deve ser mantido como piso. Em monitores largos, pode crescer de forma moderada se a lista continuar fácil de percorrer. |
| Mês | Alternância entre Acompanhar e Planejar, totais no topo, categorias separadas por grupo e valores alinhados tornam o estado do mês claro. | Em 1440 px, a lista permanece em uma única coluna com limite de 980 px. Para janelas largas, testar duas colunas por grupo ou uma área auxiliar para resumo; manter a coluna única em laptops menores. |
| Planilha | O gráfico anual, os 12 meses, a coluna de categoria fixa, o mês atual destacado, os totais e a exportação formam a melhor tela de comparação do PC. Realizado e projetado têm rótulos, contorno e estilos além da cor. | Preservar a densidade. Conferir leitura com zoom, teclado e tecnologia assistiva; a tabela tem uma região de rolagem própria e os nomes longos podem ser encurtados visualmente. |
| Ajustes | Índice de seções e conteúdo lado a lado no PC; o resumo de cada seção facilita encontrar categorias, cartões, dados e atualizações. | Não há motivo visual para redesenho amplo. Validar a navegação por teclado quando uma seção longa é aberta. |
| Folhas e diálogos | O painel lateral de 460 px aproveita o desktop e mantém a tarefa sobre a tela de origem. | Conferir foco, fechamento por teclado e contraste do fundo nos estados aberto/fechado. |

## Achados priorizados

### 1. Compactar a Caixinha no Início

**Prioridade alta.** A função telaInicio() monta a Caixinha como cartão independente; o grid desktop a coloca em uma área de largura total. Como a Caixinha mostra saldo e uma ação, essa área fica quase toda vazia.

**Proposta:** colocar a Caixinha em uma coluna auxiliar, logo abaixo de “O que falta pagar”. Isso mantém acesso a Guardar/Abrir, deixa o cartão de contas legível e libera a largura total para o conteúdo de análise. O mockup mantém os mesmos módulos e números.

### 2. Manter nomes de categoria legíveis entre 1280 e 1440 px

**Prioridade alta.** O recorte de 1280 px mostra nomes como “Mercado” abreviados no cartão Plano do mês; “Restaurantes e delivery” também disputa espaço com valores e progresso.

**Proposta:** reservar espaço para o nome, quebrar a linha quando necessário e reduzir detalhes secundários antes de truncar a categoria. Se ainda houver abreviação visual, garantir nome completo em foco/tecnologia assistiva e no destino da categoria.

### 3. Adaptar o Mês a monitores largos

**Prioridade média.** O resumo superior já distribui três indicadores em colunas; abaixo, as categorias usam uma lista única. Em telas de 1440 px ou mais, uma composição em duas colunas pode reduzir rolagem e facilitar comparar grupos.

**Proposta:** experimentar duas colunas apenas quando houver largura real para manter nomes, valores e ações confortáveis. Em 1024–1279 px, preservar o formato mais simples.

### 4. Validar a faixa de laptop e acessibilidade

**Prioridade média.** A inspeção visual em 1024 e 1280 px não mostrou controles do topo sobrepostos. A mudança de uma composição mais empilhada para a grade de 12 colunas acontece em 1280 px; revisar os pontos intermediários evita que nomes ou ações percam espaço.

Antes de implementar ajustes, verificar foco visível, ordem de tabulação, contraste de textos secundários, zoom de 200% e navegação da Planilha por teclado. Esta avaliação não certifica conformidade WCAG.

## Direção proposta para o Início PC

- Manter a navegação lateral e a barra superior.
- Manter o cartão Disponível e a composição financeira.
- Agrupar “O que falta pagar” e Caixinha na coluna direita.
- Manter Plano do mês e Onde foi lado a lado.
- Manter Avisos e Últimos lançamentos no nível seguinte.
- Preservar as categorias, ações e dados. O gráfico anual continua na Planilha.
- Tratar o mockup como referência de composição; qualquer ação exibida na implementação deve apontar para a ação real correspondente.

## Imagens do Início em 1440 px

O “antes” é uma captura da versão 3.11.1 aberta na prévia local, com a fixture fictícia exemplos/dados-exemplo.json e novembro de 2026. O “depois” é uma proposta estática; não representa código já aplicado. As capturas ficam em `docs/estudos/pc-inicio-antes-20261209.png` e `docs/estudos/pc-inicio-depois-proposta-20261209.png` (pasta de estudo, não versionada).

## Método e limites

- Inspeção da prévia local em 1440 px para as cinco telas principais; conferência adicional do Início em 1024 e 1280 px.
- Dados fictícios da pasta exemplos/; data da prévia fixada em 18/11/2026 para mostrar um mês com lançamentos.
- A captura anterior em docs/img/computador-inicio.png é da versão 3.7.9, por isso não foi usada como baseline.
- Sem mudança de código e sem execução de testes automatizados. Não foram feitos ensaios com leitor de tela, zoom ampliado ou navegação manual completa por teclado.

## Referências internas

- src/App.html::renderLateral() e renderTopo() — navegação, período, lançamento rápido e tema.
- src/TelaInicio.html::telaInicio() — módulos do Início.
- src/TelaInicio.html::cartaoCaixinha() e cartaoPlanoMes() — resumo da Caixinha e categorias do plano.
- src/TelaInicio.html::cartaoOndeFoi() — valores por categoria e abertura dos lançamentos.
- src/Estilos.html::grade-inicio — áreas do dashboard e pontos de quebra.
- src/TelaMes.html::telaAcompanhar() — acompanhamento e agrupamento por tipo.
- src/TelaPlanilhaAjustes.html::telaPlanilha() e cartaoAno() — grade anual e gráfico.
- src/TelaPlanilhaAjustes.html::telaAjustes() — índice e conteúdo das configurações no PC.

**Spec:** nenhuma regra de produto muda; este parecer trata da composição visual.

## Atualização de execução — 09/12/2026

A proposta foi aplicada na branch `feat/layout-inicio-pc-20261209`. A prévia confirma a Caixinha sob o cartão de contas no desktop e sua sequência entre os cartões em janelas menores. O Mês usa duas colunas a partir de 1440 px.
