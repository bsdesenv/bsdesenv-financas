# Feature: Visual do dashboard igual à imagem de referência

> status: implementada
> Nota: direção visual dada pelo usuário com imagem (dashboard dark, herói em gradiente com anel, ícones por categoria) e brief de UI/UX.
> Nota (01/12/2026): com pendências, o cartão passou a mostrar os itens que couberem (três em telas menores), sem passar da altura do herói; **Ver todos (n)** abre a lista completa na folha (3.7.11). O estado vazio ilustrado continua.

## Contexto

O app tem toda a função do Início (herói, pagar, plano do mês, onde foi, últimos, avisos), mas o acabamento visual ficou atrás da referência: herói sem gradiente, sem legenda de três linhas com pontos coloridos, categorias sem ícone, avisos embutidos no cartão do plano, sem botão de tema no topo, fundo e cartões com pouco contraste de camada. A tarefa é evolução visual, sem tocar em cálculo, dados ou sincronização.

## Fora de escopo

Backend (`src/Codigo.gs`), modelo de dados, sincronização, filas, cálculos financeiros, telas Extrato/Planilha/Mês/Ajustes (fora o skin compartilhado por tokens), bump de versão, frameworks de UI, dependências externas.

---

## Histórias

### US-001 — Dashboard com a identidade visual da referência

Como usuário do app, quero que o Início tenha o visual da imagem de referência (dark premium, herói em gradiente com anel de disponibilidade, categorias com ícones, avisos em cartão próprio), para ler minhas finanças com hierarquia clara no desktop e no celular.

#### AC-001 — Herói em gradiente com legenda de três linhas e anel

- **Dado** mês atual com plano e lançamentos
- **Quando** a tela Início renderiza
- **Então** o herói tem fundo em gradiente, anel com o percentual disponível no centro e legenda "Renda recebida / Já saiu / Disponível" com valor e % em cada linha
- **E** "Já saiu" = renda − disponível (gasto + reservado), mantendo a identidade `disponivel = recebida + aReceber − jaSaiu − reservado`

#### AC-002 — Rodapé-dica do herói

- **Dado** herói renderizado
- **Quando** o usuário ativa o rodapé "Que tal reservar uma parte para imprevistos? 💡"
- **Então** abre a composição do disponível (mesma ação do "Ver composição" atual), por toque e teclado

#### AC-003 — "O que falta pagar" vazio ilustrado

- **Dado** mês sem contas em aberto
- **Quando** o cartão renderiza
- **Então** mostra ilustração decorativa (aria-hidden), "Tudo em dia! 🎉" e a mensagem atual
- **E** com pendências, o cartão mostra os itens que couberem (três em telas menores) e **Ver todos (n)** abre a lista completa na folha, com os três grupos

#### AC-004 — Tema e avatar no topo

- **Dado** qualquer tela
- **Quando** o usuário ativa o botão de tema do topo
- **Então** alterna claro/escuro (o efetivo em uso) e o tema gravado segue o mecanismo existente (`aplicarTema` + LS)
- **E** o botão tem rótulo acessível que diz o destino; avatar com inicial é decorativo

#### AC-005 — Ícones por categoria com fallback de inicial

- **Dado** categoria com nome reconhecido por palavra-chave (mercado, luz, gasolina, saúde, lazer, casa…)
- **Quando** aparece avatar de categoria (plano, onde foi, últimos)
- **Então** mostra ícone colorido; nome sem correspondência mantém a inicial
- **E** o ícone é aria-hidden e o nome acessível vem do texto da linha

#### AC-006 — Avisos em cartão próprio

- **Dado** mês atual com avisos calculados
- **Quando** o Início renderiza
- **Então** "Avisos" é um cartão com cabeçalho e ação "Ver todos" (vai à tela Mês)
- **E** cada aviso mantém "Ver lançamentos (n)" expansível

#### AC-007 — Responsivo sem perdas

