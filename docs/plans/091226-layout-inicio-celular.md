# Plano: layout do Início na visão celular

- **Data:** 09/12/2026
- **Status:** em execução
- **Feature:** `spec/features/layout-inicio-celular.md`
- **Referência visual:** mockup do dono (imagem em chat, não versionada): celular 390 px com herói compacto, ações rápidas, cartões repaginados e donut em "Onde foi"

## Problema

O layout do Início foi modernizado para PC em `091226-layout-pc.md`, e o celular herdou a mesma composição vertical. O mockup do dono propõe um acabamento específico de celular: herói mais baixo com resumo de duas linhas, ações rápidas sob o herói, cartões de contas e plano compactos, donut em "Onde foi" e o gráfico anual dentro do Início. Hoje o celular mostra o herói com legenda de quatro linhas e percentuais, itens de contas com botão em linha própria, Plano do mês com sliders largos e "Ver 2026 na Planilha" no lugar do gráfico.

## Decisões

- Manter identidade, dados, cálculos, ações e navegação; nada de domínio muda.
- Mudanças só no celular (abaixo de 1024 px) por variantes `.so-celular`/`.so-pc` e media queries; o PC permanece como implementado na branch `feat/layout-inicio-pc-20261209`, de onde esta branch parte.
- **Herói:** no celular, rótulo "Disponível neste mês", sub de ritmo ("Você está no ritmo para fechar novembro" e variantes para acima do plano/vermelho), legenda compacta de duas linhas ("Já saiu + reservado" somado, "Disponível") e barra segmentada; anel fica só no PC. "A receber", nota de pendências e dica continuam condicionais, como hoje.
- **Ações rápidas:** linha de ações sob o herói no celular — "Lançar gasto" (primário) e "Planejar" — reaproveitando as ações `novo` e `planejar` existentes.
- **O que falta pagar:** cabeçalho "R$ X · N itens"; linhas compactas com chip, nome, detalhe ("faltam R$ … · vence …") e Confirmar alinhado à direita na mesma linha quando cabe; rodapé vira link "Ver os N restantes ›" mantendo a folha existente.
- **Plano do mês:** versão compacta no celular — cabeçalho com "Ajustar ›"; dois blocos (Plano: situação + "N% usado · M% do mês"; Guardado: valor guardado + meta); categorias como linhas compactas "nome · R$ X / Y" com barra fina colorida por estado; "Ver todas as categorias ›" no rodapé. Botões de meta (Guardar/Usar sugestão/Limpar) continuam acessíveis.
- **Caixinha:** "abrir ›" no cabeçalho; linha com chip, "Dinheiro à parte" e "Fora dos cálculos do mês"; à direita o saldo e a ação "Guardar +" que abre a caixinha (mesma ação de hoje).
- **Onde foi:** no celular, donut (anel por categoria) com o total no centro e legenda de linhas clicáveis (ponto, nome, %, chevron) que abrem os lançamentos da categoria; rodapé "Toque numa categoria para ver os lançamentos". As barras horizontais ficam no PC.
- **Sobra mês a mês:** o cartão `g-ano` entra no celular em altura compacta, com link "gráfico anual" no cabeçalho (→ Planilha); o link solto "Ver 2026 na Planilha" deixa de existir.
- **Últimos lançamentos:** subtítulo ganha data relativa ("Hoje", "Ontem", "dia N") antes da categoria/nota, como no mockup.
- **Topo e navegação:** sem mudança estrutural. O botão de "recolher" do mockup não existe no app e não é inventado; tema e sincronização continuam. Rótulos do mockup ("Entradas", "Mais") são genéricos — mantêm-se Extrato e Mês.
- Números do mockup são ilustrativos e inconsistentes entre si (R$ 1.715,51 × R$ 1.715,31); reproduz-se o layout, não os valores.

## Escopo e prova

