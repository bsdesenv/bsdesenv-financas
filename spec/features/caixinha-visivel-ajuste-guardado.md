# Feature: Caixinha visível e ajuste do guardado

> status: implementada
> Nota: plano em `docs/plans/081226-caixinha-visivel-ajuste-guardado.md`; direção aprovada pelo usuário em 08/12/2026 (cartão vazio no mês atual e ajuste pela categoria Guardar).

## Contexto

Duas queixas do usuário:

1. A Caixinha só era alcançável depois de fechar um mês com sobra nela. Quem começa já querendo guardar dinheiro não encontra onde lançar o primeiro valor.
2. Depois de tocar em **Guardar** na meta de economia, o valor vira lançamento e não há atalho para ajustá-lo. Além disso, a lista de lançamentos da folha da categoria era espremida pelo corpo da folha e recortada, então os itens não respondiam ao toque.

A meta continua sendo plano; a Caixinha continua sendo saldo à parte. A correção só liga os dois pontos que faltavam: a entrada da Caixinha vazia e o caminho de volta ao lançamento da meta.

## Fora de escopo

- Transformar a meta de Guardar em Caixinha ou fazer o Guardar da meta mover dinheiro para a Caixinha.
- Editar ou apagar lançamentos direto no cartão do Início.
- Mostrar o cartão vazio em meses passado ou futuro.
- Aba nova, item em Ajustes, linha no Extrato ou coluna na Planilha.
- Mudar cálculos, validações de saldo, resgate, fechamento, backup ou o formato das operações.

---

## Histórias

### US-027 — Chegar à Caixinha sem fechar um mês

Como usuário, quero encontrar a Caixinha no Início mesmo sem nenhum movimento, para lançar o primeiro valor quando começo a guardar dinheiro.

#### AC-091 — Cartão vazio no mês atual

- **Dado** o Início no mês atual sem movimento na caixinha
- **Quando** abro o Início
- **Então** vejo o cartão **Caixinha** entre **O que falta pagar** e **Plano do mês**, com saldo R$ 0,00, o subtítulo "Dinheiro à parte, fora dos cálculos do mês" e o botão **Guardar**
- **E** um toque no cartão abre a folha, onde **Guardar** lança o primeiro valor e o saldo passa a aparecer
- **E**, nos meses passado e futuro sem movimento, o cartão não aparece

### US-028 — Ajustar o valor guardado pela meta

Como usuário, quero abrir o lançamento criado pelo botão Guardar e mudá-lo ou apagá-lo, para corrigir a meta do mês corrente sem procurar a categoria.

#### AC-092 — Ajustar na categoria Guardar

- **Dado** uma meta de Guardar com transferência lançada no mês
- **Quando** abro o **Plano do mês**
- **Então** o valor guardado mostra o link **Ajustar**
- **E** o link abre a folha da categoria Guardar no mês, com os lançamentos na altura do conteúdo e roláveis com a folha, sem recorte
- **E** editar ou apagar o lançamento muda o guardado e oferece **Desfazer**
- **E**, sem transferência, o link **Ajustar** não aparece

---

## Notas técnicas

- **Caixinha vazia:** `cartaoCaixinha()` em `src/TelaInicio.html` usa `fase(S.ano, S.mes) === 'atual'` para manter o cartão quando `S.dados.caixinha` está vazio. O mesmo botão `data-acao="caixinha"` abre `abrirCaixinha()`; o rótulo do canto muda de **Abrir** para **Guardar** e o `aria-label` diz "Nada guardado ainda". O resto do cartão e a posição no grid não mudam.
- **Ajustar:** `cartaoPlanoMes()` mostra, quando `celReal(g.id, S.ano, S.mes).soma > 0`, um botão `data-acao="categoria"` com `data-cat` da categoria Guardar, `data-ano`, `data-mes` e `data-foco="ajustar-guardado"`. Ele abre `abrirCategoria()`, a mesma folha que já lista, edita e apaga os lançamentos; nenhuma operação nova.
- **Lista clicável:** `.folha-corpo` é uma coluna flex e rolável; sem `flex-shrink: 0`, os blocos encolhiam para caber e a lista de lançamentos era recortada pelo `overflow: hidden` de `.lista`. A regra `.folha-corpo > * { flex-shrink: 0; }` em `src/Estilos.html` deixa cada bloco na altura natural e a folha rolar. A regra não alcança o modo `descrevendo` do Novo lançamento, que tem `flex` próprio.
- **Testes:** `testes/e2e.mjs` cobre o cartão vazio em 390 px, o primeiro Guardar e a ausência do cartão vazio em mês passado; e cobre **Ajustar**, edição, apagar e o sumiço do link sem guardado.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-041 | O cartão vazio aparece só no mês atual; nos meses passado e futuro continua escondido quando não há movimento. | confirmada | Escolha do usuário em 08/12/2026. |
| ASM-042 | Ajustar o guardado usa a folha da categoria Guardar, sem criar um editor dentro do cartão. | confirmada | Escolha do usuário em 08/12/2026; a folha já lista, edita e apaga. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|

