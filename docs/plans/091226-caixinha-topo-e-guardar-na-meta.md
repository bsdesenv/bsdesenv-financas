# Caixinha: topo sem quebra e Guardar na meta

- **Data:** 09/12/2026
- **Status:** implementado; release 3.11.1 preparado
- **Profundidade:** SPECIFY + IMPLEMENT (`src/FolhaCaixinha.html`, `src/Estilos.html`, `src/TelaInicio.html`, `src/App.html`, `testes/e2e.mjs`, `docs/USAR.md`, release 3.11.1)

## 1. Problema

Dois ajustes de UX/UI relatados com print em 09/12/2026:

1. **Topo da caixinha.** Os três resumos (sobra do ano, guardado da meta e renda extra) são cartões lado a lado. Em 320–390 px, o valor quebra no meio ("R$ 2.506," / "07") e o rótulo também. A causa é o seletor `.cx-saldo > div`, que aplica `display: flex` a todos os filhos diretos e anula o `grid` de `.cx-partes`; sem grade, cada cartão encolhe pelo conteúdo.
2. **Guardar na meta.** Para confirmar a meta de economia a pessoa precisa abrir **Novo lançamento** e escolher a categoria Guardar. O **Plano do mês** já mostra o que foi guardado e o que falta, mas não oferece a ação; o botão existe só em **O que falta pagar**.

## 2. Decisão

- **Topo da caixinha:** a divisão passa a ser uma lista vertical de três linhas, cada uma com rótulo à esquerda e valor à direita, valor com `white-space: nowrap`. O topo usa a largura toda da folha, então nenhum valor ou rótulo quebra em 320 px, e a leitura ecoa a lista de movimentos abaixo. O seletor do saldo vira `.cx-saldo > div:first-child` para não afetar a divisão.
- **Meta:** quando a categoria Guardar existe e falta valor para a meta, o **Plano do mês** ganha o botão primário **Guardar R$ {falta}** ao lado de **Usar sugestão** e **Limpar meta**. A ação é `confirmarPrevisto(g.id, S.ano, S.mes)` (a mesma de **O que falta pagar**), que lança o que falta, cria o vínculo `g<id>` na caixinha e oferece **Desfazer**. O valor do botão usa `Math.max(0, meta − guardado)` em centavos; sem falta, o botão não aparece.

## 3. Fora de escopo

- Mudar regras da meta, do guardado ou do resgate (R-010 e R-011).
- Criar formulário novo dentro do cartão do Início; o ajuste fino continua em **Ajustar** ou na caixinha.
- Alterar a lista de movimentos da caixinha, o resgate ou o fechamento.
- Migrar dados ou mudar formato de aba/operação.

## 4. Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `src/Estilos.html` | Divisão do topo em linhas; seletor do saldo restrito à primeira linha. |
| `src/FolhaCaixinha.html` | Nenhuma mudança de marcação necessária; a estrutura atual atende à lista. |
| `src/TelaInicio.html` | Botão **Guardar R$ {falta}** no bloco da meta. |
| `src/App.html` | Ação `meta-guardar` chamando `confirmarPrevisto`. |
| `testes/e2e.mjs` | Topo com três origens sem quebra em 320 e 390 px; Guardar da meta lança e cria o vínculo. |
| `docs/USAR.md` | O botão da meta e a leitura do topo da caixinha. |
| `package.json`, `src/Codigo.gs`, `CHANGELOG.md`, `versao.json` | Release 3.11.1. |

## 5. Prova

1. e2e em 320 e 390 px: os três rótulos e os três valores do topo da caixinha ficam em uma linha, sem transbordo.
2. e2e em PC: com meta de 2.000 e nada guardado, **Guardar R$ 2.000,00** no **Plano do mês** cria o lançamento, o vínculo `g...` e o botão some; depois de guardado, o texto mostra `guardado R$ 2.000,00`.
3. `npm test`, `npm run test:e2e` e `sh spec/_fontes/verificar-entrega.sh`.

## 6. Rollback

Reverter o commit. Nenhum dado muda de formato; o layout e o botão podem voltar sem migração.

## 7. Nota (09/12/2026)

A 3.11.1 acabou compartilhada com a máscara de valor do painel da categoria, implementada em paralelo na mesma árvore; o `CHANGELOG.md` e o `versao.json` levam as duas frentes.
