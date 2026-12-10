# Feature: Ritmo afiado

> status: em-implementacao
> Plano: `docs/plans/101226-ritmo-afinado.md`

## Contexto

O estado "Acima do ritmo" usa uma tolerância fixa de 12 pontos percentuais e a barra agregada do
Plano do mês soma contas fixas com variáveis; uma conta fixa paga no início do mês pinta alerta
mesmo planejada, enquanto uma categoria que vai estourar o plano fica "No ritmo" até o fim. A
barra de gasto sem plano também aparece cheia, lendo como "no limite". A análise de 10/12/2026
confirmou o traço vertical (dia de hoje) como padrão de mercado; o que muda é a decisão da cor e
da agregação, em regra única, testada e descrita na spec.

## Fora de escopo

Emoji ou carinhas de estado, mudança do traço e da legenda, modelo de vencimento das contas fixas,
limites de `calcularAvisos()`, servidor, formato de dados e qualquer tela fora do ritmo.

---

## Histórias

### US-032 — A barra sem plano não parece estourada

Como usuário, quero que uma categoria com gasto e sem plano tenha barra visualmente distinta, para não ler o preenchimento cheio como "100% do plano usado".

#### AC-112 — Textura sem plano

- **Dado** uma categoria com gasto lançado e sem plano no mês atual
- **Quando** a linha é renderizada no Início, na tela Mês ou na folha da categoria
- **Então** a barra tem preenchimento listrado (classe `semplano`), e não preenchimento sólido
- **E** uma categoria com plano continua com a barra como hoje: sólida, ou tracejada quando o tipo é previsto

### US-033 — "Acima do ritmo" avisa quando a projeção passa do plano

Como usuário, quero que o aviso de ritmo acenda quando o gasto atual projeta estouro no fim do mês, para ser avisado antes de passar do plano.

#### AC-113 — Projeção no mês corrente

- **Dado** o mês atual com 60% decorrido e uma categoria variável com plano de R$ 1.000
- **Quando** o gasto é R$ 600
- **Então** o estado é "No ritmo" e a nota diz "Restam R$ 400"
- **E** com gasto de R$ 610 o estado é "Acima do ritmo" e a nota diz "Acima do ritmo · restam R$ 390"

#### AC-114 — Guarda dos primeiros dias

- **Dado** o mês atual com menos de 25% decorrido e uma categoria variável com plano de R$ 1.000
- **Quando** o gasto é R$ 400
- **Então** o estado é "No ritmo", porque a projeção só vale a partir de 25% do mês
- **E** gasto de R$ 1.001 mostra "R$ 1,00 acima do plano" (estado acima) mesmo antes da guarda

#### AC-115 — Grupos que não têm ritmo

- **Dado** uma conta fixa, uma renda e a categoria Guardar no mês atual
- **Quando** o estado é calculado
- **Então** a fixa nunca recebe "Acima do ritmo" (só "Acima do plano" quando passa), a renda fica neutra e Guardar fica sempre ok

### US-034 — O Plano do mês compara só o consumo variável

Como usuário, quero que o ritmo do Plano do mês considere só as categorias variáveis, para uma conta fixa paga no dia 5 não pintar "Acima do ritmo".

#### AC-116 — Fixa paga cedo fica fora

- **Dado** aluguel fixo de R$ 1.000 com R$ 800 pagos no dia 5 e mercado variável com plano de R$ 1.000 sem lançamento, com 60% do mês decorrido
- **Quando** o Plano do mês é renderizado
- **Então** a barra mostra "gasto R$ 0 de R$ 1.000" e o estado "No ritmo"

#### AC-117 — O herói segue a mesma regra

- **Dado** o mesmo cenário de AC-116
- **Quando** o Início é renderizado no celular
- **Então** a frase do herói diz "Você está no ritmo para fechar <mês>"

#### AC-118 — Sem plano variável

- **Dado** um mês com planos fixos e nenhum plano variável
- **Quando** o Plano do mês é renderizado
- **Então** o bloco mostra "Sem plano de consumo neste mês" com o botão "Criar o plano"
- **E** não mostra a barra de ritmo agregada

### US-035 — Regra única, testada e descrita na spec

Como mantenedor, quero a decisão do ritmo em uma função só, com teste, para ajustar a regra sem divergir entre cartão, herói e linha.

#### AC-119 — Mesma regra em todas as superfícies

- **Dado** o mesmo par gasto/plano/ritmo
- **Quando** o cartão do Plano do mês, o herói e a linha da categoria são renderizados
- **Então** os três chegam ao mesmo estado pela mesma função `estadoRitmo()`
- **E** o teste unitário cobre a guarda de 25% do mês, o gasto igual ao plano e a projeção acima do plano

#### AC-120 — Spec e documentação

- **Dado** o repositório depois da mudança
- **Quando** a regra é consultada na documentação
- **Então** o glossário define "ritmo" e "acima do ritmo" com a projeção e a guarda de 25%
- **E** `docs/ARQUITETURA.md` descreve a agregação só de variáveis e a textura, sem restar nenhum limite `0,12` em `src/`

## Notas técnicas

