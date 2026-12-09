# Feature: Caixinha

> status: implementada
> Nota: plano em `docs/plans/071226-caixinha.md`. Aprovado pelo usuário em 07/12/2026 (“execute”), no branch `caixinha`. As suposições ASM-023 a ASM-030 foram confirmadas e as perguntas QF-003 a QF-005 fechadas com as respostas propostas.
> Resgate (US-020 a US-022): plano `docs/plans/071226-caixinha-resgate.md`, aprovado em 07/12/2026 (“execute”).

## Contexto

O fechamento de um mês com sobra positiva só oferece levá-la como renda ao mês seguinte. Quem quer separar essa sobra do orçamento não tem destino, e a meta mensal de Guardar (um plano) é confundida com uma caixinha (um saldo). A caixinha dá um lugar próprio para o dinheiro que a pessoa quer deixar de fora dos cálculos.

## Fora de escopo

- Várias caixinhas, nome próprio, meta ou rendimento.
- Dividir a mesma sobra entre levar e caixinha.
- Escolher na tela a origem do resgate (sobra ou de fora): o sistema divide sozinho.
- Dividir um resgate entre vários meses de destino.
- CSV próprio da caixinha, integração bancária ou investimento.
- Mudar o cálculo de **Levar a sobra** fora do novo seletor de destino.
- Notificações, lembretes ou gráficos da caixinha.

---

## Histórias

### US-016 — Guardar a sobra do mês na caixinha

Como usuário, quero escolher no fechamento guardar a sobra na caixinha, para que o dinheiro não volte ao orçamento do mês seguinte.

#### AC-051 — Três destinos exclusivos

- **Dado** um mês passado com sobra realizada positiva e nenhum destino escolhido
- **Quando** abro o fechamento desse mês
- **Então** vejo as opções **Levar R$ X para {mês seguinte}**, **Guardar R$ X na caixinha** e **Deixar a sobra em {mês}**
- **E** apenas uma fica selecionada; a padrão é **Levar**

#### AC-052 — Movimento de fechamento

- **Dado** que escolhi **Guardar na caixinha** e fechei o mês
- **Então** a caixinha passa a ter um movimento com id `cAAAAMM`, descrição "Sobra de {mês}", data no último dia do mês e valor igual à sobra realizada
- **E** o mês continua mostrando a mesma sobra realizada
- **E** o Início do mês fechado mostra "Na caixinha: R$ X" com um link para a folha

#### AC-053 — Caixinha não vira renda

- **Dado** que fechei novembro de 2026 com R$ 3.661,62 na caixinha
- **Quando** abro dezembro de 2026
- **Então** o disponível e a renda de dezembro são os mesmos de quando escolho **Deixar a sobra em novembro**
- **E** não existe lançamento "Sobra de novembro" em `lancamentos`

#### AC-054 — Troca de destino e desfazer

- **Dado** um mês fechado com a sobra na caixinha
- **Quando** reabro o fechamento, escolho **Levar para {mês seguinte}** e confirmo
- **Então** o movimento `cAAAAMM` sai da caixinha e o lançamento `sAAAAMM` entra no mês seguinte
- **E** **Desfazer** devolve o movimento à caixinha e remove o lançamento

### US-017 — Consultar e ajustar a caixinha

Como usuário, quero ver o saldo e lançar, editar ou apagar movimentos da caixinha, para manter o dinheiro guardado à parte sob controle.

#### AC-055 — Saldo e movimentos

- **Dado** que a caixinha tem R$ 3.661,62
- **Quando** lanço **Guardar** de R$ 200,00 e depois **Resgatar** de R$ 100,00
- **Então** o saldo mostra R$ 3.761,62 e os dois movimentos aparecem na lista
- **E** o saldo é sempre a soma dos valores assinados

#### AC-056 — Editar, apagar e saldo não negativo

- **Dado** um movimento de R$ 200,00 na caixinha
- **Quando** edito o valor para R$ 150,00 e depois apago o movimento
- **Então** o saldo acompanha cada alteração e **Desfazer** restaura o movimento
- **E** um resgate maior que o saldo é recusado com mensagem, sem gravar

#### AC-057 — Cartão no Início

