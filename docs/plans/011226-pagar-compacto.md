# Cartão "O que falta pagar" compacto

- **Data:** 01/12/2026
- **Status:** implementado em 01/12/2026
- **Profundidade:** SPECIFY + IMPLEMENT (`src/TelaInicio.html`, `src/Estilos.html`, `src/App.html`, `testes/e2e.mjs`, `docs/USAR.md`, `docs/ARQUITETURA.md`)
- **Nota (01/12/2026):** o limite fixo de três itens virou preenchimento do espaço livre; o cartão mostra quantos couberem e só as telas menores mantêm três. Ver 3.7.11.

## 1. Problema

O usuário relatou que o cartão "O que falta pagar" não pode crescer mais do que o cartão principal à esquerda, porque a tela fica feia quando isso acontece. A lista aparece inteira, sem limite de itens, e o cartão vazio também ficou mais alto que o herói na referência enviada. O pedido inclui mostrar "alguns" itens e um botão "ver mais" que abra a gaveta lateral; no celular, a folha de baixo já é o padrão do app.

## 2. Contexto

| # | Fato | Onde |
|---|---|---|
| F1 | O cartão renderiza todos os itens de `porCat` com falta, em três grupos, sem limite. | `src/TelaInicio.html::cartaoPagar()` |
| F2 | A folha comum já vira painel lateral de 460 px a partir de 1024 px e bottom sheet abaixo disso, com fundo inerte e retorno de foco. | `src/Folhas.html::abrirFolha()` |
| F3 | No desktop com 1280 px ou mais, herói e "O que falta pagar" dividem a mesma linha da grade; o cartão mais alto define a altura da linha. | `src/Estilos.html` (`grade-inicio.fase-atual`) |
| F4 | O cartão vazio ilustrado é intencional desde a 3.0.0. | `spec/features/visual-dashboard-imagem.md` (AC-003) |

## 3. Decisão de UX/UI

- O cartão do Início mostra **até três itens**, na ordem de urgência que já existe: contas pelo dia de vencimento, depois Guardar, depois a receber.
- Quando há mais, aparece **Ver todos (N)** embaixo da lista. N é o total de itens dos três grupos.
- **Ver todos** abre a folha do mês com a lista completa, mantendo os três grupos, os totais e os mesmos botões (Confirmar/Liberar, Guardar, Recebi/Não vem). No computador ela desliza da direita; no celular, sobe de baixo.
- A partir de 1280 px, o cartão fica contido na altura da linha definida pelo herói (`contain: size` + `overflow: hidden`). Assim ele nunca empurra o herói, mesmo com zoom ou fonte maior; o conteúdo visível é limitado a três itens e o restante tem a folha como destino.
- O estado vazio continua com a ilustração e a frase "Tudo em dia! 🎉".

## 4. Implementação

- `gruposAPagar(r, ano, mes)` concentra a seleção, a ordenação e os textos de vencimento usados pelo cartão e pela folha; `itemPagarHtml()` desenha a linha nos dois lugares.
- `cartaoPagar(r)` monta a lista plana dos primeiros itens e o botão `ver-pagar`.
- `abrirPagar()` monta a folha com os grupos completos, totais por grupo e ações via `data-f`; expõe `atualizar` para o `render()` repintar depois de confirmar, liberar ou marcar "Não vem".
- `ACOES` ganha `ver-pagar`. O CSS novo fica em `src/Estilos.html`, junto do cartão.
- Nenhuma regra de cálculo, operação ou sincronização muda.

## 5. Verificação

- `npm run test:e2e`, com um caso novo que prova: até três itens no cartão, botão "Ver todos", altura do cartão igual à do herói e a folha com mais itens e os três grupos.
- `npm test` e `sh spec/_fontes/verificar-entrega.sh`.
- Conferência visual em 1440 px e 390 px.

## 6. Fora de escopo

- Mudar os cálculos de contas a pagar, Guardar ou a receber.
- Mudar a folha de composição do disponível (`abrirDetalheReserva`) ou o fechamento do mês.
- Criar um acordeão no celular: a folha de baixo existente já resolve o "ver mais" sem duplicar padrão.

## 7. Rollback

Reverter o commit devolve o cartão com a lista inteira. A folha nova fica inacessível e não há migração de dado.

## 8. Spec e documentação

- `spec/features/visual-dashboard-imagem.md` (AC-003): registrar que a lista completa passou a ficar em "Ver todos".
- `docs/USAR.md` e `docs/ARQUITETURA.md`: descrever o limite de três itens e a folha.