- **Dado** largura de 320 a 2560 px
- **Quando** a tela renderiza
- **Então** mobile empilha em coluna única com a legenda visível e sem o anel (o número e a legenda dão a composição), sem rolagem horizontal, alvos de toque ≥ 44 px; tablet e desktop usam as grades por área existentes com a nova área de avisos

#### AC-009 — Páginas internas no mesmo padrão

- **Dado** Extrato, Planilha, Mês, Ajustes e a folha de lançamento
- **Quando** abertas no mesmo tema
- **Então** usam os mesmos tokens, barras, cores de categoria e ícones do Início (títulos com ícone em tile, avatares de categoria com ícone, barras com as cores semânticas, gráfico do ano com barras visíveis)
- **E** o índice de Ajustes mostra ícone por seção, como a navegação lateral

#### AC-008 — Acessibilidade e temas preservados

- **Dado** qualquer estado
- **Quando** navega por teclado ou leitor de tela
- **Então** foco visível em todo controle novo, contraste AA nos dois temas, tema claro intacto na função

---

## Notas técnicas

- `src/Estilos.html`: tokens dos dois temas (paleta da referência no escuro), gradiente do herói, `.mono` quadrado com ícone, `g-avisos` nas grades, ilustração do pagar, dica do herói.
- `src/App.html`: `ICONES` novos (sol, lua, lapis, info, carrinho, lampada, coracao, garfo, carro, casa, celular, livro, reticencias), mapa palavra-chave→ícone em `mono()`, `renderTopo` (tema + avatar), `cartaoHeroi` (legenda 3 linhas + dica), `cartaoPagar` vazio, `cartaoAvisos` no lugar de `blocoAvisos`, `cartaoOndeFoi` com avatar, ação `tema-alternar`.
- Contrato de classes: `heroi-legenda`, `heroi-dica`, `avatar`, `pagar-vazio`, `g-avisos`, `mono quad`, `onde-icone` — definidas por T-001/T-002 no par (classe usada no HTML e estilizada no CSS).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-001 | "Já saiu" da legenda vira gasto + reservado (renda − disponível), como na imagem; o detalhe das reservas segue no "Ver composição" | fechada | aprovada no brief do usuário |
| ASM-002 | A nota "O que falta de cada plano fica reservado…" sai do herói; a explicação da regra segue no diálogo de composição e na tela Mês | fechada | aprovada no brief |

## Perguntas em aberto

nenhuma.

---

## Grafo de execução

```plano
limite: 2
justificativa: duas tarefas que não compartilham arquivo (App.html e Estilos.html) amarradas pelo contrato de classes no corpo da feature; o gate é comum.

### T-001 — Render do novo visual [concluida]
- refs: AC-001, AC-002, AC-003, AC-004, AC-005, AC-006
- depende: -
- escreve: src/App.html
- possui: ContratoVisual
- le: -
- contexto: src/App.html funções renderLateral/renderTopo/cartaoHeroi/cartaoPagar/cartaoPlanoMes/blocoAvisos/cartaoOndeFoi (linhas 1312-1672)
- prova: topo tem botão de tema e avatar; herói emite legenda de 3 linhas e rodapé-dica; pagar vazio emite ilustração; avisos vira seção própria; mono emite ícone por palavra-chave
- verifica: node --test testes/htmlservice.test.mjs
- executor: sessao
- decidir: recorte exato do DOM dos blocos alterados preservando aria e ações

### T-002 — Skin e tokens dos dois temas [concluida]
- refs: AC-001, AC-005, AC-007, AC-008
- depende: -
- escreve: src/Estilos.html
- possui: -
- le: @ContratoVisual
- contexto: tokens em Estilos.html linhas 14-92 e grades em linhas 874-1033
- prova: paleta escura da referência aplicada, herói em gradiente, avatares quadrados, área avisos nas três grades, claro funcional
- verifica: node --test testes/htmlservice.test.mjs
- executor: sessao
- decidir: valores finais de cor, sombra e gradiente
```
