# Feature: Layout moderno para o Início

> status: implementada
> Plano: `docs/plans/091226-layout-inicio-moderno.md`

## Contexto

Modernizar a apresentação do Início sem retirar recursos presentes na versão atual. A interação deve corresponder ao que a interface promete: categorias em “Onde foi” abrem os lançamentos correspondentes; Caixinha, meses do gráfico e demais ações continuam operáveis.

## Fora de escopo

Alterar cálculos ou conceitos financeiros, persistência, sincronização, dados, navegação global ou outras telas. Não adicionar dependências externas.

## Histórias

### US-001 — Consultar o panorama do mês

Como usuário, quero ver rapidamente minha situação e acessar os detalhes, para acompanhar o mês sem perder os recursos atuais.

#### AC-001 — Preservar módulos

- **Dado** Início com dados
- **Quando** a tela é aberta em celular ou computador
- **Então** disponível, contas a pagar, Plano do mês, Caixinha, Onde foi, últimos lançamentos e gráfico anual permanecem acessíveis

#### AC-002 — Exibir categorias do plano

- **Dado** duas ou mais categorias variáveis com plano ou gasto
- **Quando** o cartão Plano do mês aparece
- **Então** pelo menos duas categorias mostram nome, valor e progresso sem abrir detalhes
- **E** “Ver todas as categorias” abre a lista completa existente

#### AC-003 — Abrir lançamentos da categoria

- **Dado** uma categoria visível em “Onde foi”
- **Quando** o usuário ativa sua linha por toque ou teclado
- **Então** abre os lançamentos daquela categoria no ano e mês exibidos
- **E** foco, nome acessível e estado visual identificam a ação

#### AC-004 — Ações aparentes funcionam

- **Dado** qualquer controle ou affordance apresentada no Início
- **Quando** o usuário ativa por toque ou teclado
- **Então** executa a ação correspondente existente
- **E** informação sem ação não recebe estilo de controle

#### AC-005 — Responsividade e temas

- **Dado** viewport de 320 a 2560 px e tema claro ou escuro
- **Quando** o Início é renderizado
- **Então** conteúdo e controles não se sobrepõem nem exigem rolagem horizontal
- **E** foco permanece visível e não encoberto

## Notas técnicas

Inspecionar `src/TelaInicio.html`, `src/App.html` e `src/Estilos.html`. Reutilizar ações atuais de categoria, Caixinha, gráfico e navegação; não criar ações fictícias.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-001 | Dois itens do Plano do mês cabem lado a lado no celular; nomes extensos podem truncar visualmente sem perder o nome acessível | fechada | validar no preview e manter acesso à lista completa |

## Perguntas em aberto

nenhuma.

## Grafo de execução

```plano
limite: 1
justificativa: implementação visual integrada em três arquivos de frontend; uma revisão end-to-end precisa validar as ações e a hierarquia no preview.
devs: 1

### T-001 — Implementar e validar o layout [concluida]
- refs: AC-001, AC-002, AC-003, AC-004, AC-005
- depende: -
- escreve: src/TelaInicio.html, src/Estilos.html, testes/e2e.mjs, docs/USAR.md
- possui: -
- le: -
- contexto: spec/features/visual-dashboard-imagem.md, docs/plans/091226-layout-inicio-moderno.md, src/TelaInicio.html, src/App.html, src/Estilos.html
- prova: preview mostra módulos preservados, duas categorias do plano e navegação real dos itens de Onde foi; e2e cobre categoria, Caixinha e gráficos responsivos
- verifica: npm run test:e2e
- executor: pleno
- decidir: composição visual responsiva mantendo dados, ordem funcional e densidade útil em celular
```