`src/TelaInicio.html`, `src/Estilos.html`, `src/Componentes.html` (subtítulo de `linhaLanc`) e `testes/e2e.mjs`. Provar em 320, 390 e 767 px, claro/escuro, mês atual com dados, mês fechado, estado vazio e primeiro acesso; cada controle por toque e teclado; PC (1024+) inalterado nos prints. `npm run test:e2e`, `npm test` e portão de entrega.

## Fora de escopo

Cálculos financeiros, dados, sincronização, outras telas, identidade visual, navegação global, dependências externas e mudanças no layout PC.

## Rollback

Reverter os commits da branch. Classes e variantes `.so-celular` criadas aqui saem junto; nenhuma é compartilhada com telas fora do Início.

## Fases

SPECIFY e PLAN/TASKS registrados na feature. IMPLEMENT nesta branch, validado com `npm run preview` no Chrome (CDP 127.0.0.1:9222) contra o mockup.

## Atualização de execução — 09/12/2026

Implementada na branch `feat/layout-inicio-celular-20261209` (a partir da branch do layout PC): herói de duas linhas com frase de ritmo no celular, ações rápidas sob o herói, contas a pagar com "R$ X · N itens" e rodapé "Ver os n restantes", Plano do mês em blocos compactos com "Ajustar ›", Caixinha com "abrir ›" e "Guardar +", donut em "Onde foi" com legenda clicável, gráfico anual no fim do celular com "gráfico anual", e data relativa nos últimos lançamentos. O PC (1024 px+) ficou inalterado; a grade de 640–1279 px recebeu as áreas `acoes` e `ano`. Ajustes de meio de caminho: `display: contents` no `.g-lado` do celular (as contas e a caixinha encostavam sem gap) e "Guardar +" sem quebra de linha. Provas: prints de 320, 390, 640 e 1024 px, claro e escuro, mês atual com dados e vazio, conferidos contra o mockup; e2e com o caso novo do donut no celular. `npm test` 346/346, `npm run test:e2e` 154/154, portão de entrega verde.

### Segunda rodada, contra o mockup reenviado

Acabamento fino: barra do herói antes do resumo e sem filetes; títulos dos cartões sem selo de ícone no celular; "O que falta pagar" com dois itens no celular, detalhe curto ("faltam R$ X") e vencimento como texto corrido, rodapé à esquerda; "Plano do mês" com cabeçalho em uma linha e valores redondos ("R$ 504 / 1.200"); "Onde foi" com donut à esquerda e legenda à direita, mês junto ao total; sem filetes entre as linhas dos cartões. O botão de "recolher" do mockup segue sem correspondência funcional (não inventado); os cartões do topo mantêm tema e sincronização. Portões re-verdes (`npm test` 346/346, e2e 154/154).

**Spec:** nenhuma regra de domínio muda.

### Terceira rodada, contra a conferência do dono — 10/12/2026

A legenda do donut passou de 6 itens para as 3 maiores + "Demais categorias" (o PC mantém as 6 barras), e a paleta das categorias foi refeita em tons mais vivos, com `cor-demais` para "Demais categorias" que não repete a cor de categoria. Detalhes em `101226-onde-foi-itens-cores.md`; release 3.11.3.

### Quarta rodada, contra o real do dono — 10/12/2026

O valor somado do resumo ("Já saiu + reservado") pintava com a cor do reservado (âmbar), mas o número é quase todo "já saiu" (azul na barra): quem lia esperava o segmento âmbar do tamanho do número. O valor fica em cor neutra; "Disponível" segue na cor do próprio segmento. Os dados nunca estiveram errados (soma fecha na renda exata). Release 3.11.4.

### Quinta rodada, contra o real do dono — 10/12/2026

Cada linha do resumo ganha o pontinho da cor do seu pedaço na barra (azul em "Já saiu", âmbar junto de "reservado", verde em "Disponível"), e a ordem dos cartões do Início no celular passa a ser: Onde foi, Últimos lançamentos, O que falta pagar, Plano do mês, Sobra mês a mês, Avisos e Caixinha por último — por `order` no CSS do celular; a grade do PC (por áreas) não muda. Release 3.11.5.
