# Feature: Guardado da meta na caixinha

> status: implementada
> Nota: plano em `docs/plans/091226-guardado-da-meta-na-caixinha.md`; decisões do usuário em 09/12/2026.

## Contexto

O valor confirmado como guardado na meta de economia é um lançamento na categoria Guardar. Hoje ele reduz o disponível, mas não aparece na caixinha; a caixinha só recebe a sobra do fechamento e o dinheiro de fora. O usuário quer que o valor confirmado (não a previsão da meta) vá para a caixinha e que a caixinha acompanhe edição e deleção desse lançamento.

## Fora de escopo

- Trazer para a caixinha os guardados confirmados antes desta versão.
- Mudar o **Guardar** manual da caixinha (dinheiro de fora).
- Atualizar sozinho a sobra/destino de um mês já fechado.
- Aba ou coluna nova; a caixinha existente guarda o vínculo.
- Mudar as regras da meta (plano, reserva, sugestão).
- Calcular a divisão do resgate no servidor; o servidor valida o saldo.

---

## Histórias

### US-029 — O guardado confirmado mora na caixinha

Como usuário, quero que o valor que confirmo como guardado na meta entre na caixinha, para que o dinheiro que separei apareça no mesmo lugar em que vejo o saldo à parte.

#### AC-093 — Confirmar Guardar cria o vínculo

- **Dado** uma categoria de economia atual e um lançamento **novo** nela, positivo
- **Quando** o lançamento é gravado
- **Então** a caixinha ganha uma entrada `g<idDoLançamento>` com a mesma data, descrição (ou "Guardado da meta") e valor
- **E** o saldo da caixinha aumenta, a entrada aparece com o selo **Guardado** e o valor guardado da meta não muda
- **E** lançamento antigo, mesmo na categoria de economia, **não** ganha vínculo; lançamento novo fora da categoria atual também não

#### AC-094 — Editar e apagar acompanham

- **Dado** um guardado com vínculo na caixinha
- **Quando** edito valor, data ou descrição do lançamento
- **Então** a entrada da caixinha acompanha; ao apagar o lançamento, a entrada sai junto, e o **Desfazer** devolve os dois
- **E** a mudança é recusada se o saldo corrido da caixinha ficaria negativo em alguma data, com a orientação de ajustar os resgates antes
- **E** se o guardado for movido para outra categoria, o vínculo sai; se voltar para Guardar, só um lançamento **novo** cria vínculo de novo

#### AC-095 — A caixinha lista e abre o lançamento

- **Dado** um guardado com vínculo
- **Quando** abro a caixinha
- **Então** vejo o item com o selo **Guardado** e o toque abre a folha **Editar lançamento**
- **E** o **Guardar** manual da caixinha continua abrindo o formulário de dinheiro de fora
- **E** o servidor recusa `caixinha` e `caixinha-` com id `g...`, para o vínculo não ser editado por fora do lançamento

#### AC-096 — Resgate em três origens

- **Dado** uma caixinha com sobra do ano, guardado da meta e dinheiro de fora
- **Quando** faço um resgate
- **Então** a divisão consome primeiro a **sobra do ano** (transferência, fora do resultado), depois o **guardado da meta** e por último o **dinheiro de fora**
- **E** guardado e dinheiro de fora contam como renda no mês do resgate; só a sobra é abatida
- **E** a prévia do resgate e o item do resgate mostram a parte do guardado
- **E** o topo da caixinha mostra **Sobra de {ano} disponível**, **Guardado da meta** e **Renda extra**, e a soma acompanha o saldo

#### AC-097 — Guardar negativo é bloqueado

- **Dado** a categoria de economia atual
- **Quando** tento gravar um lançamento novo ou editar um vinculado para valor negativo
- **Então** o app recusa com a orientação de usar o **Resgate Caixinha** para tirar dinheiro
- **E** a caixinha só recebe entradas positivas

#### AC-098 — Mês fechado, backup e vínculo órfão

- **Dado** um guardado vinculado em mês fechado
- **Quando** edito ou apago o lançamento
- **Então** a caixinha acompanha, mas a marca `fechado:` e o destino `cAAAAMM` ficam como estavam; o texto de confirmação avisa que a sobra só muda ao fechar de novo
- **E** o backup leva as entradas `g...`; um vínculo importado sem lançamento não derruba a caixinha, e a tela avisa que o lançamento não existe mais