---

## Grafo de execução

```plano
limite: 2
justificativa: 4 tarefas; a tela e o estilo têm um dono só, o e2e corre ao lado e a spec/documentação e o release fecham.
motivo_serial: o cartão e o link nascem na tela antes do e2e que os prova
devs: 1

### T-053 — Cartão vazio e link Ajustar no Início [concluida]
- refs: AC-091, AC-092
- depende: -
- escreve: src/TelaInicio.html, src/Estilos.html
- possui: -
- le: -
- contexto: spec/features/caixinha.md, src/TelaInicio.html, src/Estilos.html
- prova: no mês atual o cartão Caixinha aparece com R$ 0,00 e Guardar mesmo vazio; o guardado da meta mostra Ajustar e abre a categoria Guardar; a lista da categoria não é recortada
- verifica: node --test testes/htmlservice.test.mjs
- executor: mecanico

### T-054 — e2e da caixinha vazia e do ajuste [concluida]
- refs: AC-091, AC-092
- depende: T-053
- motivo_depende: o roteiro clica no cartão e no link que T-053 cria; sem eles o caso não tem o que provar
- escreve: testes/e2e.mjs
- possui: -
- le: -
- contexto: spec/features/caixinha-visivel-ajuste-guardado.md, testes/e2e.mjs, src/TelaInicio.html
- prova: o cartão vazio aparece em 390 px, leva ao primeiro Guardar e some no mês passado; Ajustar abre a categoria, edita o lançamento para 2000, apaga e o link some
- verifica: CHROME_PATH=/usr/bin/google-chrome E2E_SO="caixinha vazia" node testes/e2e.mjs && CHROME_PATH=/usr/bin/google-chrome E2E_SO="meta de economia" node testes/e2e.mjs
- executor: mecanico

### T-055 — Spec e documentação [concluida]
- refs: AC-091, AC-092
- depende: T-053, T-054
- motivo_depende: a documentação descreve o comportamento que as tarefas anteriores provaram
- escreve: spec/features/caixinha.md, spec/features/caixinha-visivel-ajuste-guardado.md, spec/estado.md, docs/ARQUITETURA.md, docs/USAR.md
- possui: -
- le: -
- contexto: docs/plans/081226-caixinha-visivel-ajuste-guardado.md
- prova: a spec registra o cartão vazio no mês atual e o Ajustar; o guia ensina as duas entradas; a arquitetura registra a regra da lista
- verifica: sh spec/_fontes/verificar-documentacao.sh
- executor: principal

### T-056 — Release 3.10.1 [concluida]
- refs: US-027, US-028
- depende: T-053, T-054, T-055
- motivo_depende: o release fecha depois do código, dos casos e da documentação, junto da 3.10.1 da descrição no celular
- escreve: package.json, src/Codigo.gs, CHANGELOG.md, versao.json
- possui: -
- le: -
- contexto: docs/plans/081226-caixinha-visivel-ajuste-guardado.md
- prova: package.json e VERSAO_APP em 3.10.1; a seção do CHANGELOG cita a caixinha e o Ajustar; versao.json regerado
- verifica: npm run versao && node --test testes/versao.test.mjs
- executor: mecanico
```
