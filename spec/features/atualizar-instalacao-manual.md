# Feature: Atualizar sozinho quem instalou o Finanças à mão

> status: pronta
> Nota: plano em `docs/plans/081226-atualizar-instalacao-manual.md`. Fase 0 (prova técnica) concluída em 08/12/2026; fases 1 a 5 executadas (3.9.0, implantação 10); fase 6 executada (3.9.1, implantação 11).

## Contexto

Quem instalou o Finanças à mão, colando o código no editor da planilha, não recebe a atualização pelo app e não tem um caminho seguro para passar à versão nova sem arriscar os lançamentos. Atualizar sem copiar antes pode perder dados, e refazer a planilha do zero exige conhecer o Apps Script. A atualização precisa copiar a planilha antes de qualquer gravação e oferecer dois caminhos: um app novo na mesma planilha (o padrão, pelo celular) ou a atualização no lugar, mantendo o endereço (pelo computador).

## Fora de escopo

- Verificação do app OAuth pelo Google e o teto de 100 usuários: a verificação está em `docs/plans/291126-validacao-oauth.md`.
- Mudar o formato de qualquer aba. A única chave nova é `copia:X.Y.Z` na `config`.
- Seletor do Google e chave de API no instalador: a prova técnica dispensou os dois, e o caminho A usa colar o link.
- Atender quem usa a versão 1: Q-1 foi respondida em 08/12/2026 (ninguém usa), e o instalador continua recusando a v1 sem escrever.
- Enviar o recado da seção 8 do plano: é ação do usuário, depois da fase 5.

---

## Histórias

### US-023 — Atualizar sem perder dados quem instalou à mão

Como usuário que instalou o Finanças à mão, quero que o app copie a planilha antes de gravar e me leve à versão nova, para não perder nenhum lançamento na atualização.

#### AC-072 — Cópia antes da primeira gravação

- **Dado** uma planilha de versão anterior à X.Y.Z, sem cópia dessa versão
- **Quando** abro o app novo pela primeira vez
- **Então** o app cria a cópia "Finanças — cópia antes da X.Y.Z (dd/mm/aaaa)" antes de ler os dados ou gravar qualquer coisa; antes da cópia, só lê a chave dela na `config` e os nomes das abas
- **E** a cópia fica registrada na `config`, e cada versão faz uma cópia só
- **E** o `onEdit` (gatilho simples da planilha) é a exceção: soma a `revisao` sem esperar a cópia; se apagar a chave numa corrida, a próxima abertura copia de novo

#### AC-073 — Planilha que não é do Finanças

- **Dado** uma planilha com dados e sem as abas do Finanças
- **Quando** abro o app
- **Então** vejo "Esta planilha não parece ser do Finanças"
- **E** nada é gravado; uma planilha vazia é preparada como instalação nova, sem cópia

#### AC-074 — Falha da cópia

- **Dado** que o Drive não consegue fazer a cópia, por falta de espaço, por exemplo
- **Quando** abro o app
- **Então** o app abre só para ver: lê sem criar aba e não grava
- **E** mostra o motivo e oferece **Tentar de novo**

#### AC-075 — Cartão único no caminho A

- **Dado** a primeira abertura do app novo, criado pelo caminho A, na planilha de um app antigo
- **Quando** o app termina de abrir
- **Então** vejo o cartão "Apague o atalho do app antigo e use este"

#### AC-076 — Dois apps na mesma planilha

- **Dado** o app novo e um app 2.x abertos na mesma planilha
- **Quando** o app 2.x grava um lançamento
- **Então** nenhum dado da versão nova some ou muda, e as abas que o app 2.x não conhece continuam como estavam

#### AC-077 — Dados herdados do app antigo

- **Dado** uma planilha com categoria apagada que segue em `config.categoriaGuardar` ou numa recorrência, ou com resgate negativo, deixados pelo app 2.x
- **Quando** abro o app novo
- **Então** a tela e o fechamento funcionam sem erro

### US-024 — Atualizar pelo instalador

Como usuário que já usa o Finanças, quero escolher no instalador como atualizar, para passar à versão nova sem precisar entender o Apps Script.

#### AC-078 — Entrada "Já uso o Finanças"

- **Dado** o instalador aberto com `?atualizar=1`
- **Quando** a tela carrega
- **Então** vejo "Já uso o Finanças" com os dois caminhos
- **E** no celular o caminho A aparece primeiro

#### AC-079 — Caminho A no instalador

- **Dado** o caminho A escolhido e a planilha colada pelo link
- **Quando** o instalador termina
- **Então** o projeto novo fica vinculado à planilha, com a versão publicada, e o endereço novo aparece com QR code
- **E** antes de criar o projeto o instalador confere só o link: quando o Drive deixa, vê que é uma planilha do Google fora da lixeira, sem abrir as abas; as abas o app confere na primeira abertura (R-013)

