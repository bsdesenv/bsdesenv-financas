# Atualizar sozinho quem instalou o Finanças à mão

> Plano de 08/12/2026.
> Status: fase 0 (prova técnica) concluída em 08/12/2026, com tudo passando. Fases 1 a 5 executadas em 08/12/2026: versão 3.9.0 no main e instalador publicado na implantação 10. Fase 6 executada em 08/12/2026: versão 3.9.1 no main e instalador na implantação 11, com teste ao vivo.
> Revisado no mesmo dia, depois de duas observações do usuário: "hoje todo mundo usa celular" e "fazer a cópia é obrigação do script".
> Ajustado com o levantamento do código: a leitura já grava, a mensagem de falha do instalador e o app antigo, que regrava as abas.
> Lista executável: `spec/features/atualizar-instalacao-manual.md`.

## 1. Pergunta

Quem instalou à mão, antes do instalador (2.7.0, de 24/11/2026), consegue entrar em `financas.bsdesenv.com.br` e, sozinho e pelo celular, atualizar para a versão mais nova sem perder os dados?

## 2. O que já existe

| Peça | Onde | O que faz |
|---|---|---|
| Atualização no lugar | `instalador/Codigo.gs:210` (`atualizar`) | Troca só o código do projeto. A planilha não é tocada, e o endereço `/exec` continua o mesmo. |
| Reconhece da 2.0.0 em diante | `instalador/Codigo.gs:431` (`versaoFinancas_`) | Todas as tags de v2.0.0 a v2.4.1 têm `VERSAO_APP` e `bsdesenv-financas` no `Codigo.gs`. |
| Arquivo do guia manual | `instalador/Codigo.gs:252` (`trocarCodigo`) | `Código` (com acento) vira `Codigo`. Os dois nunca coexistem. |
| Implantação feita à mão | `instalador/Codigo.gs:321` (`escolherImplantacoes_`) | Sem `implantacao=`, aponta todas as implantações de app da Web com versão. |
| Entrada sem o app | `instalador/Index.html:391` | O cartão "Já tem o Finanças e ele não abre?" aceita o ID do script ou o endereço do editor. |
| Projeto em qualquer planilha | `instalador/Codigo.gs:128` (`criarProjeto`) | Aceita qualquer ID de planilha bem formado, sem conferir quem a criou. Quem decide é a API do Google (seção 6, item 1). |
| Lixeira só do que o instalador criou | `instalador/Codigo.gs:191` (`lixeira_`) | Só manda para a lixeira o que tem o marcador do instalador e foi criado há menos de 1 h. A planilha da pessoa não tem o marcador. |
| Atualizar à mão no projeto certo | `src/TelaPlanilhaAjustes.html:362` | Abre o editor pelo ID (`ScriptApp.getScriptId()`). Extensões › Apps Script só aparece quando falta o ID. Com dois projetos na planilha, abre o certo. |
| Dados | `spec/regras.md` (formato das abas), `src/Codigo.gs:18` | As 4 abas têm as mesmas colunas desde a 1.0. As abas novas nascem na primeira abertura: o `aba_` (`src/Dados.gs:14`) cria a que falta, só com o cabeçalho. Da 2.x para a 3.8 nada é migrado. |
| Cópia pela própria planilha | Referência do Google, `Spreadsheet.copy(name)` | A seção Authorization lista `spreadsheets.currentonly`, a permissão que o app já tem. O app consegue copiar a própria planilha. |

## 3. Lacunas

1. **Site.** Só tem "Começar a instalação" e "Prefere instalar à mão?". Quem já usa e clica em instalar ganha uma planilha nova e vazia, e acha que perdeu tudo.
2. **Celular.** O único caminho de hoje para um projeto existente pede o endereço do editor do Apps Script. O app Planilhas não tem o menu Extensões. Não existe API que leve da planilha, ou do endereço `/exec`, ao script: não há `projects.list`, e o script vinculado não aparece no Drive.
3. **Cópia.** O instalador só enxerga os arquivos que ele mesmo criou (`drive.file`). Ele não consegue copiar a planilha da pessoa, a menos que ela a escolha no seletor de arquivos do Google. Pedir "ver todas as suas planilhas" está fora: seria um aviso assustador num app ainda não verificado.
4. **Projeto feito à mão foge do guia:**
   1. no editor em inglês, o arquivo se chama `Code.gs`, e o instalador responde "não é o Finanças";
   2. código colado em dois arquivos: o extra redefine as funções novas, e um `const` repetido derruba o projeto;
   3. acesso diferente de "Somente eu": o manifesto publicado volta para `MYSELF`;
   4. projeto de outra conta: só o dono atualiza;
   5. só implantação de teste: o instalador já explica e não escreve.
