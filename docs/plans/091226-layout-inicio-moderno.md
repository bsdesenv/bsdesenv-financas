# Layout moderno para o Início

- **Data:** 09/12/2026
- **Status:** implementada
- **Feature:** `spec/features/layout-inicio-moderno.md`
- **Referência visual:** `docs/estudos/visualizacao-antes-depois.html` (pasta de estudo, não versionada)

## Problema

O mockup inicial não representava o produto atual: removia gráficos e Caixinha e não deixava claro que cada categoria em “Onde foi” abre seus lançamentos. A proposta revisada deve modernizar o Início sem apagar os módulos existentes nem apresentar controles falsamente interativos.

## Direção

- Preservar os dados, cálculos e ações atuais; mudar hierarquia, composição e estilo responsivo.
- Dar protagonismo ao disponível e a “O que falta pagar”, mantendo visíveis a Caixinha, “Plano do mês”, “Onde foi”, últimos lançamentos e gráficos existentes.
- Mostrar ao menos duas categorias no cartão Plano do mês, com seus valores e progresso; preservar “Ver todas as categorias”.
- Em “Onde foi”, manter categorias como controles reais: toque/teclado abre a lista de lançamentos daquela categoria e período, reutilizando o comportamento existente.
- Preservar o gráfico anual e tornar seus meses navegáveis conforme a tela Planilha atual.
- Fazer Caixinha abrir a folha correspondente. Todos os links, botões e affordances visuais devem ter ação funcional, foco visível e rótulo acessível; elementos informativos sem ação não devem parecer botões.
- Aplicar acabamento mais contemporâneo com tipografia, espaçamento, superfícies e contraste coerentes com os temas existentes; sem framework nem recurso externo.

## UX e evidência

O desenho usa revelação progressiva para manter a visão geral legível e deixar detalhes a um toque, seguindo a orientação da [Nielsen Norman Group](https://www.nngroup.com/articles/progressive-disclosure/). Alvos e foco devem respeitar WCAG 2.2, incluindo tamanho mínimo AA e foco não encoberto ([W3C](https://www.w3.org/TR/WCAG22/)). O layout atual e as interações serão conferidos com `npm run preview`; não há dados de telemetria que autorizem remover conteúdo por frequência presumida.

## Escopo e prova

Frontend do Início e estilos compartilhados. Sem alterar domínio financeiro, dados, sincronização, navegação global ou funcionalidades de outros módulos. Provar em celular, tablet e desktop, temas claro/escuro, estado com lançamentos e estado vazio; ativar cada controle por toque e teclado. Rodar testes e portões exigidos pelo projeto antes da entrega.

## Rollback

Reverter o commit da mudança visual. Código temporário só poderá ser removido depois de confirmar que nenhuma tela ainda o utiliza.

## Atualização de execução — 09/12/2026

Implementada na branch `feat/layout-inicio-pc-20261209`. A inspeção confirmou que as ações de categoria, Caixinha e gráfico já eram funcionais; a implementação preservou esses comportamentos e aplicou a composição responsiva compartilhada com o plano PC.