- **Dado** o Início no mês atual, com ou sem movimento na caixinha
- **Quando** abro o Início
- **Então** vejo o cartão **Caixinha** depois de **O que falta pagar** e antes de **Plano do mês**, com o saldo, o subtítulo "Dinheiro à parte, fora dos cálculos do mês" e o botão **Abrir**
- **E**, sem movimento, o saldo é R$ 0,00 e o botão é **Guardar**; um toque abre a folha, onde **Guardar** lança o primeiro valor
- **E**, nos meses passado e futuro, o cartão só aparece quando há movimento

### US-018 — Caixinha fora dos cálculos

Como usuário, quero que a caixinha fique fora dos cálculos do mês, para que o dinheiro guardado não seja contado duas vezes.

#### AC-058 — Nenhum número mensal muda

- **Dado** um mês com renda, gastos e planos, e uma caixinha com R$ 1.000,00
- **Quando** comparo o Início, o Mês, a Planilha, o Extrato e os totais do ano antes e depois de lançar o movimento na caixinha
- **Então** nenhum valor muda, exceto o saldo da própria caixinha
- **E** a meta de Guardar, as médias e a sobra não contam o valor
- **E** isso vale para Guardar e para o fechamento; o resgate é um lançamento no mês e segue a US-021

### US-019 — Dados preservados na atualização

Como usuário, quero que a caixinha sobreviva ao backup e à atualização, para não perder o que guardei.

#### AC-059 — Backup formato 4

- **Dado** um backup formato 4 com caixinha
- **Quando** exporto e importo em outra planilha
- **Então** a caixinha e seus movimentos são restaurados
- **E** um backup formato 1, 2 ou 3, sem caixinha, importa normalmente com a caixinha vazia

#### AC-060 — Planilha antiga sem a aba

- **Dado** uma planilha antiga sem a aba `caixinha`
- **Quando** abro o app
- **Então** tudo funciona como antes e a caixinha aparece vazia
- **E** a aba `caixinha` só é criada na primeira gravação de um movimento

#### AC-061 — Fluxo no celular e no teclado

- **Dado** o fluxo de fechar na caixinha e lançar um movimento
- **Quando** rodo o e2e em 390 px e só com teclado
- **Então** o fechamento, a folha e o cartão do Início funcionam sem transbordo e com foco visível
- **E** o roteiro cobre fechar, lançar, editar, apagar e desfazer

### US-020 — Resgatar da caixinha para um mês

Como usuário, quero resgatar dinheiro da caixinha para um mês sem decidir de onde ele veio, para usar o dinheiro no orçamento sem contar a mesma sobra duas vezes.

#### AC-062 — Divisão automática

- **Dado** a caixinha com R$ 5.000,00 guardados de fora em setembro de 2026, a sobra de outubro de 2026 (R$ 4.700,00), um resgate de R$ 2.000,00 para novembro e R$ 1.000,00 guardados de fora em dezembro
- **Quando** resgato R$ 3.000,00 com data em dezembro de 2026
- **Então** a folha mostra a prévia "R$ 2.700,00 da sobra de 2026 · R$ 300,00 renda extra", sem pedir a origem
- **E** o Extrato de dezembro ganha um lançamento **Resgate Caixinha** de R$ 3.000,00, e a caixinha fica com R$ 5.700,00

#### AC-063 — Saldo corrido

- **Dado** a caixinha só com a sobra de outubro de 2026
- **Quando** tento resgatar com data em março de 2026, resgatar acima do saldo ou apagar uma entrada que deixaria o saldo negativo em alguma data
- **Então** o formulário recusa e o servidor também recusa a operação
- **E** o valor máximo do formulário é o menor saldo da data escolhida em diante

#### AC-064 — Mês fechado

- **Dado** dezembro fechado com destino Levar ou Deixar
- **Quando** resgato para dezembro
- **Então** o primeiro toque avisa, o segundo grava e atualiza a marca `fechado:`; Desfazer volta o resgate e a marca
- **E**, se dezembro foi fechado com destino Caixinha, o resgate para dezembro é recusado com o aviso para fechar de novo com valor menor

### US-021 — O ano conta só o que é novo

Como usuário, quero que o resgate de uma sobra do ano não conte de novo no resultado, e que dinheiro de fora ou de anos anteriores conte como renda extra, para ver o que de fato sobrou no ano.

#### AC-065 — Resultado desconta só a sobra