#### AC-080 — Planilha fora da lixeira

- **Dado** uma falha no caminho A, depois ou antes de criar o projeto
- **Quando** o instalador recusa a atualização
- **Então** a planilha da pessoa continua fora da lixeira
- **E** nenhuma mensagem manda apagá-la

#### AC-081 — Caminho B protegido

- **Dado** o caminho B escolhido, com a planilha ou o app da pessoa
- **Quando** o instalador vai gravar
- **Então** ele procura a marca do Finanças em qualquer arquivo de servidor, apaga o código antigo repetido e avisa se o acesso não era "Somente eu"
- **E** recusa sem gravar nada se um arquivo da pessoa declara `function`, `var`, `let` ou `const` com nome do código novo

### US-025 — Confiar na atualização

Como usuário, quero que a atualização ou funcione ou recuse sem mexer na minha planilha, e que o site me leve ao caminho certo, para não perder dados por um passo errado.

#### AC-082 — Ensaio de atualização

- **Dado** cada instalação manual de v2.0.0 a v2.4.1, com e sem o `appsscript`, e as variantes `Code`, código repetido, arquivo da pessoa sem a marca e arquivo com `function doGet`
- **Quando** o ensaio atualiza cada uma
- **Então** o app abre com os dados, ou a atualização recusa sem escrever nada
- **E** o instalador publicado, que ainda não tem o caminho A, passa só pelos cenários do caminho B

#### AC-083 — Site e guias

- **Dado** o site e os guias de instalação
- **Quando** a pessoa procura como atualizar
- **Então** o site mostra o botão "Já uso o Finanças" no fim da página (o topo tem só "Começar a instalação"), levando a `?atualizar=1`
- **E** `docs/ATUALIZAR.md` tem a seção "Instalei à mão (antes do instalador)" com os dois caminhos, a cópia automática e o que fazer em cada recusa; `docs/INSTALAR.md` aponta para ela

#### AC-084 — Menu de dois projetos

- **Dado** uma planilha com dois projetos de Apps Script vinculados
- **Quando** a pessoa abre Extensões › Apps Script e vê "Selecione um projeto para abrir"
- **Então** o guia manda escolher "Finanças", o app novo

#### AC-085 — Cartão do atalho resiste à recarga

- **Dado** que a primeira `carregar` copiou a planilha e a resposta se perdeu (a página recarregou durante a cópia)
- **Quando** a pessoa abre o app de novo no mesmo aparelho, sem cache, em até 10 minutos
- **Então** o cartão do atalho aparece uma vez
- **E** depois de 10 minutos, em planilha vazia ou no modo leitura, ele não aparece

#### AC-086 — Aviso de não excluir

- **Dado** o cartão do atalho e a tela final do caminho A
- **Quando** a pessoa os lê
- **Então** os dois dizem para não excluir nada em script.google.com, porque o Google apaga a planilha junto

---

## Notas técnicas

- **Prova técnica (Fase 0, concluída em 08/12/2026, na conta de teste do instalador):** os cinco itens da seção 6 do plano passaram. `projects.create` funciona com uma planilha que o instalador não criou, sem seletor; os dois apps abrem e gravam na mesma planilha; `Spreadsheet.copy` roda com só `spreadsheets.currentonly`; o caminho B levou a 2.4.1 manual para a 3.8.2 com o mesmo endereço. Decisão: caminho A por colar o link.
- **Arquivos:** `src/` (cópia, cartão e tolerância da 3.x), `instalador/Codigo.gs`, `instalador/Index.html`, `instalador/publicado.json` (implantação 10), `testes/ensaio-atualizacao.test.mjs`, `docs/index.html`, `docs/ATUALIZAR.md`, `docs/INSTALAR.md`.
- **Cópia:** o registro fica na `config` como `copia:X.Y.Z`, com o ID da cópia. O `onEdit` fica fora da cópia: só soma em `config.revisao`.
- **Lixeira:** o `lixeira_` do instalador já impede a lixeira no caminho B; o caminho A não passa pelo `falhaInstalacao_`.
- **Projeto órfão:** se o caminho A falhar depois de criar o projeto, ele fica vinculado e sem publicar; a nova tentativa reaproveita esse projeto. Não há API para apagar projeto.
- **Revisão:** o principal revisa o diff de `instalador/` linha a linha antes do commit (seção 13, item 3 do plano), porque o instalador escreve em projetos de cada pessoa.
- **Versão:** o bump para 3.9.0 (`package.json`, `VERSAO_APP` em `src/Codigo.gs`, `CHANGELOG.md`, `versao.json`) entra na T-042, pelo campo `escreve`, conforme `spec/convencoes-processo.md`, seção Versão.

