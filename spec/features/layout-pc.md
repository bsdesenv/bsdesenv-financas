# Feature: Layout PC

> status: implementada
> Plano: docs/plans/091226-layout-pc.md

## Contexto

O app tem as telas principais de PC, mas o Início desperdiça espaço com a Caixinha e trunca categorias; Mês permanece em coluna única em monitores largos.

## Fora de escopo

Cálculos, dados, navegação, Planilha, Extrato, Ajustes e layout mobile. Implementar depois de layout-inicio-moderno para evitar escrita concorrente em TelaInicio e Estilos.

---

## Histórias

### US-024 — Aproveitar a largura do PC

Como pessoa que acompanha as finanças no computador, quero ver o panorama sem desperdício de espaço nem nomes truncados, para comparar compromissos e categorias com clareza.

#### AC-072 — Preservar módulos

- **Dado** o Início com lançamentos e planos
- **Quando** abre entre 1024 e 1728 px
- **Então** Disponível, contas, Caixinha, Plano do mês, Onde foi, Avisos e Últimos lançamentos continuam acessíveis
- **E** as ações existentes mantêm seus destinos

#### AC-073 — Compactar Caixinha

- **Dado** o Início em 1280 px ou mais
- **Quando** contas e Caixinha são exibidas
- **Então** Caixinha fica abaixo de “O que falta pagar” na coluna direita
- **E** Guardar/Abrir continua abrindo a Caixinha

#### AC-074 — Ler nomes de categoria

- **Dado** uma categoria com nome longo
- **Quando** aparece em Plano do mês ou Onde foi entre 1280 e 1440 px
- **Então** o nome completo aparece em até duas linhas
- **E** valores, estado e ação permanecem visíveis

#### AC-075 — Adaptar Mês

- **Dado** Mês em janela de 1440 px ou mais
- **Quando** Acompanhar está aberto
- **Então** os grupos aparecem em duas colunas, mantendo nome, valor, plano e estado

#### AC-076 — Preservar breakpoints

- **Dado** o app em 1024, 1280, 1440 ou 1728 px, claro ou escuro
- **Quando** Início e Mês são exibidos
- **Então** não há sobreposição nem rolagem horizontal da página

#### AC-077 — Manter teclado e foco

- **Dado** uma tela alterada
- **Quando** navegada por teclado
- **Então** os controles mantêm rótulo, ordem e foco visível

## Notas técnicas

Inspecionar src/TelaInicio.html, src/TelaMes.html e src/Estilos.html. Preservar data-acao. Cobrir os breakpoints e nomes longos em testes/e2e.mjs.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-001 | Duas colunas no Mês cabem a partir de 1440 px | fechada | validar nomes, valores e ações na prévia |
| ASM-002 | layout-inicio-moderno termina antes desta feature | fechada | dependência de sequência registrada no plano |

## Perguntas em aberto

nenhuma.

## Grafo de execução

```plano
limite: 1
justificativa: três tarefas compartilham Estilos; revisão visual integrada é o gargalo.
devs: 1
motivo_serial: T-041 abre a onda porque T-042 edita Estilos, que T-041 também altera.

### T-041 — Reorganizar o Início PC [concluida]
- refs: AC-072, AC-073, AC-074, AC-076
- depende: -
- escreve: src/TelaInicio.html, src/Estilos.html
- possui: -
- le: -
- contexto: docs/plans/091226-avaliacao-layout-pc.md (capturas de referência em docs/estudos/, não versionadas)
- prova: Caixinha ocupa a coluna direita e nomes cabem em 1280 e 1440 px
- verifica: npm run preview
- executor: pleno
- decidir: acomodar 1024–1280 px sem truncar nomes e sem alterar as ações

### T-042 — Adaptar a tela Mês [concluida]
- refs: AC-075, AC-076
- depende: T-041
- escreve: src/TelaMes.html, src/Estilos.html
- possui: -
- le: -
- contexto: src/TelaMes.html, src/Estilos.html
- prova: duas colunas em 1440 px e uma em 1280 px, sem corte de valores
- verifica: npm run preview
- executor: pleno
- decidir: distribuir grupos sem reduzir a leitura das linhas

### T-043 — Cobrir responsividade e foco [concluida]
- refs: AC-072, AC-073, AC-074, AC-075, AC-076, AC-077
- depende: T-041, T-042
- motivo_depende: os testes precisam das duas telas estabilizadas para fixar os comportamentos visuais e de foco
- escreve: testes/e2e.mjs
- possui: -
- le: -
- contexto: spec/features/layout-pc.md, testes/e2e.mjs
- prova: e2e cobre breakpoints, categoria longa, Caixinha e foco
- verifica: npm run test:e2e
- executor: mecanico
```