---

## Notas técnicas

- **Contrato do vínculo:** `id = 'g' + idDoLançamento`; `ehGuardadoCaixinha(e)` reconhece o prefixo; `aplicarGuardadoCaixinha(caixinha, gid, antes, depois)` devolve a lista nova. Criar só quando `antes` é nulo, `depois.categoriaId === gid` e `depois.valor > 0`; atualizar só quando o vínculo existe e a categoria não mudou; remover quando a categoria mudou, o valor ficou ≤ 0 ou o lançamento sumiu.
- **Servidor:** `salvarLanc_` e `apagarLanc_` chamam a mesma regra antes de aplicar; a validação usa `caixinhaAceita_` com os resgates atuais. `salvarCaixinha_`/`apagarCaixinha_` recusam id `g`. A importação usa `validarCaixinha_` e aceita `g`.
- **Cliente:** `aplicarOp` de `lanc`/`lanc-` aplica a lista nova em `S.dados.caixinha`; o `M()` invalida pelo `S.versao`. `abrirEditar` recebe um callback opcional para repintar a caixinha e valida o saldo antes de salvar/apagar um vínculo.
- **Domínio:** `alocarResgates` devolve `{ sobra, guardado, extra }`, em reais; `guardado` consome entradas `g` com data até a do resgate, primeiro as mais antigas; `extra` é o resto. A sobra continua pela regra do mesmo ano e mês anterior.
- **Tela:** `cxTopo` separa guardado e renda extra; `cxItem` usa `data-f="guardado"` para `g` e abre `abrirEditar` com o id sem o `g`; `cxDivisao` ganha a parte do guardado quando > 0.
- **Mês fechado:** a cascata não mexe em `fechado:` nem em `cAAAAMM`; o texto de confirmação existente ganha a nota quando o lançamento é guardado.
- **Sem migração:** não há varredura de lançamentos antigos; o vínculo nasce na criação.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-043 | Só guardados confirmados a partir desta versão entram; não há backfill. | confirmada | Decisão do usuário em 09/12/2026. |
| ASM-044 | Resgate consome sobra → guardado → dinheiro de fora; guardado conta como renda. | confirmada | Decisão do usuário em 09/12/2026. |
| ASM-045 | A caixinha lista o guardado e abre o lançamento; o vínculo não é editado direto na caixinha. | confirmada | Decisão do usuário em 09/12/2026. |
| ASM-046 | Guardar negativo/estorno é bloqueado; retirada só pelo Resgate Caixinha. | confirmada | Aprovada junto do pedido de implementação em 09/12/2026. |
| ASM-047 | Mês fechado é retrato: a caixinha acompanha, a sobra/destino só mudam ao fechar de novo. | confirmada | Aprovada junto do pedido de implementação em 09/12/2026. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|

---

## Grafo de execução