`estadoRitmo(gasto, plano, ritmo)` nasce pura em `src/Dominio.html` (dentro de `<dominio>`) e é a
única decisão: `plano <= 0` → `neutro`; `gasto > plano + 0,004` → `acima`; `ritmo >= 0,25` e
`gasto > plano × ritmo + 0,004` → `atencao`; senão `ok`. A multiplicação evita a fronteira de
ponto flutuante da divisão. `estadoCategoria()` (`src/Nucleo.html`) só decide o grupo e a fase e
delega. `contasDoMes()` ganha `planoVariaveis`/`gastoVariaveis` (só `grupo === 'variavel'`, fora
Guardar) e perde `planoGastos`/`gastoComPlano`, cujos únicos consumidores são o herói e o cartão
em `src/TelaInicio.html`. Reuso: `barra()` em `src/Componentes.html` ganha a opção `semPlano` (não
há componente novo); o estilo usa `var(--c)` e `color-mix` como `enchido.cat` em
`src/Estilos.html`; a folha da categoria reusa a mesma opção. Nada de dependência nova.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-051 | A guarda de 25% do mês é coerente com o alerta de projeção de `calcularAvisos()`, que já usa `0,25`, e não precisa de outro parâmetro | confirmada | decisão aprovada no plano de 10/12/2026 |
| ASM-052 | A textura usa a cor da categoria (`--c`) via `color-mix`, sem token novo; superfície sem `--c` cai no acento | confirmada | segue o padrão de `enchido.cat` em `Estilos.html` |
| ASM-053 | O herói e o cartão usam a mesma agregação variável, e a frase do herói continua falando do plano de consumo | confirmada | consistência pedida na análise de 10/12/2026 |
| ASM-054 | O cenário e2e "82% do plano" passa a esperar 84% (R$ 840 de R$ 1.000) e o cenário sem plano variável passa a esperar "Sem plano de consumo neste mês" | confirmada | comportamento novo substitui o antigo, sem manter o misto |
| ASM-055 | Remover `planoGastos`/`gastoComPlano` do retorno de `contasDoMes()` não quebra outro consumidor | confirmada | busca em `src/` de 10/12/2026: só `TelaInicio.html` os lia |

## Perguntas em aberto

Nenhuma. As três decisões de produto (escopo, agregação e tolerância) foram respondidas antes do
plano, em 10/12/2026.

---

## Grafo de execução

```plano
limite: 2
justificativa: cinco tarefas; o gargalo é o contrato de cálculo (T-065), de que telas e documentação dependem; depois dele, T-066 e T-068 rodam juntas e o e2e fecha a prova.
motivo_serial: a etapa 1 tem uma tarefa só porque T-066 e T-068 consomem o contrato de T-065; sem ele não há o que consumir.
devs: 1

### T-065 — Contrato de cálculo: estadoRitmo e agregados variáveis [concluida]
- refs: AC-113, AC-114, AC-119
- depende: -
- escreve: src/Dominio.html, testes/dominio.test.mjs
- possui: ContratoRitmo
- le: -
- contexto: src/Dominio.html, testes/dominio.test.mjs
- prova: os testes de fronteira passam (600/1000/0,60 é ok; 610 é atenção; ritmo 0,10 não acende; 1001 é acima; plano 0 é neutro) e contasDoMes expõe planoVariaveis=1500 e gastoVariaveis=500 na fixture de novembro com mercado 400 e lazer 100
- verifica: node --test testes/dominio.test.mjs
- executor: mecanico

### T-066 — Superfícies: textura sem plano e ritmo só de variáveis [concluida]
- refs: AC-112, AC-115, AC-116, AC-117, AC-118
- depende: T-065
- escreve: src/Nucleo.html, src/TelaInicio.html, src/Componentes.html, src/Estilos.html, src/FolhaCategoria.html
- possui: -
- le: ContratoRitmo
- contexto: src/Dominio.html, src/TelaInicio.html, src/Componentes.html
- prova: barra sem plano listrada; cartão e herói comparam só variáveis; fixa paga no dia 5 não muda o estado; sem plano variável mostra "Sem plano de consumo neste mês"
- verifica: node --test testes/htmlservice.test.mjs
- executor: mecanico

### T-068 — Glossário, ARQUITETURA e USAR [concluida]
- refs: AC-120
- depende: T-065
- escreve: spec/glossario.md, docs/ARQUITETURA.md, docs/USAR.md
- possui: -
- le: ContratoRitmo
- contexto: src/Dominio.html, docs/ARQUITETURA.md
- prova: glossário define ritmo e acima do ritmo com projeção e guarda; ARQUITETURA descreve planoVariaveis/gastoVariaveis, a projeção e a textura; USAR não ensina mais a agregação mista
- verifica: sh spec/_fontes/verificar-documentacao.sh
- executor: mecanico

### T-067 — E2E dos cenários afetados e da textura [concluida]
- refs: AC-112, AC-113, AC-116, AC-117, AC-118
- depende: T-066
- motivo_depende: os cenários exercitam as telas que T-066 escreve; rodar antes provaria o comportamento antigo
- escreve: testes/e2e.mjs
- possui: -
- le: -
- contexto: testes/e2e.mjs, src/TelaInicio.html
- prova: "barra agregada" espera 84% com só variáveis; o cenário do aluguel pago espera "Sem plano de consumo neste mês"; o caso novo confere a classe semplano e a frase do herói
- verifica: E2E_SO="textura sem plano" npm run test:e2e && E2E_SO="barra agregada" npm run test:e2e && E2E_SO="disponível: só o lançado" npm run test:e2e
- executor: mecanico

### T-069 — Release 3.11.6 [pendente]
- refs: US-032, US-033, US-034, US-035
- depende: T-067, T-068
- motivo_depende: o release publica o que o e2e provou e a documentação descreve; o bump antes deixaria a versão sem prova
- escreve: package.json, src/Codigo.gs, CHANGELOG.md, versao.json
- possui: -
- le: -
- contexto: docs/plans/101226-ritmo-afinado.md
- prova: package.json e VERSAO_APP em 3.11.6; a seção 3.11.6 do CHANGELOG cita o ritmo por projeção, a agregação variável e a textura; versao.json regerado
- verifica: npm run versao && node --test testes/versao.test.mjs
- executor: mecanico
```