5. **Ensaio (R-012).** Cobre só as cinco últimas tags com `versao.json`. A instalação manual da 2.0 à 2.4 nunca foi ensaiada.
6. **Aviso.** A 2.0 até a 2.4 não avisam de versão nova. Sem um recado, ninguém fica sabendo.
7. **Mensagem de falha.** Quando a lixeira recusa, o `falhaInstalacao_` (`instalador/Codigo.gs:172`) manda "Apague a planilha". No caminho A, seria a planilha da pessoa, com todos os dados.
8. **O app antigo regrava as abas.** A 2.4.1 regrava `lancamentos`, `categorias` e `orcamento` inteiras a cada gravação (`setValues` da faixa toda). Se o modelo dela perder algo que a 3.8 gravou, o app antigo apaga isso ao gravar.

## 4. Dois caminhos

### A. Pelo celular (padrão): app novo na mesma planilha

1. Abre `financas.bsdesenv.com.br` e toca em **Já uso o Finanças**.
2. Autoriza o instalador, como na instalação.
3. Escolhe a planilha no seletor do Google, ou cola o link dela (Planilhas › ⋮ › Compartilhar › Copiar link). A prova técnica decide qual dos dois.
4. O instalador liga um app novo, na versão mais nova, a essa mesma planilha e o publica.
5. A pessoa abre o app novo e põe o atalho na tela inicial.

Os dados não saem do lugar: os dois apps leem a mesma planilha. O custo é o endereço novo. O app antigo continua abrindo, com os mesmos dados, até a pessoa apagar o atalho.

### B. Pelo computador, mantendo o endereço

A pessoa cola o endereço do editor (Extensões › Apps Script), e o instalador troca o código no lugar. É o caminho de hoje, protegido pelos itens da fase 2.

## 5. Cópia obrigatória, feita pelo app

1. Na primeira abertura de cada versão nova, o app segue esta ordem:
   1. Confere as abas. Com dados e sem as abas do Finanças, avisa "Esta planilha não parece ser do Finanças" e não grava nada. Vazia, prepara como instalação nova, sem cópia.
   2. Copia a planilha: "Finanças — cópia antes da X.Y.Z (dd/mm/aaaa)".
   3. Só então lê. A leitura já grava, porque o `aba_` cria as abas que faltam.
2. O app registra a cópia na `config` (`copia:X.Y.Z` com o ID da cópia). É uma chave nova, permitida pela regra do formato.
3. Um lock do documento envolve "conferir e copiar", para duas abas abertas não fazerem duas cópias.
4. Se a cópia falhar (Drive cheio, por exemplo), o app abre só para ver: lê sem criar aba, não grava, mostra o motivo e oferece **Tentar de novo**.
5. A regra vale para os dois caminhos e para quem atualiza pelo botão do app. É uma cópia por versão, e a pessoa apaga as antigas quando quiser.
6. O `onEdit` fica de fora: ele só soma na `config.revisao`.

## 6. Prova técnica antes de codar

São uns 30 minutos no Chrome do VNC, com uma planilha descartável que recebe uma instalação manual da 2.4.1. A documentação do Google não responde os itens 1 a 3, e o item 5 depende do código da 2.4.1.

1. `projects.create` com o `parentId` de uma planilha que o instalador não criou funciona só com `script.projects`, ou exige a planilha escolhida no seletor?
2. Numa planilha com dois projetos vinculados: o app novo abre e grava? O antigo continua abrindo? Qual dos dois o menu Extensões › Apps Script mostra?
3. Só se o item 1 falhar: o seletor do Google funciona dentro do instalador (app da Web), no celular? O arquivo escolhido fica acessível para leitura?
4. `Spreadsheet.copy` funciona com só `spreadsheets.currentonly` no manifesto, rodando como o dono da planilha?
5. Com os dois apps vivos: gravar na 3.8 de tudo um pouco e depois gravar um lançamento na 2.4.1. Nada da 3.8 pode sumir ou mudar (seção 3, item 8).

| Resultado | Decisão |
|---|---|
| 1 funciona sem o seletor | Passo 3 do caminho A: colar o link. Nada novo para configurar. |
| 1 exige o seletor, e 3 funciona no celular | Passo 3 do caminho A: seletor. Entram uma chave de API e o número do projeto Cloud no instalador. |
| 1 exige o seletor, e 3 falha no celular | Não há caminho de celular sem permissão mais ampla. Fica só o caminho B, e a troca volta para o usuário decidir. |
| 2 ou 5 falha | O caminho A passa a usar uma planilha nova, copiada da antiga, o que exige o seletor (item 3). Aí há risco de a pessoa lançar no app antigo, e esse risco vai para o usuário decidir. |
| 4 falha | A cópia passa para o instalador, com o seletor. |