- **Dado** o resgate do AC-062
- **Quando** abro dezembro, a Planilha do ano, o gráfico "Sobra mês a mês" e o CSV
- **Então** renda recebida, disponível e sobra realizada de dezembro incluem R$ 3.000,00
- **E** a sobra (resultado), a linha **Renda** da tabela do ano e do CSV e a sugestão de meta descontam R$ 2.700,00 e contam R$ 300,00

#### AC-066 — Virada do ano

- **Dado** a caixinha com saldo no fim de 2026
- **Quando** resgato R$ 700,00 para janeiro de 2027
- **Então** os R$ 700,00 são renda extra em 2027
- **E**, com janeiro de 2027 fechado com R$ 500,00 na caixinha, um resgate de R$ 700,00 para fevereiro usa R$ 500,00 da sobra de 2027 e R$ 200,00 de renda extra; a sobra de janeiro não abate resgate de janeiro

#### AC-067 — Reclassificação

- **Dado** os movimentos do AC-062
- **Quando** apago a sobra de outubro
- **Então** os resgates de novembro e dezembro passam a renda extra e a sobra (resultado) dos dois meses sobe
- **E** o valor dos lançamentos não muda

### US-022 — Resgate Caixinha, categoria técnica

Como usuário, quero ver o resgate numa linha própria, que eu não estrague por engano, para confiar nos números.

#### AC-068 — Folha da caixinha

- **Dado** a caixinha com sobra, dinheiro de fora e resgates
- **Quando** abro a folha
- **Então** o topo mostra Saldo, "Sobra de {ano} disponível" e "Renda extra"
- **E** a lista mostra "Sobra de {mês}" com selo **Sobra**, o dinheiro de fora com selo **Renda extra** e cada resgate com a divisão; **Guardar** só aceita valor positivo e diz "Conta como renda extra quando você resgatar."

#### AC-069 — Categoria protegida e Extrato somente leitura

- **Dado** um resgate lançado
- **Quando** toco nele no Extrato
- **Então** vejo valor, mês, a divisão e **Abrir caixinha**, sem editar nem apagar ali
- **E** a **Resgate Caixinha** não aparece na escolha de categoria, não apaga, não sai de renda, não aceita plano nem recorrência e não ganha sugestão de média

#### AC-070 — Backup

- **Dado** um backup formato 4 com resgates
- **Quando** importo
- **Então** a caixinha, os lançamentos e `categoriaResgate` voltam
- **E** a importação recusa entrada negativa na caixinha e saldo corrido negativo, com motivo

#### AC-071 — Fluxo no celular

- **Dado** o fluxo de guardar de fora e resgatar
- **Quando** rodo o e2e em 390 px
- **Então** a folha, a prévia e o Extrato somente leitura funcionam sem transbordo
- **E** o roteiro cobre resgatar, editar, apagar, desfazer e a virada do ano

---

## Notas técnicas

O contrato compartilhado é `@ContratoCaixinha`, definido aqui e implementado em duas pontas:

- **Aba:** `caixinha` com `['id','ano','mes','dia','descricao','valor']`, opcional e criada na primeira gravação (R-004).
- **Cliente:** `S.dados.caixinha` é um array separado de `anos`; não entra em `contasDoMes`, `resumo`, totais, médias ou gráficos.
- **Operações:** `{ t: 'caixinha', e: { id, ano, mes, dia, descricao, valor } }` e `{ t: 'caixinha-', id }`.
- **Fechamento:** o id `cAAAAMM` é o movimento do mês; `planoSobra` e `levarSobra` são o molde para `planoCaixinha` e `guardarNaCaixinha`.
- **Backup:** formato 4 com `caixinha`; a importação de 1 a 4 trata o campo ausente como lista vazia.
- **Guardado da meta (3.11.0):** o lançamento novo e positivo da categoria de economia cria a entrada `g<idDoLançamento>`, que acompanha edição e deleção; o resgate divide `{ sobra, guardado, extra }`. Ver `spec/features/guardado-da-meta-na-caixinha.md` e R-011.
- **Layout:** a pesquisa e a decisão estão em `docs/plans/071226-caixinha.md`, seção "Pesquisa de layout". Resumo: cartão no Início, fora do herói e do bloco da meta; no mês atual, entre **O que falta pagar** e **Plano do mês**; no passado e no futuro, depois do herói. Sem aba nova. O mês fechado mostra o destino no herói; o fechamento mostra o saldo resultante da caixinha.
- **Arquivos:** `src/Codigo.gs`, `src/Dados.gs`, `src/Operacoes.gs`, `src/Cadastros.gs`, `src/Dominio.html`, `src/Nucleo.html`, `src/FolhaMes.html`, `src/FolhaCaixinha.html`, `src/Index.html`, `src/App.html`, `src/TelaInicio.html`, `src/Componentes.html`, `src/Estilos.html`, `src/FolhaDados.html`, `testes/`.