---

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-033 | Ninguém usa a versão 1 do Finanças. | confirmada | Q-1 respondida em 08/12/2026 (plano, seção 10). A v1 segue recusada sem escrever. |
| ASM-034 | A conta de teste que mantém o instalador serve para a prova, sem tocar no projeto do instalador. | confirmada | Liberada pelo usuário em 08/12/2026; a prova só chamou as funções do web app. |
| ASM-035 | As versões 2.0 a 2.4.1 mostram o link da planilha, e o guia do celular usa esse caminho para achá-la. | fechada | Confirmado em 08/12/2026: todas as tags de v2.0.0 a v2.4.1 têm **Abrir a planilha** em Ajustes › Seus dados. O guia (`docs/ATUALIZAR.md`) e a ajuda do instalador usam esse caminho. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| QF-001 | Nenhuma pergunta aberta nesta feature; as decisões de execução ficam no campo `decidir` de cada tarefa. | fechada | Não há. |

---

## Grafo de execução

```plano
limite: 2
justificativa: duas frentes paralelas na onda 2 (src/ e instalador/); o instalador é o gargalo, porque a fase 3 e a fase 4 esperam por ele.
motivo_serial: a fase 0 é a única tarefa da onda 1 e já está concluída; as fases 1 e 2 dependem dela pelo resultado da prova.

### T-041 — Prova técnica no Chrome do VNC [concluida]
- refs: AC-072, AC-076, AC-079
- depende: -
- escreve: docs/plans/081226-atualizar-instalacao-manual.md
- possui: -
- le: -
- contexto: docs/plans/081226-atualizar-instalacao-manual.md
- prova: os cinco itens da seção 6 passam; o resultado está gravado em "Resultado (08/12/2026)"
- verifica: grep -q "### Resultado (08/12/2026)" docs/plans/081226-atualizar-instalacao-manual.md
- executor: pleno

### T-042 — App: cópia antes da primeira gravação e cartão de atalho [concluida]
- refs: AC-072, AC-073, AC-074, AC-075, AC-076, AC-077
- depende: T-041
- motivo_depende: a prova confirmou `Spreadsheet.copy` com `spreadsheets.currentonly` e fechou o caminho A por colar o link; o app segue isso
- escreve: src/, package.json, CHANGELOG.md, versao.json
- possui: -
- le: -
- contexto: docs/plans/081226-atualizar-instalacao-manual.md
- prova: abrir uma planilha de versão anterior copia antes da primeira gravação, com o nome da seção 5; planilha sem as abas mostra o aviso e não grava; falha da cópia abre só para ler, com Tentar de novo; a primeira abertura do caminho A mostra o cartão único; a 3.x tolera categoria apagada em `config.categoriaGuardar` ou recorrência, e resgate negativo
- verifica: node --test testes/servidor.test.mjs testes/htmlservice.test.mjs
- executor: pleno
- decidir: onde a cópia entra para vir antes do primeiro `aba_` (`carregar` e `estado` passam por ele), e onde fica o registro

### T-043 — Instalador: entrada "Já uso", caminho A e caminho B protegido [concluida]
- refs: AC-078, AC-079, AC-080, AC-081
- depende: T-041
- motivo_depende: a prova confirmou que o projeto criado pelo instalador abre e grava na planilha sem seletor; o instalador segue isso
- escreve: instalador/Codigo.gs, instalador/Index.html
- possui: -
- le: -
- contexto: instalador/Codigo.gs, instalador/Index.html, testes/instalador.test.mjs
- prova: com `?atualizar=1` a tela abre em "Já uso o Finanças" com os dois caminhos, o A primeiro no celular; o A cria o projeto vinculado à planilha, publica e mostra o endereço com QR; a planilha nunca vai para a lixeira e nenhuma mensagem manda apagá-la; o B recusa sem gravar se um arquivo da pessoa declara `function`, `var`, `let` ou `const` com nome do código novo, e avisa se o acesso não era "Somente eu"
- verifica: node --test testes/instalador.test.mjs
- executor: pleno
- decidir: como encaixar o caminho A no instalador e montar a trava da lixeira, com reuso do projeto órfão

### T-044 — Ensaio de atualização [concluida]
- refs: AC-072, AC-076, AC-079, AC-080, AC-081, AC-082
- depende: T-042, T-043
- motivo_depende: o ensaio roda o código do app (T-042) e do instalador (T-043), que não têm arquivo nem contrato em comum
- escreve: testes/ensaio-atualizacao.test.mjs
- possui: -
- le: -
- contexto: testes/gas-mock.mjs, testes/instalador-mock.mjs
- prova: a instalação manual de cada tag de v2.0.0 a v2.4.1 (Código, Index, Estilos e App, com e sem appsscript) e as variantes Code, código repetido, arquivo da pessoa sem a marca e arquivo com `function doGet` atualizam e abrem, ou recusam sem escrever; o caminho A copia antes da primeira gravação e não perde linha; gravar no app 2.4.1 não apaga nada da 3.x; falha no caminho A deixa a planilha fora da lixeira e sem mensagem que mande apagá-la
- verifica: node --test testes/ensaio-atualizacao.test.mjs
- executor: pleno
- decidir: como montar os cenários manuais, o caminho A e a gravação no app antigo, e como tratar o instalador publicado sem o caminho A (só cenários do B)

### T-045 — Site e guias [concluida]
- refs: AC-083, AC-084
- depende: T-043
- motivo_depende: o texto da tela e o caminho `?atualizar=1` vêm do instalador (T-043), sem arquivo em comum com ele
- escreve: docs/index.html, docs/ATUALIZAR.md, docs/INSTALAR.md
- possui: -
- le: -
- contexto: instalador/Index.html
- prova: `docs/index.html` tem o botão "Já uso o Finanças" no fim da página, levando a `?atualizar=1`; `docs/ATUALIZAR.md` tem a seção "Instalei à mão (antes do instalador)" com os dois caminhos, a cópia automática e o que fazer em cada recusa; `docs/INSTALAR.md` aponta para ela em "Atualizar o código depois"; se as 2.0 a 2.4.1 mostram o link da planilha, o guia do celular usa esse caminho; o guia manda escolher "Finanças" em "Selecione um projeto para abrir"
- verifica: grep -q "atualizar=1" docs/index.html && grep -q "Instalei à mão (antes do instalador)" docs/ATUALIZAR.md && grep -q "ATUALIZAR.md" docs/INSTALAR.md
- executor: mecanico

### T-046 — Portão, merge no main e publicação do instalador [concluida]
- refs: AC-082
- depende: T-042, T-043, T-044, T-045
- motivo_depende: a publicação vale só com as fases 1 a 4 prontas; o portão roda o ensaio (T-044) e leva o app (T-042) ao main
- escreve: instalador/publicado.json
- possui: -
- le: -
- contexto: testes/portao-publicacao.sh
- prova: o portão passa no branch; o merge vai ao main e o CI cria a tag da versão nova; o instalador é publicado na implantação 10 pelo Chrome do VNC; `instalador/publicado.json` aponta para ela; o recado da seção 8 do plano sai só depois desta tarefa
- verifica: sh testes/portao-publicacao.sh
- executor: principal
- decidir: a implantação 10 e a versão que `publicado.json` aponta, confirmadas antes de publicar na conta real
### T-047 — 3.9.1: cartão do atalho na recarga e aviso de não excluir [concluida]
- refs: AC-085, AC-086
- depende: T-046
- motivo_depende: corrige a 3.9.0 publicada; os achados vêm do teste ao vivo feito depois da T-046
- escreve: src/Dados.gs, src/Codigo.gs, src/App.html, instalador/Index.html, testes/gas-mock.mjs, testes/servidor.test.mjs, testes/e2e.mjs, testes/e2e-instalador.mjs, package.json, CHANGELOG.md, versao.json, docs/ATUALIZAR.md, docs/ARQUITETURA.md, docs/SEGURANCA.md, docs/USAR.md, spec/regras.md, spec/produto.md, spec/estado.md, docs/plans/081226-atualizar-instalacao-manual.md, docs/plans/README.md, spec/features/atualizar-instalacao-manual.md
- possui: -
- le: -
- contexto: docs/plans/081226-atualizar-instalacao-manual.md
- prova: a segunda `carregar` em até 10 minutos depois da cópia devolve `copiaAgora` e não copia de novo; depois de 10 minutos, em planilha vazia ou no modo leitura, não devolve; o cartão e a tela final do caminho A trazem o aviso; npm test e os e2e passam
- verifica: npm test
- executor: pleno
- decidir: como o mock simula o cache do script e como o teste reproduz a resposta perdida da primeira `carregar`

### T-048 — Portão, main e instalador na implantação 11 [concluida]
- refs: AC-086
- depende: T-047
- motivo_depende: a implantação 11 publica a tela final que a T-047 muda, a partir da tag v3.9.1
- escreve: instalador/publicado.json
- possui: -
- le: -
- contexto: testes/portao-publicacao.sh
- prova: o portão passa; o CI cria a tag v3.9.1; o instalador é publicado na implantação 11 pelo Chrome do VNC; `instalador/publicado.json` aponta para ela; o teste ao vivo na conta de teste mostra o cartão depois de recarregar durante a cópia e o aviso na tela final
- verifica: sh testes/portao-publicacao.sh
- executor: principal
- decidir: a implantação 11 e a versão que `publicado.json` aponta, confirmadas antes de publicar na conta real
```
