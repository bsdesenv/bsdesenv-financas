# Ritmo afiado: projeção, agregação variável e textura sem plano

> Data: 10/12/2026
> Feature: `spec/features/ritmo-afinado.md`

Plano de mudança em quatro fases. O traço vertical (dia de hoje) não muda: a análise de
10/12/2026 confirmou que o marcador é o padrão de apps de finanças (Beyond Budget, Bluecoins,
Copilot) e que carinhas de emoji não pertencem ao gênero. O que muda é o que decide a cor.

## Problema

Quatro pontos tornam o ritmo menos honesto do que a barra sugere:

1. **Tolerância fixa de 12 pontos percentuais.** `estadoCategoria()` (`src/Nucleo.html`) e as
   duas cópias inline em `TelaInicio.html` (herói e cartão) acendem "Acima do ritmo" quando o
   gasto passa o ritmo em 12 p.p. No dia 20 de 31 (65% do mês), gastar 76% do plano ainda é
   "No ritmo", mesmo projetando 118% no fim do mês. Copilot acende pela projeção; TrackMyRupee
   usa 5 p.p. — a nossa é a mais frouxa das três.
2. **Barra agregada mistura fixas e variáveis.** Em `contasDoMes()` (`src/Dominio.html`),
   `planoGastos` e `gastoComPlano` somam todas as categorias de consumo, inclusive as fixas.
   Aluguel pago no dia 5 pinta "Acima do ritmo" no começo do mês, mesmo planejado. Copilot
   remove recorrentes do gráfico de ritmo exatamente por isso.
3. **"Sem plano" parece estourado.** `linhaCat()` (`src/Componentes.html`) desenha a barra cheia
   a 100% na cor da categoria quando há gasto sem plano: preenchimento total lê como "no limite
   do plano", não como "sem referência".
4. **Regra triplicada e sem teste.** O `0.12` aparece em três lugares; `estadoCategoria()` não
   tem teste unitário; a regra não está na `spec/`, só em `docs/ARQUITETURA.md`.

## Decisões tomadas (10/12/2026)

| Decisão | Escolha |
|---|---|
| Escopo | Tudo, em etapas: textura, regra, agregação, dívida técnica e spec |
| Barra agregada | Só categorias variáveis; fixas continuam no disponível e em "O que falta pagar" |
| Tolerância | Projeção de fechamento, com guarda para os primeiros dias |
| Devs | 1 |

## Regra nova

Uma função pura em `src/Dominio.html`, dentro dos marcadores `<dominio>`:

`estadoRitmo(gasto, plano, ritmo)`:

1. `plano <= 0` → `neutro`.
2. `gasto > plano + 0,004` → `acima` (a tolerância de meio centavo já usada hoje).
3. `ritmo >= 0,25` e `gasto > plano × ritmo + 0,004` → `atencao`.
4. senão → `ok`.

A comparação é `gasto > plano × ritmo`, nunca `gasto / ritmo > plano`: evita a fronteira de
ponto flutuante (600 ÷ 0,6 pode dar 1000,0000000000001). A guarda de 25% é a mesma de
`calcularAvisos()` e significa "a partir do oitavo dia, num mês de 31".

`estadoCategoria()` passa a delegar: renda continua `neutro`, Guardar continua `ok`, e só
categoria variável no mês atual consulta `estadoRitmo()`. Fixa, renda e Guardar nunca recebem
`atencao`.

### Agregação

`contasDoMes()` ganha `planoVariaveis` e `gastoVariaveis`, somando só `grupo === 'variavel'`
(fora Guardar): o plano soma todo plano variável; o gasto soma o lançado variável que tem plano,
como o par antigo fazia. `planoGastos` e `gastoComPlano` saem, porque os únicos consumidores
(`TelaInicio.html`) passam a usar os campos novos. O herói e o cartão do Plano do mês usam
`estadoRitmo()` — sem comparação inline.

### Textura sem plano

`barra()` ganha a opção `semPlano`. O preenchimento recebe a classe `semplano`, desenhada em
`src/Estilos.html` com listras diagonais na cor da categoria (`var(--c)`) via `color-mix`, sem
token novo. `linhaCat()` e a folha da categoria (`FolhaCategoria.html`) passam a opção quando
`plano <= 0` e há gasto. O texto "Sem plano" continua ao lado; a barra segue `aria-hidden`.

### Spec e documentação

- `spec/glossario.md`: entram **ritmo** (fração do mês decorrida, a marca vertical) e **acima do
  ritmo** (projeção que passa do plano a partir de 25% do mês), com o par **acima do plano**.
- `docs/ARQUITETURA.md`: a tabela de totais e os dois itens de ritmo passam a descrever
  `planoVariaveis`/`gastoVariaveis`, a projeção e a textura.
- `docs/USAR.md`: a descrição do Plano do mês diz que o ritmo compara só as variáveis e que o
  aviso olha a projeção.

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Manter os 12 p.p. | Deixa passar estouro projetado: no dia 20, 76% do plano é "No ritmo" |
| Margem relativa (ex.: ritmo × 1,20) | Simples, mas não responde à pergunta que importa: "vou estourar o plano?" |
| Esperado por vencimento das fixas | Mais fiel, porém depende de recorrência e dia para toda conta fixa; fica para outra feature |
| Emoji por estado (carinhas) | Fora do gênero e do padrão do projeto; estado já tem cor, palavra e número |

## Riscos

- **Alarme cedo demais.** A projeção acende mais cedo que os 12 p.p.; a guarda de 25% e os testes
  de fronteira (60% do mês, 60% do plano) limitam o ruído. Compra grande e isolada ainda pode
  acender, o que é o comportamento correto de uma projeção.
- **Agregado só de variáveis esconde aderência das fixas.** O bloco "O que falta pagar" e o
  disponível continuam cobrindo as fixas; o cartão do Plano do mês passa a falar só do consumo
  variável.
- **Cenários e2e existentes mudam de expectativa** ("82% do plano", "0 de 1.000"). São atualizados
  na mesma feature, e o caso novo cobre a textura e a projeção.
- **Ponto flutuante.** Comparação por multiplicação com tolerância de meio centavo, nunca divisão.
- **Estado intermediário do branch.** T-065 remove `planoGastos`/`gastoComPlano` antes de T-066
  trocar os consumidores; entre os dois commits o Plano do mês do branch fica sem os campos. A
  feature só é publicada no release 3.11.6, e o e2e só roda depois de T-066.

## Rollback

Reverter os commits da feature. Não há migração, formato de operação nem dado novo: tudo é
cálculo de front e texto. O release 3.11.6 acompanha; voltar de versão exige um release novo,
como sempre.

## Verificação

- `node --test testes/dominio.test.mjs` nas fronteiras de `estadoRitmo()` e nos totais novos.
- `E2E_SO` nos cenários tocados durante a execução; `npm run test:e2e` inteiro no fechamento.
- `npm test` e `sh spec/_fontes/verificar-entrega.sh`.
- Antes do `main`: `sh testes/portao-publicacao.sh`.

## Fora de escopo

Emoji, mudança do traço ou da legenda, modelo de vencimento das contas fixas, limites de
`calcularAvisos()`, servidor, formato de dados, versão além do release 3.11.6.

## Execução

O grafo executável, com tarefas, ondas e contratos, está em `spec/features/ritmo-afinado.md`.