### `@ContratoResgate` (US-020 a US-022)

Definido aqui; servidor e cliente implementam a mesma regra. O porquê está em `docs/plans/071226-caixinha-resgate.md`.

- **Entrada:** linha da aba `caixinha`, sempre `valor > 0`. Origem pelo id: `cAAAAMM` (`idCaixinha`) é **sobra** do mês de origem; qualquer outro id é **fora**. Sem coluna nova.
- **Resgate:** lançamento comum `{ id, ano, mes, dia, categoriaId, descricao, valor > 0 }` com `categoriaId === config.categoriaResgate`, no mês de destino. Nenhum movimento negativo na caixinha.
- **Categoria técnica:** `cfg categoriaResgate` aponta para uma categoria de renda, protegida como a da sobra (não apaga, não sai de renda), sem plano (`orc`) e sem recorrência (`rec`). Nasce no primeiro resgate, no mesmo lote do `lanc` (`cat` + `cfg` + `lanc`, molde `FolhaMes.html:30`). No cliente: `S.dados.categoriaResgate`, `ehResgate(c)`, `ehTecnica(c) = ehSobra(c) || ehResgate(c)`.
- **Ordem:** chave `(ano, mes, dia, peso, id)`; peso 0 = fora, 1 = resgate, 2 = sobra; a sobra usa dia 32 (fim do mês de origem) e tira ano e mês do id, nos dois lados; a folha não deixa mudar a data de uma sobra.
- **Saldo corrido:** somando entradas (+) e resgates (−) nessa ordem, nenhum ponto fica abaixo de zero. Vale para `lanc` na categoria, `cfg categoriaResgate`, `caixinha`, `caixinha-`, `importar` e o fechamento (que confere antes de registrar a marca `fechado:`); mover para fora da categoria ou apagar um resgate só aumenta o saldo. Cliente `saldoCorridoOk(entradas, resgates)`; servidor `saldoCorridoOk_(caixinha, resgates)`.
- **Alocação:** `alocarResgates(entradas, resgates)`, pura, conta em centavos e devolve `Map id → { sobra, extra }` em reais. Para cada resgate em ordem: `disponivel = max(0, sobras do mesmo ano com mes < mes do resgate − usada[ano])`; `sobra = min(valor, disponivel)`; `extra = valor − sobra`; `usada[ano] += sobra`.
- **Folga:** `folgaCaixinha(entradas, resgates, { ano, mes, dia, id })`, em reais: o menor saldo corrido da posição do resgate em diante, sem o resgate de mesmo `id`. É o valor máximo do formulário.
- **Saldo:** `saldoCaixinha(entradas, resgates = [])` = Σ entradas − Σ resgates. Nucleo: `resgatesCaixinha()` lista os lançamentos da categoria de todos os anos como `{ id, ano, mes, dia, descricao, valor }`; `alocacaoCaixinha()` memoriza a alocação até a próxima alteração.
- **Cálculo do mês:** `contasDoMes(p)` recebe `p.resgateSobra` (centavos, soma da parte de sobra dos resgates do mês) e devolve `resgateSobra` em reais; `resultado = recebida − jaSaiu − transporte − resgateSobra`. `recebida`, `disponivel` e `sobraRealizada` levam o total do resgate.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-023 | Uma caixinha por planilha, sem nome próprio nem meta. | confirmada | Aprovada pelo usuário em 07/12/2026. |
| ASM-024 | **Levar** e **Caixinha** são exclusivos; não há divisão da mesma sobra. | confirmada | Aprovada; dividir fica para uma feature futura. |
| ASM-025 | Resgate só reduz o saldo da caixinha; não vira renda nem disponível do mês. | substituída | Trocada em 07/12/2026: o resgate vira lançamento na Resgate Caixinha (US-020 a US-022). |
| ASM-026 | O movimento de fechamento é `cAAAAMM`, com a data do último dia do mês e a descrição "Sobra de {mês}". | confirmada | Formato e data aprovados. |
| ASM-027 | O saldo da caixinha não pode ficar negativo. | confirmada | Aprovado; resgate acima do saldo é recusado. |
| ASM-028 | O cartão do Início aparece no mês atual mesmo sem movimento; nos meses passado e futuro, só quando há movimento. | substituída | Trocada em 08/12/2026: o cartão vazio no mês atual é a entrada para o primeiro Guardar (AC-057). |
| ASM-029 | O backup passa ao formato 4 e a importação aceita 1 a 4. | confirmada | Compatibilidade aprovada. |
| ASM-030 | A caixinha é um array separado, fora de `anos`; nenhum cálculo mensal a lê. | confirmada | Exclusão total dos cálculos aprovada. |
| ASM-031 | Nenhuma planilha real rodou o branch `caixinha`; não há movimento negativo nem dado antigo a migrar. | confirmada | A 3.8.0 não tem tag nem Release; aprovado no plano do resgate. |
| ASM-032 | No mesmo dia, entrada de fora vem antes do resgate; a sobra fica no fim do mês de origem. | confirmada | Decorre da ordem aprovada: sobra só abate mês posterior. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| QF-003 | A mesma sobra pode ser dividida entre levar para o mês seguinte e guardar na caixinha? | fechada | Não; os destinos são exclusivos. |
| QF-004 | Um depósito ou resgate manual na caixinha deve mexer no disponível do mês? | fechada | Não; a caixinha fica fora dos cálculos. |
| QF-005 | Uma caixinha por planilha ou várias com nome? | fechada | Uma, sem nome, nesta versão. |

