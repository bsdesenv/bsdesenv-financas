# Máscara de centavos no campo Valor do painel da categoria

- **Data:** 09/12/2026
- **Status:** implementado
- **Profundidade:** SPECIFY + IMPLEMENT (`src/FolhaCategoria.html`, `src/App.html`, `src/Componentes.html`, `src/FolhaCaixinha.html`, `testes/e2e.mjs`, `docs/USAR.md`, `docs/ARQUITETURA.md`)

## 1. Problema

O campo **Valor** do **Lançar aqui**, no painel lateral da categoria (inclusive a categoria **Guardar**), estava sem a máscara padrão de dinheiro. Era a última exceção de campo simples: ele aceitava vários valores (`217,93 176,15`, `36*4`) e por isso ficava com `data-multi`, fora do ouvinte global da máscara. Na tela, os dígitos apareciam crus e o número crescia da esquerda para a direita em vez de se acomodar como centavos (`15` → 0,15).

## 2. Decisão

Do usuário, em 09/12/2026: **não há por que lançar vários valores no painel; é uma compra por vez.** Aplicar a máscara padrão e remover a sintaxe multi-valor dali.

- O campo passa a ter a mesma máscara de centavos dos demais campos de valor: `15` vira R$ 0,15, `150000` vira R$ 1.500,00, e o sinal de estorno continua preservado.
- Cada toque em **Adicionar** lança **um** valor. A sintaxe de vários valores e o asterisco continuam disponíveis no campo de texto do **Novo lançamento** no computador (`#nv-texto`), que aceita valor e descrição juntos.
- O `data-multi` deixa de existir; o ouvinte global da máscara atende todo `input.valor`.

## 3. Fora de escopo

- Mudar a máscara dos demais campos ou o leitor `paraNumero`/`paraNumeros`.
- Levar máscara ao lançamento rápido e ao campo de texto do Novo lançamento no computador: são campos compostos (valor + descrição), não campos de dinheiro puros.
- Mudar o servidor, as operações de sincronização ou o formato das abas.

## 4. Implementação

- `src/FolhaCategoria.html`: remove `data-multi` do `#fc-valor`; `adicionar` lê um valor com `paraNumero` e registra um lançamento por vez; a dica inicial ensina os centavos.
- `src/App.html` e `src/Componentes.html`: o ouvinte global passa a valer para todo `input.valor`; o docblock da máscara não cita mais exceção.
- `src/FolhaCaixinha.html`: o ouvinte local redundante perde o filtro `data-multi`.
- `testes/e2e.mjs`: o cenário do painel da célula e o de vários valores passam a provar a máscara e um lançamento por vez.

## 5. Verificação

- `npm run test:e2e` — o painel da célula mostra `R$ 1.000,00` ao digitar `100000` e grava 1.000; o painel da categoria mostra `R$ 217,93` ao digitar `21793` e grava um lançamento.
- `npm test` e `sh spec/_fontes/verificar-entrega.sh`.
- Conferência manual: no painel da categoria **Guardar**, o campo **Valor** formata enquanto se digita e não reescreve mais o número da esquerda para a direita.