```plano
limite: 2
justificativa: 6 tarefas; domínio e servidor começam juntos, a tela usa o contrato do domínio e os testes de ponta fecham antes da documentação e do release. 1 dev executa em série.
devs: 1

### T-057 — Domínio: vínculo e resgate em três origens [concluida]
- refs: AC-093, AC-094, AC-096
- depende: -
- escreve: src/Dominio.html, testes/dominio.test.mjs
- possui: ContratoGuardadoCaixinha
- le: -
- contexto: docs/plans/091226-guardado-da-meta-na-caixinha.md, spec/features/guardado-da-meta-na-caixinha.md, src/Dominio.html, testes/dominio.test.mjs
- prova: `ehGuardadoCaixinha` reconhece `g...`; `aplicarGuardadoCaixinha` cria só em lançamento novo na categoria atual, atualiza vínculo existente e remove na troca de categoria/valor ≤ 0; `alocarResgates` devolve `{sobra, guardado, extra}` e não usa guardado posterior à data
- verifica: node --test testes/dominio.test.mjs
- executor: mecanico

### T-058 — Servidor: cascata do vínculo e guarda do id `g` [concluida]
- refs: AC-093, AC-094, AC-095, AC-097
- depende: -
- escreve: src/Operacoes.gs, src/Cadastros.gs, testes/servidor.test.mjs
- possui: ContratoGuardadoCaixinhaServidor
- le: -
- contexto: docs/plans/091226-guardado-da-meta-na-caixinha.md, spec/features/guardado-da-meta-na-caixinha.md, src/Operacoes.gs, src/Cadastros.gs, testes/servidor.test.mjs
- prova: novo Guardar cria `g...`; editar e apagar acompanham; antigo não ganha vínculo; negativo é recusado; apagar depois de resgate que usou o guardado é recusado; `caixinha`/`caixinha-` com id `g` é recusado
- verifica: node --test testes/servidor.test.mjs
- executor: mecanico

### T-059 — Cliente e tela: cascata, item da caixinha e prévia do resgate [concluida]
- refs: AC-093, AC-094, AC-095, AC-096, AC-097, AC-098
- depende: T-057
- motivo_depende: usa `ehGuardadoCaixinha`, `aplicarGuardadoCaixinha` e a nova forma de `alocarResgates` do domínio
- escreve: src/Nucleo.html, src/FolhaCaixinha.html, src/FolhaLancamento.html, src/TelaMes.html, src/Estilos.html
- possui: -
- le: ContratoGuardadoCaixinha
- contexto: spec/features/guardado-da-meta-na-caixinha.md, src/Nucleo.html, src/FolhaCaixinha.html, src/FolhaLancamento.html, src/TelaMes.html, src/Estilos.html
- prova: confirmar Guardar mostra o vínculo na caixinha; editar/apagar pelo Ajustar ou pela caixinha acompanha; o item `g` abre o lançamento; a prévia do resgate mostra a parte do guardado; o saldo negativo é recusado antes de enfileirar
- verifica: node --test testes/htmlservice.test.mjs
- executor: pleno
- decidir: a ordem da validação do saldo antes do fechamento e o callback de repintura da caixinha no editor

### T-060 — e2e do guardado na caixinha e do resgate [concluida]
- refs: AC-093, AC-094, AC-095, AC-096, AC-097, AC-098
- depende: T-058, T-059
- motivo_depende: o roteiro precisa do servidor e da tela prontos; não compartilha arquivo com as tarefas
- escreve: testes/e2e.mjs
- possui: -
- le: -
- contexto: spec/features/guardado-da-meta-na-caixinha.md, testes/e2e.mjs, src/FolhaCaixinha.html, src/FolhaLancamento.html
- prova: confirmar 3000 na meta → caixinha 3000; editar 2000 → caixinha 2000; apagar → caixinha 0; resgate mostra guardado; mês fechado avisa do retrato
- verifica: CHROME_PATH=/usr/bin/google-chrome E2E_SO="guardado da meta" node testes/e2e.mjs
- executor: mecanico

### T-061 — Spec e documentação [concluida]
- refs: AC-093, AC-094, AC-095, AC-096, AC-097, AC-098
- depende: T-057, T-058, T-059, T-060
- motivo_depende: a documentação descreve o comportamento que as tarefas anteriores provaram
- escreve: spec/regras.md, spec/glossario.md, spec/produto.md, spec/estado.md, spec/features/caixinha.md, spec/features/guardado-da-meta-na-caixinha.md, docs/ARQUITETURA.md, docs/USAR.md
- possui: -
- le: -
- contexto: docs/plans/091226-guardado-da-meta-na-caixinha.md, spec/features/guardado-da-meta-na-caixinha.md
- prova: R-011, glossário, produto, estado, arquitetura e guia registram o vínculo, o resgate em três origens e o bloqueio do negativo
- verifica: sh spec/_fontes/verificar-documentacao.sh
- executor: mecanico

### T-062 — Release 3.11.0 [concluida]
- refs: US-029
- depende: T-061
- motivo_depende: o release fecha depois do código, dos testes e da documentação
- escreve: package.json, src/Codigo.gs, CHANGELOG.md, versao.json
- possui: -
- le: -
- contexto: docs/plans/091226-guardado-da-meta-na-caixinha.md, spec/features/guardado-da-meta-na-caixinha.md
- prova: package.json e VERSAO_APP em 3.11.0; seção do CHANGELOG; versao.json regerado
- verifica: npm run versao && node --test testes/versao.test.mjs
- executor: mecanico
```