### Resultado (08/12/2026)

- Conta usada: a conta de teste que mantém o instalador, liberada pelo usuário em 08/12/2026 para simular. A conta pessoal ficou de fora. O projeto do instalador não é tocado: só as funções do web app são chamadas.
- Item 5: passa. Provado localmente, com o código da 2.4.1 rodando sobre o mock do Apps Script. A `sincronizar` da 2.4.1 relê a planilha dentro da trava, normaliza como a 3.8.2, guarda chave de config que não conhece e só reescreve aba alterada.
- Ressalva do item 5: a 2.4.1 não tem as regras da 3.8. Ela aceita resgate negativo e apaga categoria usada por `config.categoriaGuardar` ou por recorrência, deixando referência órfã. Vira o item 3 da fase 1.
- Item 1: passa. O instalador criou o projeto (`criarProjeto`) e publicou o app 3.8.2 (`publicarApp`) ligado a uma planilha que ele não criou. Funcionou na primeira tentativa, só com as permissões que já tem. O passo 3 do caminho A fica com colar o link: nada novo para configurar.
- Item 2: passa. Os dois apps abrem e gravam na mesma planilha. Na primeira abertura, o app novo criou as abas `recorrencias` e `caixinha` e manteve todos os dados. Depois, o antigo gravou um lançamento, e a recorrência e a caixinha seguiram iguais. Só mudaram `revisao` e `atualizadoEm` na config, como esperado.
- Item 4: passa. O manifesto do app novo pede só `spreadsheets.currentonly`. `Spreadsheet.copy` rodou pelo editor como dono da planilha, sem tela de consentimento nem pedido de permissão mais ampla. A cópia caiu no Meu Drive.
- Caminho B ao vivo: passa. O `atualizar` do instalador levou o projeto manual da 2.4.1 para a 3.8.2 na primeira tentativa, com o mesmo endereço e a cópia de segurança do código. O app abriu com todos os dados, e a comparação não achou diferença.
- Menu Extensões › Apps Script numa planilha com dois projetos: abre a página "Selecione um projeto para abrir", com "Finanças" (o app novo) e "Projeto sem título" (o manual).
- O instalador seguiu intacto: `estado()` respondeu ok, na 3.8.2, depois de tudo.
- Decisão pela tabela: primeira linha. O caminho A usa colar o link, sem seletor e sem nada novo para configurar. O item 3 não precisa rodar.

### Teste ao vivo (08/12/2026, depois da fase 5)

- Caminho A com o instalador publicado na implantação 10 (3.9.0): passa. Mesma conta de teste e mesma planilha da prova. O consentimento do app novo pediu só "planilhas nas quais este aplicativo foi instalado".
- O app abriu na 3.9.0 com todos os dados e sem "Só leitura". Na planilha, só a `config` mudou: ganhou a linha `copia:3.9.0`.
- A cópia "Finanças — cópia antes da 3.9.0 (08/12/2026)" saiu idêntica à planilha de antes, aba por aba.
- O cartão do atalho não saiu: a página recarregou durante a cópia, e a segunda `carregar` achou a cópia pronta (Q-003).
- Limpeza: a cópia foi para a lixeira. O projeto novo ficou, porque o painel do Apps Script avisa que excluir um projeto vinculado exclui de vez a planilha junto. Por isso o recado e o guia pedem para não excluir nada em script.google.com.
- O instalador seguiu intacto: "Autorizar" e "Ligar a API" feitos.

## 7. Mudanças por fase

### Fase 0 — Prova técnica (seção 6)

### Fase 1 — App (`src/`, versão nova)

1. A cópia da seção 5, na ordem: confere as abas, copia, lê.
2. Na primeira abertura do app novo do caminho A, um cartão único: "Apague o atalho do app antigo e use este".
3. A 3.x tolera o que o app antigo deixa: categoria apagada que segue em `config.categoriaGuardar` ou numa recorrência, e resgate negativo. A tela e o fechamento não quebram.

### Fase 2 — Instalador (`instalador/Codigo.gs`, `instalador/Index.html`)

