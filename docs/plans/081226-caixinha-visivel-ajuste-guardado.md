# Caixinha visível e ajuste do guardado

- **Data:** 08/12/2026
- **Status:** implementado; release 3.10.1 preparado, junto da descrição no celular
- **Feature:** `spec/features/caixinha-visivel-ajuste-guardado.md`
- **Profundidade:** SPECIFY + PLAN + TASKS + IMPLEMENT (`src/TelaInicio.html`, `src/Estilos.html`, `testes/e2e.mjs`, `spec/`, `docs/`, release pendente)

## 1. Problema

O usuário relatou dois problemas:

1. **Entrada da Caixinha.** A Caixinha só aparecia no Início depois de um movimento, e o único jeito de criar o primeiro era fechar um mês com destino Caixinha. Quem começa já querendo guardar dinheiro não encontra a folha.
2. **Ajuste do guardado.** Depois de usar a meta de economia e tocar em **Guardar**, o valor vira lançamento de Guardar. O cartão passa a mostrar "guardado R$ X" sem nenhum caminho para editar ou apagar esse lançamento; o usuário não consegue reduzir 3000 para 2000.

## 2. O que o app fazia

| # | Fato | Onde |
|---|---|---|
| F1 | `cartaoCaixinha()` retornava vazio sem movimento, então o cartão só existia depois do fechamento com destino Caixinha ou de um movimento impossível de criar. | `cartaoCaixinha()` em `src/TelaInicio.html` |
| F2 | A meta de economia mostrava `guardado R$ X`, mas o valor não era um controle; só o campo da meta e **Limpar meta** existiam. | `cartaoPlanoMes()` em `src/TelaInicio.html` |
| F3 | A folha da categoria lista os lançamentos e a folha de edição permite apagar, mas a lista era espremida. `.folha-corpo` é uma coluna flex rolável e os blocos encolhiam (`flex-shrink: 1`) para caber; `.lista` tem `overflow: hidden`, então a lista de 60 px virava 27 px e os botões ficavam recortados e sem toque. | `.folha-corpo` e `.lista` em `src/Estilos.html`; lista em `abrirCategoria()` de `src/FolhaCategoria.html` |

O F3 foi descoberto no e2e: o clique no lançamento atingia `.folha-corpo`, não o botão. Sem ele, o link **Ajustar** abriria uma lista que não responde.

## 3. O que muda

- No mês atual, o cartão **Caixinha** aparece mesmo vazio, com R$ 0,00 e o convite **Guardar**; o cartão continua abrindo `abrirCaixinha()`, onde o primeiro movimento é lançado. Em meses passado e futuro, o cartão vazio continua escondido.
- Quando há guardado no mês, a meta de economia mostra **Ajustar** ao lado de "guardado R$ X". O link abre a folha da categoria Guardar no mês, que já lista os lançamentos; tocar no lançamento abre a edição, com **Salvar** e **Apagar**.
- Os blocos do corpo da folha deixam de encolher: cada um fica na altura natural e a folha rola. A lista de lançamentos volta a ter a altura do conteúdo e responde ao toque.

## 4. O que não muda

- A meta continua sendo plano; a Caixinha continua sendo saldo à parte, fora dos cálculos (R-011).
- Nenhuma operação de sincronização, aba ou validação muda.
- O cartão vazio não aparece em meses passado ou futuro.
- Nada de editor dentro do cartão do Início: o ajuste usa a folha da categoria que já existe.

## 5. Spec e documentação

- `spec/features/caixinha.md`: AC-057 passa a valer com ou sem movimento no mês atual; ASM-028 vira "substituída".
- `spec/features/caixinha-visivel-ajuste-guardado.md`: US-027/AC-091 e US-028/AC-092.
- `spec/estado.md`: a linha da Caixinha registra a entrada vazia no mês atual.
- `docs/ARQUITETURA.md`: `cartaoCaixinha()`, `cartaoPlanoMes()` e a regra `.folha-corpo > * { flex-shrink: 0; }`.
- `docs/USAR.md`: como entrar na Caixinha e como ajustar o guardado.

## 6. Prova

1. e2e em 390 px: Início sem movimento mostra o cartão com R$ 0,00 e **Guardar**; tocar abre a folha, o primeiro **Guardar** de R$ 200 grava e o cartão passa a mostrar o saldo. Em outubro (passado) sem movimento, o cartão não aparece.
2. e2e em PC: com meta de 3000 e a transferência lançada, **Ajustar** abre a categoria Guardar com o lançamento; editar para 2000 muda o lançamento no servidor; apagar remove e o link **Ajustar** some.
3. `npm test` e a suíte e2e completa no fechamento.
4. `sh spec/_fontes/verificar-entrega.sh`.

## 7. Release

A árvore de trabalho já tinha a 3.10.1 da descrição no celular, ainda não commitada. As duas entregas entram na mesma 3.10.1, e o `versao.json` é regerado depois do código, dos testes e da documentação.

## 8. Rollback

`git revert` do commit. Nenhum dado muda de formato; o cartão vazio e o link podem voltar sem migração.
