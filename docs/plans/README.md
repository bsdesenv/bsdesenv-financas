# Planos e análises

Índice de planos, análises e pareceres do projeto.

| Data | Arquivo | Sobre |
|---|---|---|
| 25/11/2026 | `251126-faixa-do-apps-script.md` | Análise: tirar a faixa cinza do Apps Script (moldura + `ALLOWALL`); descartado por complexidade, segurança e diversidade de navegadores |
| 25/11/2026 | `251126-parecer-de-consumo.md` | Parecer de consumo: primeiro, janela pré-kit; 1 melhoria proposta (medidor `--desde`) |
| 26/11/2026 | `261126-liberar-sobra-do-plano.md` | UX/UI para liberar a sobra de um plano: verbo único, ação na composição, aviso no fim do mês |
| 26/11/2026 | `261126-fechar-mes-de-uma-vez.md` | Fechar o mês de uma vez: lote "Não aconteceu" no fechamento e frase sobre plano com gasto |
| 27/11/2026 | `271126-parcelar-no-celular.md` | UX/UI do Parcelar no celular: quantidade em lista, painel no lugar do teclado de dígitos e sem rolagem mínima |
| 03/12/2026 | `031226-parecer-de-consumo.md` | Parecer de consumo: janela pós-kit (US$ 53.77, 1303 chamadas); alavancas do kit funcionaram; 3 melhorias do medidor propostas |
| — | `melhorias-ux-ui-v3.md` | Melhorias de UX/UI para a versão 3 |
| — | `redesign-ux-ui.md` | Redesign de UX/UI |

Todo novo plano entra aqui na data em que é escrito.
| 26/11/2026 | `261126-instalador-e-atualizador-ux.md` | UX/UI do instalador e do atualizador: trilha de passos, progresso real, fechar o ciclo da atualização, PC e celular |
| 28/11/2026 | `281126-mascara-campos-de-valor.md` | Máscara de centavos igual à do "+" em todos os campos de valor; multi-valor sem máscara |
| 29/11/2026 | `291126-validacao-oauth.md` | Verificação OAuth do instalador: acabar com o aviso de app não verificado e o teto de 100 usuários; página de privacidade e passos do console |
| 29/11/2026 | `291126-visual-dashboard-imagem.md` | Visual do dashboard igual à imagem de referência: herói em gradiente com anel, ícones por categoria, avisos em cartão próprio, tema no topo |
| 30/11/2026 | `301126-organizacao-e-componentizacao.md` | Organização, componentização e clean code em fases, sem mudar layout, funcionalidade ou regra: módulos do servidor, domínio puro, núcleo, telas, folhas e ações |
| 01/12/2026 | `011226-pagar-compacto.md` | Cartão "O que falta pagar" compacto: usa o espaço sem passar da altura do herói, "Ver todos" na folha lateral/bottom sheet e três itens no celular |
| 07/12/2026 | `071226-caixinha.md` | Caixinha: sobra do mês guardada à parte, fora dos cálculos, com destino exclusivo no fechamento |
| 07/12/2026 | `071226-caixinha-resgate.md` | Resgate da caixinha com sobra do ano e renda extra: divisão automática, saldo corrido e lançamento único; executado |
| 07/12/2026 | `071226-aviso-de-versao-nova.md` | Aviso de versão nova em até 1 h: resultado guardado por 1 h em vez de 24 h; versão 3.8.1 |
| 07/12/2026 | `071226-portao-de-publicacao.md` | Portão de publicação: ensaio que instala e atualiza como o instalador e abre o app com o que foi gravado; nada vai ao main sem ele (R-012) |
| 08/12/2026 | `081226-atualizar-instalacao-manual.md` | Quem instalou à mão (antes da 2.7) atualiza sozinho pelo site, inclusive no celular: app novo ligado à mesma planilha, cópia de segurança automática pelo app, prova técnica antes de codar e recado pronto; fases 1 a 5 executadas: 3.9.0 no main e instalador na implantação 10; fase 6 executada: 3.9.1 no main e instalador na implantação 11 |
| 08/12/2026 | `081226-cores-por-instalacao.md` | Cor do app por instalação: 5 paletas na instalação e em Ajustes; ícone do atalho no Android; escolha local, sem telemetria |
| 08/12/2026 | `081226-descricao-no-celular.md` | Descrição no celular: modo de escrita que tira o teclado de dígitos, mantém campo e Salvar visíveis com o teclado do sistema e faz Enter concluir em vez de salvar |
| 08/12/2026 | `081226-caixinha-visivel-ajuste-guardado.md` | Caixinha visível vazia no mês atual e link Ajustar no guardado da meta; lista de lançamentos da folha deixa de ser recortada |
| 09/12/2026 | `091226-guardado-da-meta-na-caixinha.md` | Guardado confirmado da meta na caixinha, com vínculo ao lançamento, resgate em três origens e sem backfill; release 3.11.0 |
| 09/12/2026 | `091226-aviso-de-versao-automatico.md` | Aviso de versão nova sem abrir Ajustes: consulta a cada 5 min em vez de 1 h; entra na 3.11.0 |
| 09/12/2026 | `091226-aviso-de-versao-automatico.md` | Aviso de versão nova com o app aberto: consulta ao versao.json a cada 5 min, bolha e faixa sem abrir Ajustes; e2e do app aberto |
| 09/12/2026 | `091226-caixinha-topo-e-guardar-na-meta.md` | Topo da caixinha em linhas sem quebra e botão Guardar no Plano do mês criando o vínculo na caixinha; release 3.11.1 |
| 09/12/2026 | `091226-mascara-valor-painel-guardar.md` | Campo Valor do Lançar aqui (painel da categoria, inclusive Guardar) recebe a máscara de centavos e um valor por vez; sintaxe vários valores continua no Novo lançamento no computador |
| 09/12/2026 | `091226-layout-inicio-moderno.md` | Modernizar o Início sem retirar gráficos, Caixinha ou drill-down; ao menos duas categorias no plano e todas as affordances funcionais |
| 09/12/2026 | 091226-avaliacao-layout-pc.md | Parecer do PC: cinco telas principais, transição laptop e proposta visual antes/depois do Início |
| 09/12/2026 | `091226-layout-pc.md` | Plano de reorganização do Início e adaptação da tela Mês para PC |
| 09/12/2026 | `091226-layout-inicio-celular.md` | Layout do Início na visão celular conforme mockup: herói compacto de duas linhas, ações rápidas, contas e plano compactos, donut em "Onde foi" e gráfico anual no celular |
| 10/12/2026 | `101226-meta-economia-simplificada.md` | Simplificação da meta de economia: uma linha de estado, uma ação por estado e edição inline sob demanda, com o Limpar dentro do editor |
| 10/12/2026 | `101226-onde-foi-itens-cores.md` | "Onde foi" no celular com 3 itens + Demais categorias e paleta de categorias mais viva, com cinza próprio para Demais; release 3.11.3 |
| 10/12/2026 | `101226-ritmo-afinado.md` | Ritmo afiado: projeção de fechamento no lugar dos 12 p.p., barra agregada só de variáveis, textura para gasto sem plano e regra única testada |
