# Plano: simplificação da meta de economia

- **Data:** 10/12/2026
- **Status:** em execução
- **Feature:** `spec/features/meta-economia-simplificada.md`
- **Referência:** conversa com o dono; captura do bloco atual com 5 números e 3 botões de peso igual

## Problema

O bloco da meta de economia (Plano do mês, no Início) mostra guardado, meta, falta, sugestão e um campo de edição ao mesmo tempo, com três botões de peso igual (Guardar falta, Usar sugestão, Limpar meta). A relação meta − guardado = falta fica implícita; o campo permanente parece um dado, não um controle; "Usar sugestão" compete com a meta já digitada; e no celular a faixa repete o que o tile "Guardado" já diz.

## Decisões

- A meta vira uma conversa de três estados (mais o estado sem categoria Guardar), com uma linha de estado, a barra e **uma ação por estado**:
  - **Sem categoria Guardar:** "Sem meta este mês · crie a categoria Guardar para separar antes de gastar." + primário "Criar "Guardar" com R$ X" (como hoje, sem mudança de ação).
  - **Sem meta:** rótulo "Guardado R$ X · sem meta ✏" (ou "Defina quanto quer guardar."), com a sugestão como escolha: "Usar R$ X" (primário) e "Digitar" (abre o editor). Sem sugestão, só "Definir meta".
  - **Com meta e falta:** "Guardado R$ X de R$ Y ✏", barra, "Falta R$ Z." e primário "Guardar R$ Z" (a ação `meta-guardar` de hoje).
  - **Meta atingida:** mesma linha, barra cheia, "✓ Meta guardada." e o link "Ver na caixinha ›" (ação `caixinha`); sem botão primário.
- **Edição inline sob demanda:** o campo de meta (com selo "salvo" e o **Limpar** como link, quando há meta gravada) vive num bloco `.pm-editar` oculto; o ✏ da linha e o "Digitar"/"Definir meta" abrem-no e focam o campo. Nenhum cálculo muda (`planoExp`, `planoGravado`, `celReal`, `sugestaoMeta`).
- **Dois alvos de edição distintos e nomeados:** o valor **guardado** é um link que abre a categoria Guardar no mês (editar/apagar transferências, hoje `ajustar-guardado`); o **✏** ao lado da meta abre o editor do valor da meta. No celular, o ✏ mora no tile "Guardado" ("meta deste mês ✏").
- **"Limpar meta"** deixa de ser botão de peso igual e entra no editor como link; continua com Desfazer.
- **Ação nova:** `meta-editar` (abre/fecha o editor e foca o campo); `meta-foco` passa a abrir o editor antes de focar.
- No celular a faixa sai (o tile Guardado responde); no computador a faixa encolhe para uma linha com o estado embutido.
- Números do bloco continuam os mesmos e a barra mantém o estado `acento`.

## Escopo e prova

`src/TelaInicio.html`, `src/App.html` (ações `meta-editar`/`meta-foco`), `src/Estilos.html`, `testes/e2e.mjs` e `docs/USAR.md`. Provar os quatro estados no preview (claro/escuro, 320/390/1024/1440 px): sem Guardar, sem meta com sugestão, com falta, meta atingida; teclado abre o editor e Esc devolve o foco. e2e atualizados: leitura do campo com o editor oculto, Limpar dentro do editor, Ver na caixinha no estado atingido.

## Fora de escopo

Cálculo de meta, guardado, sugestão e disponível; folha da categoria Guardar; caixinha; folha detalhe-reserva ("Como funciona"); layout dos demais cartões.

## Rollback

Reverter os commits da branch; o bloco volta à faixa + campo permanente. Nenhuma migração de dados.

## Fases

SPECIFY e PLAN/TASKS na feature; IMPLEMENT nesta branch com preview e portões.

## Atualização de execução — 10/12/2026

Implementada na branch `feat/meta-economia-simplificada-20261210`: os quatro estados provados no preview (PC 1440 e celular 390/320 px) — sem Guardar (Criar "Guardar"), sem meta ("Defina quanto quer guardar." + Usar R$ X / Digitar), com falta ("Falta R$ Z." + Guardar R$ Z) e meta atingida ("✓ Meta guardada." + Ver na caixinha ›); o editor abre pelo ✏ da faixa (PC) ou do tile Guardado (celular), foca o campo e traz o Limpar; o valor guardado abre a categoria Guardar. Correção de meio de caminho: o tile Guardado saía fora do wrapper `.plano-tiles` e vazava no PC — wrapper agora fecha depois dos dois blocos; o e2e do Ajustar aponta para o alvo visível do PC. e2e 154/154, `npm test` 346/346, portão de entrega verde.

**Spec:** nenhuma regra de domínio muda.
