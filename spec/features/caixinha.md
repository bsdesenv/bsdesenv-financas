# Feature: Caixinha

> status: implementada
> Nota: plano em `docs/plans/071226-caixinha.md`. Aprovado pelo usuário em 07/12/2026 (“execute”), no branch `caixinha`. As suposições ASM-023 a ASM-030 foram confirmadas e as perguntas QF-003 a QF-005 fechadas com as respostas propostas.

## Contexto

O fechamento de um mês com sobra positiva só oferece levá-la como renda ao mês seguinte. Quem quer separar essa sobra do orçamento não tem destino, e a meta mensal de Guardar (um plano) é confundida com uma caixinha (um saldo). A caixinha dá um lugar próprio para o dinheiro que a pessoa quer deixar de fora dos cálculos.

## Fora de escopo

- Várias caixinhas, nome próprio, meta ou rendimento.
- Dividir a mesma sobra entre levar e caixinha.
- Resgate que volta automaticamente ao disponível ou à renda do mês.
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

- **Dado** que a caixinha tem pelo menos um movimento
- **Quando** abro o Início no mês atual
- **Então** vejo o cartão **Caixinha** depois de **O que falta pagar** e antes de **Plano do mês**, com o saldo, o subtítulo "Dinheiro à parte, fora dos cálculos do mês" e o botão **Abrir**
- **E**, sem movimentos, o cartão não aparece

### US-018 — Caixinha fora dos cálculos

Como usuário, quero que a caixinha fique fora dos cálculos do mês, para que o dinheiro guardado não seja contado duas vezes.

#### AC-058 — Nenhum número mensal muda

- **Dado** um mês com renda, gastos e planos, e uma caixinha com R$ 1.000,00
- **Quando** comparo o Início, o Mês, a Planilha, o Extrato e os totais do ano antes e depois de lançar o movimento na caixinha
- **Então** nenhum valor muda, exceto o saldo da própria caixinha
- **E** a meta de Guardar, as médias e a sobra não contam o valor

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

---

## Notas técnicas

O contrato compartilhado é `@ContratoCaixinha`, definido aqui e implementado em duas pontas:

- **Aba:** `caixinha` com `['id','ano','mes','dia','descricao','valor']`, opcional e criada na primeira gravação (R-004).
- **Cliente:** `S.dados.caixinha` é um array separado de `anos`; não entra em `contasDoMes`, `resumo`, totais, médias ou gráficos.
- **Operações:** `{ t: 'caixinha', e: { id, ano, mes, dia, descricao, valor } }` e `{ t: 'caixinha-', id }`.
- **Fechamento:** o id `cAAAAMM` é o movimento do mês; `planoSobra` e `levarSobra` são o molde para `planoCaixinha` e `guardarNaCaixinha`.
- **Backup:** formato 4 com `caixinha`; a importação de 1 a 4 trata o campo ausente como lista vazia.
- **Layout:** a pesquisa e a decisão estão em `docs/plans/071226-caixinha.md`, seção "Pesquisa de layout". Resumo: cartão no Início, fora do herói e do bloco da meta; no mês atual, entre **O que falta pagar** e **Plano do mês**; no passado e no futuro, depois do herói. Sem aba nova. O mês fechado mostra o destino no herói; o fechamento mostra o saldo resultante da caixinha.
- **Arquivos:** `src/Codigo.gs`, `src/Dados.gs`, `src/Operacoes.gs`, `src/Cadastros.gs`, `src/Dominio.html`, `src/Nucleo.html`, `src/FolhaMes.html`, `src/FolhaCaixinha.html`, `src/Index.html`, `src/App.html`, `src/TelaInicio.html`, `src/Componentes.html`, `src/Estilos.html`, `src/FolhaDados.html`, `testes/`.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-023 | Uma caixinha por planilha, sem nome próprio nem meta. | confirmada | Aprovada pelo usuário em 07/12/2026. |
| ASM-024 | **Levar** e **Caixinha** são exclusivos; não há divisão da mesma sobra. | confirmada | Aprovada; dividir fica para uma feature futura. |
| ASM-025 | Resgate só reduz o saldo da caixinha; não vira renda nem disponível do mês. | confirmada | Aprovada; integrar ao mês exigiria uma transferência e mudaria a R-011. |
| ASM-026 | O movimento de fechamento é `cAAAAMM`, com a data do último dia do mês e a descrição "Sobra de {mês}". | confirmada | Formato e data aprovados. |
| ASM-027 | O saldo da caixinha não pode ficar negativo. | confirmada | Aprovado; resgate acima do saldo é recusado. |
| ASM-028 | O cartão do Início aparece só quando há movimento. | confirmada | Aprovado; sem cartão vazio. |
| ASM-029 | O backup passa ao formato 4 e a importação aceita 1 a 4. | confirmada | Compatibilidade aprovada. |
| ASM-030 | A caixinha é um array separado, fora de `anos`; nenhum cálculo mensal a lê. | confirmada | Exclusão total dos cálculos aprovada. |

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
```
