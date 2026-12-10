# Feature: Meta de economia simplificada

> status: implementada
> Plano: `docs/plans/101226-meta-economia-simplificada.md`

## Contexto

O bloco da meta no Plano do mês acumula cinco números e três botões de peso igual. A proposta aprovada o reduz a uma linha de estado, uma barra e uma ação por estado, com a edição inline sob demanda e o Limpar dentro dela. Cálculos, folhas e dados não mudam.

## Fora de escopo

Cálculos (`planoExp`, `planoGravado`, `celReal`, `sugestaoMeta`, disponível), folha da categoria Guardar, caixinha, folha detalhe-reserva e os demais cartões do Início.

---

## Histórias

### US-031 — A meta em uma conversa de três estados

Como usuário, quero que o bloco da meta diga onde eu estou e ofereça só o próximo passo, para decidir sem comparar cinco números.

#### AC-108 — Estados do bloco

- **Dado** o Plano do mês com a categoria Guardar
- **Quando** o bloco da meta é renderizado
- **Então** ele mostra a linha "Guardado R$ X de R$ Y ✏" (ou "· sem meta ✏" quando não há meta), a barra de progresso e **uma** linha de estado: "Falta R$ Z.", "✓ Meta guardada." com "Ver na caixinha ›", ou "Defina quanto quer guardar."
- **E** há no máximo um botão primário por estado: "Guardar R$ Z" com falta; "Usar R$ X" e "Digitar" sem meta (com sugestão); "Definir meta" sem meta e sem sugestão; nada quando a meta já se cumpriu
- **E** sem a categoria Guardar, o bloco mantém "Sem meta este mês" com o primário "Criar "Guardar" com R$ X"

#### AC-109 — Edição inline sob demanda

- **Dado** o bloco em qualquer estado com categoria Guardar
- **Quando** a pessoa ativa o ✏ da linha (ou "Digitar"/"Definir meta")
- **Então** o editor inline abre com o campo "Meta de <mês>" focado, o selo "salvo" ao gravar e o link "Limpar" apenas quando há meta gravada
- **E** o editor fecha pelo ✕ e o `meta-foco` abre-o antes de focar, nos atalhos existentes

#### AC-110 — Dois alvos nomeados

- **Dado** há valor guardado no mês
- **Quando** a pessoa toca no valor guardado
- **Então** abre a categoria Guardar no mês (editar/apagar transferências), como o Ajustar de hoje
- **E** o ✏ nunca abre os lançamentos, e o valor guardado nunca abre o editor da meta

#### AC-111 — Estados, temas e provas

- **Dado** os quatro estados, claro e escuro, 320/390/1024/1440 px
- **Quando** o bloco é renderizado
- **Então** nada se sobrepõe, a navegação por teclado alcança ✏, campo, Limpar e botão primário, e o e2e cobre a leitura do campo com o editor oculto, o Limpar dentro do editor e o "Ver na caixinha"

## Notas técnicas

Tocar `src/TelaInicio.html` (estados do bloco), `src/App.html` (ação `meta-editar`; `meta-foco` abre o editor), `src/Estilos.html` (`.pm-topo`, `.pm-estado`, `.pm-editar`), `testes/e2e.mjs` e `docs/USAR.md`. Ações existentes reutilizadas: `meta-guardar`, `meta-sugestao`, `meta-limpar`, `criar-guardar`, `categoria`, `caixinha`.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-050 | A linha "Guardado R$ X de R$ Y ✏" cabe em 320 px quebrando em duas linhas sem perder o alvo de toque do ✏ | fechada | no preview de 320 px não há rolagem; o ✏ do celular mora no tile Guardado com alva de toque ampliada |

## Perguntas em aberto

nenhuma.

---

## Grafo de execução

```plano
limite: 1
justificativa: um bloco único de UI em três arquivos compartilhados, com os quatro estados provados no preview e no e2e; dividir criaria retrabalho.
devs: 1

### T-064 — Implementar e validar a meta simplificada [pendente]
- refs: AC-108, AC-109, AC-110, AC-111
- depende: -
- escreve: src/TelaInicio.html, src/App.html, src/Estilos.html, testes/e2e.mjs, docs/USAR.md
- possui: -
- le: -
- contexto: docs/plans/101226-meta-economia-simplificada.md, src/TelaInicio.html, src/App.html, src/Estilos.html
- prova: os quatro estados conferidos no preview (claro/escuro, 320/390/1024/1440 px) e e2e dos fluxos (editor, Limpar, Guardar falta, Ver na caixinha)
- verifica: npm run test:e2e && npm test && sh spec/_fontes/verificar-entrega.sh
- executor: pleno
- decidir: rótulos e pesos visuais finais de cada estado contra a proposta aprovada
```