1. **Entrada direta.** Com `?atualizar=1`, a tela abre em "Já usa o Finanças?", com os dois caminhos. O celular vê o A primeiro.
2. **Caminho A.** Recebe a planilha (pelo seletor ou pelo link), cria o projeto vinculado a ela com a versão publicada, publica e mostra o endereço novo com o QR. Se o instalador tiver acesso à planilha, confere as abas antes de criar o projeto.
3. **Trava:** a planilha da pessoa nunca vai para a lixeira, e nenhuma mensagem manda apagá-la.
   - O `lixeira_` já garante a primeira parte. O caminho A não passa pelo `falhaInstalacao_`.
   - Se falhar depois de criar o projeto, ele fica vinculado e sem publicar: não há API para apagar projeto. É inofensivo, porque o `onEdit` dele só soma na `config.revisao`. A nova tentativa reaproveita esse projeto.
4. **Caminho B, protegido:**
   - procura a marca do Finanças em qualquer arquivo de servidor (resolve o `Code.gs`);
   - apaga o código antigo repetido;
   - antes de escrever, recusa sem gravar nada se um arquivo da pessoa declara `function`, `var`, `let` ou `const` com nome do código novo;
   - avisa se o acesso não era "Somente eu";
   - orienta quem cola o endereço da planilha ou do app no lugar do editor.

### Fase 3 — Ensaio de atualização (`testes/ensaio-atualizacao.test.mjs`)

1. **Caminho B:** instalação manual de cada tag de v2.0.0 a v2.4.1 (`Código`, `Index`, `Estilos`, `App`, com e sem o `appsscript`), mais as variantes `Code`, código repetido, arquivo da pessoa sem a marca e arquivo da pessoa com `function doGet`.
2. **Caminho A:** projeto novo ligado à planilha de uma 2.x. O app abre, a cópia sai antes da primeira gravação, e nenhuma linha se perde. Depois, uma gravação no app antigo não apaga nada da versão nova.
3. **Falha no caminho A:** a planilha da pessoa continua fora da lixeira, e a mensagem não manda apagá-la.
4. **Invariante para todo instalador:** ou atualiza e o app abre, ou recusa sem escrever nada. O instalador publicado, que ainda não tem o caminho A, só passa pelos cenários do B.

### Fase 4 — Site e guias (`docs/`)

1. `docs/index.html`: botão "Já usa o Finanças? Atualize sem perder dados", no topo e no fim, levando ao instalador com `?atualizar=1`.
2. `docs/ATUALIZAR.md`: seção "Instalou à mão antes da 2.7", com os dois caminhos, a cópia automática e o que fazer em cada recusa.
3. `docs/INSTALAR.md`: "Atualizar o código depois" aponta para essa seção.
4. Conferir se a 2.0 até a 2.4.1 mostram o link da planilha. Se mostram, o guia do celular usa esse caminho para achar o link.
5. Guias e página de recuperação: quando o menu Extensões › Apps Script mostrar "Selecione um projeto para abrir", escolha "Finanças".

### Fase 5 — Publicação (R-012)

1. Portão verde no branch.
2. Push no `main`. O CI cria a tag da versão nova do app.
3. Publicar o instalador pelo Chrome do VNC, na mesma implantação (versão 10), e atualizar `instalador/publicado.json`.
4. Depois, mandar o recado da seção 8.

### Fase 6 — Versão 3.9.1 (achados do teste ao vivo)

Pedida em 08/12/2026, depois do teste ao vivo. Fecha as duas pendências que o teste abriu na Q-003.

- **Cartão na recarga** (`src/Dados.gs`, `src/Codigo.gs`): ao copiar, `garantirCopia_` marca no cache do script a chave `copiaRecente:X.Y.Z` por 10 minutos. `carregar` devolve `copiaAgora` quando copiou agora ou quando a marca existe, fora do modo leitura. O cliente não muda: o cartão segue preso ao primeiro uso no aparelho e ao `cartao-atalho`. O cache não pede escopo novo; se falhar, o cartão só deixa de sair.
- **Trava da cópia** (`src/Dados.gs`): `SpreadsheetApp.flush()` depois de gravar `copia:X.Y.Z` e antes de soltar a trava, como o Google recomenda. A janela que esperava a trava lê a chave e não copia de novo.
- **Aviso de não excluir** (`src/App.html`, `instalador/Index.html`): o cartão do atalho e a tela final do caminho A dizem para não excluir nada em script.google.com, porque o Google apaga a planilha junto.
- **Site:** o botão "Já uso o Finanças" saiu do topo e ficou só no fim da página (caso raro), já no main.
- **Publicação:** portão, main (o CI cria a tag v3.9.1) e instalador na implantação 11, pelo mesmo caminho da fase 5. Teste ao vivo na conta de teste: recarregar durante a cópia e conferir o cartão e a tela final.
- **Achado no portão:** o e2e instável "3.1.0 parcelas … Duplicar" era corrida do teste. Ele esperava só o `#rc-valor` existir, e o `salvarTopo` pegava o Editar de baixo. Com a espera pela folha aberta, passou 12 de 12 e saiu da Q-003.

