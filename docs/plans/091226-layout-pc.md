# Plano: adaptação do layout PC

- **Data:** 09/12/2026
- **Status:** implementada
- **Parecer:** docs/plans/091226-avaliacao-layout-pc.md
- **Feature:** spec/features/layout-pc.md
- **Referência visual:** docs/estudos/pc-inicio-depois-proposta-20261209.png (pasta de estudo, não versionada)

## Problema

No Início PC, a Caixinha ocupa uma linha inteira e categorias podem ser truncadas. A tela Mês também deixa largura livre em monitores grandes. A avaliação e as capturas estão no parecer vinculado.

## Decisões

- Manter identidade, navegação, ações, dados e regras financeiras.
- A partir de 1280 px, agrupar “O que falta pagar” e Caixinha na coluna direita.
- Preservar nomes completos de categorias, reduzindo detalhes secundários antes de truncar.
- Em Mês, testar duas colunas a partir de 1440 px; abaixo disso, manter uma.
- Executar depois de layout-inicio-moderno, pois ambas as frentes tocam TelaInicio e estilos compartilhados.

## Escopo e prova

Início e Mês em 1024, 1280, 1440 e 1728 px, claro/escuro, com estado preenchido e vazio. Todos os módulos e ações permanecem acessíveis; nomes não são cortados; não há sobreposição nem rolagem horizontal da página.

## Fora de escopo

Cálculos financeiros, Planilha, Extrato, Ajustes, navegação global, identidade visual e layout mobile.

## Rollback

Reverter os commits visuais em ordem inversa. Se forem criadas classes temporárias, removê-las após confirmar que nenhuma tela as utiliza.

## Fases

SPECIFY e PLAN/TASKS estão registrados nesta feature. IMPLEMENT não iniciada: exige prévia visual nos breakpoints, npm run test:e2e, npm test e portão de entrega.

**Spec:** nenhuma regra de domínio muda.

## Atualização de execução — 09/12/2026

Implementada na branch `feat/layout-inicio-pc-20261209`: Início com Caixinha abaixo de “O que falta pagar” na coluna direita a partir de 1280 px, nomes completos de categoria e Mês em duas colunas a partir de 1440 px. Breakpoints, teclado e ações foram cobertos no e2e.
