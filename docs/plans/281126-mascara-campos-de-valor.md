# Máscara de centavos em todos os campos de valor

- **Data:** 28/11/2026
- **Status:** implementado em 28/11/2026
- **Profundidade:** SPECIFY + IMPLEMENT (`src/App.html`, `testes/e2e.mjs`, `docs/USAR.md`)

## 1. Problema

O usuário relatou: "ainda possuímos campos de input de valores sem máscara padrão igual temos quando clicamos no + na visão celular".

## 2. Contexto

| # | Fato | Onde |
|---|---|---|
| F1 | O `+` no celular formata o valor a cada dígito (`st.cents` → `moeda()`), mas é um `<output>`, não um campo. | `src/App.html:2376` |
| F2 | Os demais campos de valor (`input.entrada.valor`) eram crus: `meta-guardar`, `pl-*`, `ed-valor`, `rc-valor`, `cc-limite`, `fc-valor`, `fc-plano`, `bv-*`. | `src/App.html` |
| F3 | A máscara global anterior foi removida de propósito (`docs/plans/melhorias-ux-ui-v3.md:425`): apagava o sinal "−" de estorno e tratava a digitação como centavos sem o display claro. `docs/USAR.md` registrava "não há mais máscara". | plano v3, `docs/USAR.md:63` |

## 3. Decisão (do usuário, em 28/11/2026)

Máscara de centavos em **todo campo que recebe dinheiro**, com display claro enquanto digita: `15` → 0,15; `156` → 1,56; `1563` → 15,63. Para R$ 1.500,00, digita-se `150000`. Os bugs que motivaram a remoção voltam a ser tratados: o sinal de estorno é preservado e o campo mostra o valor formatado (`R$ 15,63`), o que elimina a ambiguidade da versão antiga.

Exceção: campos que aceitam sintaxe multi-valor (`10 20,50`, `36*4`) — hoje só `#fc-valor` — ficam sem máscara (`data-multi`), pois a máscara os incompatibiliza.

## 4. Implementação

- `mascararValor(input)` junto dos interpretadores de texto: extrai dígitos, preserva sinal `−`/`-` à esquerda, formata com `moeda()`; campo vazio segue vazio (limite opcional continua nulo se nada digitado). `src/App.html:82`.
- Ouvinte global delegado em `input` para `input.valor:not([data-multi])`, ao lado do `focusin` que já seleciona tudo. `src/App.html:4945`.
- `data-multi` no `#fc-valor`. `src/App.html:3085`.
- Todos os campos continuam lidos por `paraNumero`, que já aceita "R$ 1.500,00" e "−50".

## 5. Verificação

- `testes/e2e.mjs`: caso do planejamento reescrito para provar a máscara (`15` grava 0,15; `150000` grava 1500); valores digitados nos demais casos viram centavos (`40000`, `35000`, `15000`, `790000`, `185000`, `50000`, `32000`, `120000`, `130000`, `25000`, `200000`, `80000`); `#fc-valor` segue provando que não tem máscara.
- `npm run test:e2e`, `npm test` e portão `sh spec/_fontes/verificar-entrega.sh`.

## 6. Fora de escopo

- Mudar a sintaxe multi-valor ou levar máscara ao `#nv-texto` do computador.
- Teclado próprio nos demais campos (a máscara atende pelo teclado do sistema).