### Teste ao vivo da 3.9.1 (08/12/2026, depois da fase 6)

- Instalador na implantação 11: o "Já uso o Finanças" com a planilha da prova reaproveitou o projeto do teste anterior, no mesmo endereço, e passou o app para a 3.9.1. A tela final traz o aviso "Não exclua nada em script.google.com".
- A primeira abertura fez a cópia da 3.9.1. Com o cache local do app apagado, como quem fechou a página durante a cópia, a recarga mostrou o cartão do atalho com o aviso novo. O cache do script funcionou sem pedir permissão.
- Na planilha, só a `config` mudou: ganhou uma linha `copia:3.9.1`, sem segunda cópia. As abas de dados ficaram iguais, aba por aba.
- Limpeza: a cópia da 3.9.1 foi para a lixeira; o projeto do teste ficou, pelo mesmo motivo do teste anterior. O instalador seguiu intacto.

## 8. Mensagem para as pessoas

Mandar só depois da fase 5.

> Oi! O Finanças agora se atualiza sozinho. Para passar para a versão nova sem perder nada:
>
> 1. Abra **financas.bsdesenv.com.br** (pode ser no celular) e toque em **Já uso o Finanças**, lá embaixo.
> 2. Siga os passos. Leva uns 3 minutos.
>
> Seus lançamentos continuam onde estão, e o app faz sozinho uma cópia de segurança da planilha. No fim, aparece o endereço do app novo: ponha na tela inicial e apague o atalho antigo. Não exclua nada em script.google.com: o Google apagaria a planilha junto.

## 9. Riscos e limites

1. **App não verificado.** O instalador mostra "O Google não verificou este app" e tem teto de 100 usuários. Cada pessoa conta no teto. A verificação está pendente em `docs/plans/291126-validacao-oauth.md`.
2. **Dois apps na mesma planilha (caminho A).** Os dois gravam no mesmo lugar. A 2.x ignora as abas que não conhece, mas regrava as outras inteiras (seção 3, item 8; prova, item 5). O app antigo também calcula pela regra anterior à 2.8 e mostra outros números. O cartão e o recado pedem para apagar o atalho antigo.
3. **Dono.** Só o dono da planilha, ou um editor, faz a atualização.
4. **Versão 1.** Não tem `VERSAO_APP`, e o instalador recusa sem escrever. Ver Q-1.
5. **Cópias acumulam.** Fica uma por versão no Drive da pessoa.

## 10. Pergunta respondida

**Q-1.** Alguém usa a versão 1? Respondida em 08/12/2026: não. A v1 fica fora, e o instalador continua recusando-a sem escrever.

## 11. Rollback

1. **App:** a versão anterior volta pela cópia de segurança do instalador. As chaves `copia:` ficam na `config`, e as versões antigas as ignoram.
2. **Instalador:** voltar a implantação para a versão 9 (3.8.2).
3. **Site:** reverter o commit no `main`.

## 12. Spec a absorver

1. `spec/produto.md`: caminho A (app novo na mesma planilha), caminho B (atualização no lugar) e a cópia automática por versão.
2. `spec/regras.md`: a cópia antes da primeira gravação de cada versão; a planilha da pessoa nunca vai para a lixeira nem recebe ordem de apagar; o R-012 cobre a instalação manual e o caminho A.
3. `spec/estado.md`: Q-1, o resultado da prova técnica e o teto de 100 usuários.

## 13. Executor

1. Fase 0: principal (Opus 5.5) desenha e revisa. A execução no Chrome do VNC vai ao subagente `pleno` (Sonnet 5.5), na conta de teste que mantém o instalador. Trava: o projeto do instalador não é tocado.
2. Fase 1: subagente `pleno`. Decidir: onde a cópia entra para vir antes do primeiro `aba_` (`carregar` e `estado` passam por ele), e onde fica o registro.
3. Fase 2: subagente `pleno` (Sonnet 5.5). Decidir: como encaixar o caminho A no instalador e montar a trava da lixeira, com reuso do projeto órfão. O principal (Opus 5.5) revisa o diff do instalador linha a linha antes do commit, porque o instalador escreve em projetos de cada pessoa.
4. Fase 3: subagente `pleno`. Decidir: como montar os cenários manuais, o caminho A e a gravação no app antigo, e como tratar o instalador publicado sem o caminho A.
5. Fase 4: subagente `mecanico`, com os textos deste plano.
6. Fase 5: principal, motivo: contas reais.
7. Antes de fechar: subagente `review`.
