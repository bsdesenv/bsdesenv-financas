# Feature: Layout do Início na visão celular

> status: implementada
> Plano: `docs/plans/091226-layout-inicio-celular.md`

## Contexto

O mockup do dono define o acabamento do Início no celular: herói compacto com resumo de duas linhas, ações rápidas sob o herói, cartões de contas e plano compactos, donut em "Onde foi" e o gráfico anual dentro da tela. O PC já tem layout aprovado e implementado; esta feature muda só a apresentação em telas estreitas, preservando dados, ações e acessibilidade.

## Fora de escopo

Cálculos, dados, persistência, sincronização, navegação global, outras telas, layout PC (1024 px+) e dependências externas. Nenhum controle novo sem ação real: o "recolher" do mockup não entra.

---

## Histórias

### US-030 — Ler o mês no celular sem rolar demais

Como usuário de celular, quero um Início compacto e legível, para entender o mês e agir com poucos toques.

#### AC-099 — Herói compacto no celular

- **Dado** Início do mês atual com plano
- **Quando** a tela é aberta em viewport até 767 px
- **Então** o herói mostra "Disponível neste mês", o valor, uma frase de ritmo e duas linhas: "Já saiu + reservado" com o somatório e "Disponível" com o valor
- **E** a barra segmentada renda/já saiu/reservado permanece com nome acessível completo
- **E** "A receber", pendências do mês anterior e dica de reserva continuam aparecendo quando existirem

#### AC-100 — Ações rápidas sob o herói

- **Dado** Início no celular com o herói visível
- **Quando** o usuário ativa "Lançar gasto" ou "Planejar"
- **Então** as ações existentes `novo` e `planejar` executam sem recarregar a tela
- **E** alvos têm no mínimo 44 px e foco visível

#### AC-101 — Contas a pagar compactas

- **Dado** há contas a pagar no mês
- **Quando** o cartão "O que falta pagar" aparece no celular
- **Então** o cabeçalho mostra "R$ X · N itens" e cada linha mostra chip, nome, "faltam R$ …" e o botão de confirmar alinhado à direita
- **E** o rodapé "Ver os N restantes ›" abre a folha existente quando há mais itens
- **E** no estado vazio o cartão mantém a ilustração atual

#### AC-102 — Plano do mês compacto

- **Dado** há plano no mês
- **Quando** o cartão "Plano do mês" aparece no celular
- **Então** o cabeçalho tem "Ajustar ›" que abre o Planejar, seguido de dois blocos: situação do plano ("No ritmo" e "N% usado · M% do mês") e Guardado (valor e meta)
- **E** cada categoria variável aparece como linha compacta com nome, "R$ X / Y" e barra fina colorida pelo estado
- **E** os botões de meta (Guardar falta, Usar sugestão, Limpar) e "Ver todas as categorias ›" continuam acessíveis

#### AC-103 — Caixinha compacta

- **Dado** a caixinha tem saldo ou está vazia
- **Quando** o cartão Caixinha aparece no celular
- **Então** o cabeçalho tem "abrir ›", a linha mostra "Dinheiro à parte", "Fora dos cálculos do mês" e o saldo
- **E** a ação "Guardar +" abre a caixinha como o cartão faz hoje

#### AC-104 — Onde foi em donut

- **Dado** há lançamentos no mês
- **Quando** o cartão "Onde foi" aparece no celular
- **Então** o donut mostra o total no centro e a legenda lista as 3 maiores saídas e "Demais categorias", com ponto, nome, percentual e chevron
- **E** tocar ou ativar por teclado uma categoria abre os lançamentos dela no mês exibido
- **E** o rodapé "Toque numa categoria para ver os lançamentos" indica a ação

#### AC-105 — Gráfico anual no celular

- **Dado** o Início no celular
- **Quando** a tela é percorrida até o fim
- **Então** o cartão "Sobra mês a mês · ano" aparece em altura compacta com as barras navegáveis para a tela Mês
- **E** o link "gráfico anual" no cabeçalho abre a Planilha, no lugar do link solto "Ver ano na Planilha"

#### AC-106 — Últimos lançamentos com data relativa

- **Dado** há lançamentos recentes no mês
- **Quando** as linhas de "Últimos lançamentos" aparecem
- **Então** o subtítulo mostra a data relativa ("Hoje", "Ontem", "dia N") antes da categoria ou nota
- **E** o valor alinhado à direita e o atalho "Ver extrato" permanecem

#### AC-107 — Estados e temas

- **Dado** viewport de 320 a 767 px, temas claro e escuro, mês atual, mês fechado, estado vazio e primeiro acesso
- **Quando** o Início é renderizado
- **Então** nada se sobrepõe, não há rolagem horizontal e o PC (1024 px+) permanece como na branch anterior
- **E** testes e2e atualizados passam

## Notas técnicas

Tocar `src/TelaInicio.html` (variantes por viewport), `src/Estilos.html` (`.so-celular`, media queries, donut), `src/Componentes.html` (data relativa em `linhaLanc`) e `testes/e2e.mjs` (textos e seletores). Reaproveitar ações `novo`, `planejar`, `categoria`, `caixinha` e `ir-mes`; não criar ações fictícias.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-048 | Duas colunas de "Plano/Guardado" e as linhas compactas cabem em 320 px truncando visualmente sem perder o nome acessível | fechada | no preview de 320 px não há rolagem lateral nem corte; com uma categoria só, o bloco ocupa a linha inteira |
| ASM-049 | A frase de ritmo ("Você está no ritmo para fechar novembro") no herói substitui a frase por-dia só no celular; o por-dia continua no PC | fechada | o mockup pede a frase de ritmo; "Cerca de R$ X por dia" fica no computador e volta no celular quando não há plano de consumo |

## Perguntas em aberto

nenhuma.

---

## Grafo de execução

```plano
limite: 1
justificativa: implementação visual integrada em três arquivos de frontend compartilhando os mesmos cartões; a revisão contra o mockup precisa ver a hierarquia inteira de uma vez.
devs: 1

### T-063 — Implementar e validar o layout celular [pendente]
- refs: AC-099, AC-100, AC-101, AC-102, AC-103, AC-104, AC-105, AC-106, AC-107
- depende: -
- escreve: src/TelaInicio.html, src/Estilos.html, src/Componentes.html, testes/e2e.mjs, docs/USAR.md
- possui: -
- le: -
- contexto: docs/plans/091226-layout-inicio-celular.md, src/TelaInicio.html, src/Estilos.html, src/Componentes.html
- prova: prints de 320/390/767 px conferidos contra o mockup (claro e escuro, mês com dados, fechado e vazio) e PC de 1024 px+ inalterado
- verifica: npm run test:e2e && npm test
- executor: pleno
- decidir: composição visual do celular cartão por cartão (herói de duas linhas, compactação de contas/plano, donut em Onde foi, g-ano no celular) sem inventar controles
```