---

## Grafo de execução

```plano
limite: 3
justificativa: 10 tarefas; o contrato da aba e da operação é o gargalo e vem antes; depois, três frentes independentes cabem na revisão.
motivo_serial: o formato da aba `caixinha` e das operações é consumido pelo servidor e pelo front; nasce sozinho antes de qualquer consumidor.
devs: 1

### T-025 — Contrato e modelo da caixinha no servidor [concluida]
- refs: AC-060
- depende: -
- escreve: src/Codigo.gs, src/Dados.gs, testes/servidor.test.mjs
- possui: -
- le: -
- contexto: src/Codigo.gs, src/Dados.gs
- prova: uma planilha sem a aba carrega com `caixinha: []`; o primeiro movimento cria a aba com o cabeçalho e aparece no JSON do cliente
- verifica: node --test testes/servidor.test.mjs
- executor: pleno
- decidir: como representar a caixinha no modelo e no JSON do cliente sem tocar nas abas existentes (R-004)

### T-026 — Operações e validação da caixinha [concluida]
- refs: AC-055, AC-056, AC-060
- depende: T-025
- escreve: src/Operacoes.gs, src/Cadastros.gs, testes/servidor.test.mjs
- possui: -
- le: @ContratoCaixinha
- contexto: src/Operacoes.gs, src/Cadastros.gs, src/Dados.gs
- prova: `sincronizar` aceita `caixinha` e `caixinha-`; recusa valor zero, data inválida e resgate maior que o saldo; o id `cAAAAMM` atualiza o mesmo movimento
- verifica: node --test testes/servidor.test.mjs
- executor: pleno
- decidir: a validação do saldo não negativo e a atualização idempotente por id

### T-027 — Cliente: aplicar operação, saldo e exclusão dos cálculos [concluida]
- refs: AC-055, AC-058
- depende: T-025
- motivo_depende: o cliente consome o formato da caixinha que o servidor passa a devolver em `carregar`; sem T-025 o array não existe
- escreve: src/Dominio.html, src/Nucleo.html, testes/dominio.test.mjs
- possui: -
- le: @ContratoCaixinha
- contexto: src/Dominio.html, src/Nucleo.html
- prova: `aplicarOp` local cria, atualiza e apaga; `saldoCaixinha` soma os valores; `contasDoMes` e `resumo` não mudam com um movimento na caixinha
- verifica: node --test testes/dominio.test.mjs
- executor: pleno
- decidir: onde ficam os helpers puros e como provar que a caixinha não entra nos cálculos

### T-028 — Backup formato 4 e importação [concluida]
- refs: AC-059
- depende: T-026
- escreve: src/Cadastros.gs, src/FolhaDados.html, testes/servidor.test.mjs
- possui: -
- le: @ContratoCaixinha
- contexto: src/Cadastros.gs, src/FolhaDados.html, src/Dominio.html
- prova: o JSON exportado tem `versao: 4` e `caixinha`; importar um backup v3 sem o campo funciona; importar v4 mescla e substitui a caixinha
- verifica: node --test testes/servidor.test.mjs
- executor: pleno
- decidir: como mesclar e substituir a caixinha na importação e o que mostrar na prévia

### T-029 — Fechamento com três destinos [concluida]
- refs: AC-051, AC-052, AC-053, AC-054
- depende: T-026, T-027
- motivo_depende: o fechamento grava a operação `caixinha` (T-026) e usa `registrarLote`/`aplicarOp` do cliente (T-027)
- escreve: src/FolhaMes.html, testes/e2e.mjs
- possui: -
- le: @ContratoCaixinha
- contexto: src/FolhaMes.html, src/Nucleo.html
- prova: no fechamento, o seletor grava um destino só; a caixinha recebe `cAAAAMM`; dezembro não recebe a sobra; trocar o destino e Desfazer restaura
- verifica: E2E_SO="caixinha fechamento" npm run test:e2e
- executor: pleno
- decidir: a exclusividade dos destinos e o desfazer conjunto

### T-030 — Folha da caixinha: estrutura, saldo e lista [concluida]
- refs: AC-055, AC-060
- depende: T-027
- motivo_depende: a folha lê o array e o saldo definidos no cliente em T-027
- escreve: src/FolhaCaixinha.html, src/Index.html, src/App.html, src/Estilos.html, testes/htmlservice.test.mjs
- possui: -
- le: @ContratoCaixinha
- contexto: src/Folhas.html, src/FolhaCategoria.html, src/Index.html
- prova: o novo arquivo aparece no HTML servido; abrir a folha mostra saldo e lista; uma planilha sem a aba mostra a caixinha vazia
- verifica: node --test testes/htmlservice.test.mjs
- executor: pleno
- decidir: a estrutura da folha e o ponto de abertura sem quebrar o roteador

### T-031 — Lançar, editar e apagar movimentos [concluida]
- refs: AC-055, AC-056
- depende: T-026, T-029, T-030
- motivo_depende: o formulário depende da validação do servidor (T-026), do fechamento (T-029) e da folha (T-030)
- escreve: src/FolhaCaixinha.html, src/Estilos.html, testes/e2e.mjs
- possui: -
- le: @ContratoCaixinha
- contexto: src/FolhaCaixinha.html, src/FolhaCategoria.html, src/Componentes.html
- prova: guardar, resgatar, editar e apagar movimentos mudam o saldo; resgate acima do saldo é recusado; Desfazer restaura
- verifica: E2E_SO="caixinha movimentos" npm run test:e2e
- executor: pleno
- decidir: o formulário de edição e o bloqueio de saldo negativo na tela e no servidor

### T-032 — Cartão no Início, destino no mês fechado e e2e final [concluida]
- refs: AC-052, AC-057, AC-058, AC-061
- depende: T-031
- escreve: src/TelaInicio.html, src/Estilos.html, src/Componentes.html, testes/e2e.mjs
- possui: -
- le: @ContratoCaixinha
- contexto: src/TelaInicio.html, src/Estilos.html, src/Componentes.html, src/FolhaCaixinha.html
- prova: com movimento, o Início mostra o cartão entre `O que falta pagar` e `Plano do mês`, com saldo e abertura; no mês fechado, o herói mostra `Na caixinha` com link; sem movimento, o cartão não aparece; 390 px sem transbordo
- verifica: E2E_SO="caixinha inicio" npm run test:e2e
- executor: pleno
- decidir: encaixar o cartão no grid e o destino no herói do mês fechado sem mexer nos números, escondendo o cartão quando vazio

### T-033 — Spec e documentação [concluida]
- refs: US-016, US-017, US-018, US-019
- depende: T-028, T-032
- motivo_depende: a doc do backup v4 depende do formato de T-028 e a do cartão/fluxo depende da tela de T-032
- escreve: docs/USAR.md, docs/ARQUITETURA.md, spec/produto.md, spec/glossario.md, spec/regras.md, spec/estado.md, spec/features/caixinha.md
- possui: -
- le: -
- contexto: spec/produto.md, spec/regras.md, spec/glossario.md, docs/USAR.md, docs/ARQUITETURA.md
- prova: a spec e a doc descrevem a caixinha, a meta e a R-011; o verificador de documentação passa
- verifica: sh spec/_fontes/verificar-documentacao.sh
- executor: pleno
- decidir: como separar meta de caixinha no glossário e o que a R-011 protege

### T-034 — Release 3.8.0 [concluida]
- refs: US-016, US-017, US-018, US-019
- depende: T-033
- motivo_depende: o release só entra depois da spec e da doc aprovadas em T-033
- escreve: package.json, src/Codigo.gs, CHANGELOG.md, versao.json
- possui: -
- le: -
- contexto: package.json, CHANGELOG.md, spec/convencoes-processo.md
- prova: `package.json` e `VERSAO_APP` em 3.8.0; CHANGELOG com a seção; `versao.json` regerado; `npm test` verde
- verifica: npm test
- executor: mecanico
### T-035 — Domínio e núcleo: alocação, saldo corrido e resultado [concluida]
- refs: AC-062, AC-063, AC-065, AC-066, AC-067, AC-069
- depende: T-034
- motivo_depende: muda o modelo da caixinha, `contasDoMes` e Nucleo que a 3.8.0 (T-025 a T-034) entregou
- escreve: src/Dominio.html, src/Nucleo.html, testes/dominio.test.mjs
- possui: -
- le: @ContratoResgate
- contexto: src/Dominio.html:100-190, src/Dominio.html:690-712, src/Nucleo.html:60-80, src/Nucleo.html:130-160, src/Nucleo.html:255-345, src/Nucleo.html:371-374
- prova: `alocarResgates` reproduz a tabela do plano (nov 2.000 sobra; dez 2.700 sobra e 300 extra; jan/2027 700 extra; fev/2027 500 e 200); `saldoCorridoOk` recusa resgate datado antes da sobra; `folgaCaixinha` dá o menor saldo da data em diante; `contasDoMes` com `resgateSobra` desconta só a sobra no `resultado` e mantém `recebida`/`disponivel`/`sobraRealizada` com o total; `media3` da categoria técnica é 0; `categoriasPorUso` não lista a Resgate Caixinha
- verifica: node --test testes/dominio.test.mjs
- executor: pleno
- decidir: onde memorizar a alocação no `M()` do Nucleo e como o `resumo` soma a parte de sobra do mês

### T-036 — Servidor: categoria técnica e saldo corrido [concluida]
- refs: AC-063, AC-069, AC-070
- depende: T-034
- motivo_depende: muda o contrato, operações e backup da caixinha no servidor que a 3.8.0 (T-025 a T-034) entregou
- escreve: src/Dados.gs, src/Operacoes.gs, src/Cadastros.gs, testes/servidor.test.mjs
- possui: -
- le: @ContratoResgate
- contexto: src/Cadastros.gs:99-145, src/Cadastros.gs:240-295, src/Cadastros.gs:320-335, src/Operacoes.gs:45-125, src/Operacoes.gs:234-290, src/Dados.gs:215-225
- prova: `cfg categoriaResgate` só aceita categoria de renda e volta em `carregar`; a categoria não apaga nem sai de renda; `caixinha` negativo é recusado; `lanc`/`lanc-` na categoria e `caixinha-` que deixem o saldo corrido negativo em alguma data são recusados; `orc` e `rec` na categoria são recusados; a importação restaura `categoriaResgate` e recusa entrada negativa e saldo corrido negativo
- verifica: node --test testes/servidor.test.mjs
- executor: pleno
- decidir: uma função única de saldo corrido para `salvarLanc_`, `apagarLanc_`, `salvarCaixinha_`, `apagarCaixinha_` e `importar_`, com a ordem do contrato

### T-037 — Cálculos e telas que descontam o transporte [concluida]
- refs: AC-065, AC-069
- depende: T-035
- motivo_depende: usa `resgateSobra` do `contasDoMes`, `ehTecnica`/`ehResgate`, `resgatesCaixinha` e o `saldoCaixinha` novo que T-035 cria
- escreve: src/TelaInicio.html, src/TelaPlanilhaAjustes.html, src/FolhaDados.html, src/FolhaCategoria.html, src/FolhaMes.html, src/TelaMes.html, src/App.html
- possui: -
- le: @ContratoResgate
- contexto: docs/plans/071226-caixinha-resgate.md
- prova: `TelaInicio.html:147` e `:425`, `TelaPlanilhaAjustes.html:51` e `:52` e `FolhaDados.html:400` descontam `resgateSobra` junto do `transporte`; `FolhaCategoria.html:609`, `TelaPlanilhaAjustes.html:107` e `FolhaDados.html:200` usam `ehTecnica`; `TelaPlanilhaAjustes.html:110` dá o selo "Caixinha" à Resgate Caixinha; o saldo de `TelaInicio.html:22` e `FolhaMes.html:123`/`:182` desconta os resgates; plano e recorrência não aparecem para a Resgate Caixinha
- verifica: node --test testes/htmlservice.test.mjs testes/dominio.test.mjs
- executor: pleno
- decidir: onde esconder o campo de plano (`data-m="plano"`) e a recorrência da Resgate Caixinha

### T-038 — Folha da caixinha com resgate e Extrato somente leitura [concluida]
- refs: AC-062, AC-063, AC-064, AC-068, AC-069
- depende: T-035
- motivo_depende: a folha usa `alocarResgates`, `folgaCaixinha`, `saldoCorridoOk`, `resgatesCaixinha` e `ehResgate` que T-035 cria
- escreve: src/FolhaCaixinha.html, src/FolhaLancamento.html, src/Estilos.html
- possui: -
- le: @ContratoResgate
- contexto: src/FolhaCaixinha.html, src/FolhaLancamento.html:371-380, src/FolhaMes.html:20-35, src/Nucleo.html:300-325
- prova: o topo mostra Saldo, "Sobra de {ano} disponível" e "Renda extra"; Guardar só aceita valor positivo e diz "Conta como renda extra quando você resgatar."; Resgatar grava `lanc` na Resgate Caixinha (com `cat` + `cfg` no mesmo lote na primeira vez), mostra a prévia "R$ X da sobra de {ano} · R$ Y renda extra", recusa acima da folga e em mês fechado com destino Caixinha, pede segundo toque em mês fechado e oferece Desfazer; editar e apagar o resgate mexem no lançamento; `abrirEditar` de um lançamento da Resgate Caixinha abre a folha somente leitura com **Abrir caixinha**
- verifica: node --test testes/htmlservice.test.mjs
- executor: pleno
- decidir: o layout da prévia da divisão e da folha somente leitura, no padrão das folhas existentes

### T-039 — E2E do resgate [concluida]
- refs: AC-062, AC-063, AC-064, AC-065, AC-066, AC-068, AC-069, AC-071
- depende: T-036, T-037, T-038
- motivo_depende: o roteiro passa pelo servidor, pelos cálculos e pela folha prontos
- escreve: testes/e2e.mjs
- possui: -
- le: @ContratoResgate
- contexto: testes/e2e.mjs
- prova: o roteiro fecha outubro na caixinha, guarda de fora, resgata com a divisão, confere o mês e o ano, vira o ano e vê tudo extra, abre o Extrato somente leitura, edita, apaga, desfaz e passa em 390 px; os passos antigos de resgate negativo saem
- verifica: CHROME_PATH=/usr/bin/google-chrome npm run test:e2e
- executor: pleno
- decidir: como encaixar o roteiro novo no e2e da caixinha sem repetir os passos de fechamento

### T-040 — Spec, documentação e changelog [concluida]
- refs: US-020, US-021, US-022
- depende: T-039
- motivo_depende: a doc descreve o fluxo que o e2e de T-039 provou
- escreve: spec/regras.md, spec/glossario.md, spec/produto.md, spec/estado.md, spec/features/caixinha.md, docs/USAR.md, docs/ARQUITETURA.md, CHANGELOG.md
- possui: -
- le: @ContratoResgate
- contexto: spec/regras.md, docs/plans/071226-caixinha-resgate.md
- prova: a R-011 tem as sete camadas; o glossário define sobra do ano, renda extra e resgate caixinha; USAR e ARQUITETURA descrevem o resgate; o CHANGELOG da 3.8.0 cita o resgate; o portão passa
- verifica: sh spec/_fontes/verificar-entrega.sh
- executor: principal
- decidir: o texto da R-011 e dos termos do glossário
```
