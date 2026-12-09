# Regras invioláveis

> O que **não** pode ser violado, e o porquê. Violar isso quebra produção, vaza dado ou some com dado.
> Se uma tarefa exigir violar algo daqui, PARE e pergunte. Não decida sozinho.

Só entra aqui o que tem consequência grave e irreversível. Preferência de estilo não é regra inviolável: isso vai para `convencoes.md`.

---

## R-001 — A planilha é a fonte da verdade; nunca envie a base inteira

O app envia operações (`salvar`, `apagar`, `importar` etc.) e o servidor as aplica na planilha atual. O app nunca recebe nem envia a base completa como JSON de substituição.

**Por quê:** enviar a base inteira para substituir o que está na planilha apagaria trabalho feito em outro dispositivo. A sincronização por operações é o que permite celular e computador coexistirem.

**Como fazer em vez disso:** adicione uma operação ao vetor `ops` em `sincronizar(revisaoCliente, opsTexto)`. Se precisar de um novo tipo de operação, defina-o em `aplicarOp_`, mantendo a semântica de aplicação sobre o modelo lido do disco.

---

## R-002 — Não alargue o escopo de permissão do Apps Script

O `appsscript.json` usa `@OnlyCurrentDoc` e o escopo `spreadsheets.currentonly`. Não mude para escopo de todas as planilhas do usuário nem adicione escopos desnecessários.

**Por quê:** o app é vendido como "só lê a sua planilha". Alargar a permissão quebra a promessa de privacidade e assusta o usuário na instalação.

**Como fazer em vez disso:** se uma feature precisar de escopo novo, discuta com o usuário e atualize `docs/SEGURANCA.md` e a mensagem de autorização.

---

## R-003 — Use o lock no `sincronizar` e respeite o limite de operações

`LockService.getScriptLock()` envolve a aplicação das operações. `MAX_OPS` é 500.

**Por quê:** sem lock, duas abas/aparelhos escrevem ao mesmo tempo e perdem dados. Sem limite, uma requisição enorme pode estourar tempo ou quota do Apps Script.

**Como fazer em vez disso:** mantenha `sincronizar` idempotente por revisão; rejeite operações em lote acima do limite com mensagem clara.

---

## R-004 — Atualizações preservam os dados e o formato da versão 1

O formato das abas (`lancamentos`, `categorias`, `orcamento`, `config`) é o mesmo desde a versão 1.0. Uma atualização de código não pode exigir migração manual dos dados.

**Por quê:** usuários têm anos de dados na planilha. Perder ou exigir reformatar é inaceitável.

**Como fazer em vez disso:** novos campos entram como novas chaves em `config` ou como aba nova e opcional (como a `recorrencias`, a `cartoes` e a `caixinha`, criadas só na primeira gravação, e a chave `copia:X.Y.Z` da R-013); as abas existentes não ganham colunas, e código antigo ignora o que não entende. Se migração for inevitável, ela é feita pelo instalador, com backup.

---

## R-005 — Não coloque dado pessoal, real ou de exemplo identificável no repositório

Nenhum nome, e-mail, valor real, id de planilha, chave de API ou caminho pessoal entra em commit, issue, teste ou documentação versionada. Os testes usam mocks e fixtures.

**Por quê:** o repositório é público. Dado pessoal vazado não se recolhe.

**Como fazer em vez disso:** use `exemplos/` e `testes/fixtures` com dados fictícios. Caminhos absolutos e chaves ficam em variáveis de ambiente ou configuração local, nunca no git.

---

## R-006 — A sessão decide, o degrau barato executa

Use o subagente certo para cada tipo de trabalho (`mecanico` para edição já desenhada, `pleno` para decisão local, `levantamento`/`explore` para busca). Os subagentes embutidos (`Explore`, `Plan`, `general-purpose`, `claude`) estão negados no `settings.json`.

**Por quê:** reler o contexto grande a cada chamada é o maior custo. Delegar para um contexto novo e curto economiza sem perder qualidade nas tarefas fechadas.

**Como fazer em vez disso:** siga `spec/roteamento.md`. Quando o prompt já tiver caminhos, template e comando de verificação, desça ao `mecanico`. Quando restar decisão, nomeie-a no campo `Decidir:` e use o `pleno`.

---

## R-007 — Arquivos intocáveis

Não abra, leia nem escreva em:

- `.env*` (não versionados, podem conter segredos locais)
- `node_modules/`, `.git/`
- arquivos de lock (`package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`)
- dados pessoais fora de mocks (`dados-financeiro*.json`, `*.zip`, `_privado/`)
- build/cache gerados (`testes/saida/`)

O `safety-net.sh` estende essa lista ao Bash e ao opencode, inclusive ao `git grep` com pathspec que alcança arquivo rastreado da lista.

**Por quê:** leitura acidental de segredo vaza para o contexto do modelo; escrita acidental em lock corrige a árvore de dependências sem aprovação.

---

## R-008 — Não execute comandos destrutivos contra a planilha de produção

Proibido: apagar abas (`SpreadsheetApp.deleteSheet`), limpar colunas inteiiras, remover linhas em massa fora do fluxo de operações, `TRUNCATE`, `DROP` ou equivalente manual.

**Por quê:** a planilha é o banco de produção do usuário. Uma operação em massa irreversível some com anos de dados.

**Como fazer em vez disso:** todo dado novo ou removido passa por uma operação no vetor `ops` de `sincronizar`, com revisão e lock. Limpeza legítima é do usuário, à mão, na planilha dele.

---

## R-009 — Trava sem fixture não é trava

Toda nova regra de bloqueio entra no `safety-net.sh` com fixture em `.claude/hooks/safety-net.fixtures.txt`, e os dois harnesses (`safety-net.test.sh` e `safety-net.test.mjs`) têm de sair com zero falhas. O mesmo vale para verificadores estáticos (`spec/_fontes/verificar-*.sh`) e para o portão de entrega.

**Por quê:** regra que não dispara é pior que regra ausente, porque parece cobertura. Fixture que só testa o que pega vira alarme falso.

**Como fazer em vez disso:** escreva `reprova-*` e `passa-*` para cada nova régua; rode `sh spec/_fontes/verificar.test.sh` antes de declarar pronto.

---

## R-010 — Os números do plano seguem regras fixas

Quatro regras do domínio não se negociam por tela ou conveniência:

- **Plano efetivo.** O plano gravado no mês prevalece sobre a recorrência da categoria; sem plano gravado, vale a soma das recorrências ativas. Nunca os dois somados.
- **Parcelas.** A soma das parcelas é exatamente o total da compra, em centavos inteiros; a sobra do arredondamento vai para a primeira.
- **Sobra transportada.** O lançamento de sobra levada de um mês ao seguinte entra no disponível e na sobra daquele mês, mas fica fora dos totais de renda do ano, da meta de Guardar e das médias.
- **Categoria da sobra.** É sempre de renda e não pode ser apagada nem virar gasto (`config.categoriaSobra`, validada no servidor).
- **Categoria do resgate.** Resgate Caixinha (`config.categoriaResgate`) segue a regra da categoria da sobra e, além disso, não aceita plano nem recorrência (R-011).

**Cartão:** a fatura é um agrupamento, nunca uma conta a mais; o lançamento de cartão entra no mês de pagamento (regime de caixa).

**Por quê:** contar a mesma renda ou o mesmo valor duas vezes faz o número principal mentir, e a pessoa decide com ele.

**Como fazer em vez disso:** use `contasDoMes()` e `planoExp()`; para os totais do ano, use `resultado` e `rendaReal − transporte`. Nova conta que some ou duplica valor entra com teste em `testes/dominio.test.mjs`.

---

## R-011 — A caixinha fica fora dos cálculos; o resgate conta só o que é novo

A caixinha é um saldo à parte, permanente, formado por entradas positivas: a sobra do fechamento (`cAAAAMM`), o **guardado confirmado da meta** (`g<idDoLançamento>`, a partir da 3.11.0) e o dinheiro de fora (Guardar manual).

1. O **saldo** da caixinha não entra em nenhum total, disponível, sobra, meta ou média.
2. O **resgate** é um lançamento no mês de destino; entra na renda recebida, no disponível e na sobra realizada.
3. A parte do resgate coberta por sobras do **mesmo ano, de meses anteriores ao do resgate**, é transferência: fica fora do resultado do mês e do ano, da linha Renda da Planilha e do CSV e da sugestão de meta.
4. Depois da sobra, o resgate consome o **guardado da meta** disponível até a data; essa parte é renda no mês do resgate (desfaz a despesa do Guardar) e não é abatida como a sobra. O que sobrar é **renda extra** (dinheiro de fora ou de anos anteriores) e também conta nesses números.
5. Resgate para um ano novo começa sem abatimento da sobra: o guardado e o saldo de fora são renda nova. Vale o ano do mês de destino.
6. O resgate é um lançamento só, na categoria técnica Resgate Caixinha (`config.categoriaResgate`); cria-se, edita-se e apaga-se pela caixinha; o Extrato é somente leitura. A categoria é de renda, não apaga, não sai de renda e não tem plano nem recorrência.
7. O saldo corrido da caixinha nunca fica negativo, em nenhuma data; a divisão é recalculada quando uma sobra, um guardado ou um resgate muda. Mês fechado com destino Caixinha recusa criar, editar ou apagar resgate nele; outro destino pede o segundo toque e regrava a marca `fechado:`.
8. Um lançamento **novo** na categoria de economia atual, positivo, cria a entrada `g<idDoLançamento>` na caixinha; editar valor, data ou descrição atualiza a entrada, apagar remove, e o Desfazer devolve os dois. Só vínculos criados a partir da 3.11.0 entram; lançamento antigo não é migrado nem ganha vínculo ao ser editado. Se a categoria mudar, o vínculo sai; se o valor ficar ≤ 0, o app recusa antes (negativo só pelo Resgate Caixinha).
9. A entrada `g...` não é editada nem apagada pela operação `caixinha`/`caixinha-`; o único caminho é o lançamento. Editar ou apagar que deixaria a caixinha negativa é recusado, com a orientação de ajustar os resgates antes.
10. Em mês fechado, a caixinha acompanha o lançamento, mas a marca `fechado:` e o destino `cAAAAMM` ficam como estavam; a sobra só muda ao fechar de novo.

No fechamento, **Levar**, **Caixinha** e **Deixar** são exclusivos; fechar de novo atualiza o destino escolhido e remove o outro. O movimento de fechamento é registro de destino, não despesa nem renda. O guardado confirmado já entrou na caixinha e reduziu a sobra do mês como despesa; o destino do fechamento cuida só do que sobrou.

**Por quê:** a mesma sobra não pode contar duas vezes no mesmo ano; o valor confirmado como guardado é dinheiro que saiu do orçamento e deve aparecer na caixinha; o vínculo impede que a caixinha e o lançamento divirjam; e ninguém deve precisar decidir a origem do resgate na tela.

**Como fazer em vez disso:** use `alocarResgates`, `saldoCorridoOk`, `folgaCaixinha`, `ehGuardadoCaixinha` e `aplicarGuardadoCaixinha` (`src/Dominio.html`), `resgatesCaixinha()`/`alocacaoCaixinha()` e o `resgateSobra` de `contasDoMes` (`src/Nucleo.html`), a cascata de `salvarLanc_`/`apagarLanc_` e a guarda de `salvarCaixinha_`/`apagarCaixinha_` (`src/Operacoes.gs`, `src/Cadastros.gs`), e `saldoCorridoOk_` no servidor; ordem do saldo corrido em `@ContratoResgate` (`spec/features/caixinha.md`) e contrato do vínculo em `spec/features/guardado-da-meta-na-caixinha.md`. Conta nova que leia a renda do ano desconta `resgateSobra` junto do `transporte` e entra com teste em `testes/dominio.test.mjs` e no e2e.

---

## R-012 — Nada chega ao main sem o ensaio de atualização verde

Todo push para o `main` ou para uma tag `vX.Y.Z` passa pelo portão de publicação (`testes/portao-publicacao.sh`, chamado pelo hook `pre-push`): árvore de trabalho igual ao commit, ensaio de atualização lendo o próprio commit, `npm test`, e2e do instalador e e2e do app. O ensaio (`testes/ensaio-atualizacao.test.mjs`) instala do zero e atualiza a partir das cinco últimas versões publicadas, com o instalador do repositório e com o publicado no Google (`instalador/publicado.json`), e abre o app só com o que ficou gravado no projeto. Também ensaia quem instalou à mão, das tags v2.0.0 a v2.4.1: o caminho B, com as variantes de arquivo (`Code` no lugar de `Código`, código repetido, arquivo da pessoa sem a marca, nome de topo repetido), e o caminho A, com o app antigo gravando depois da 3.x e falha em cada etapa sem a planilha ir para a lixeira. O caminho A só roda no instalador que tem `conferirPlanilha`; o publicado sem ela passa só pelo B. Vale para qualquer mudança, não só para versão nova. Pular o hook (`--no-verify`) e trocar o `core.hooksPath` são barrados pelo `safety-net.sh`.

**Por quê:** o `main` é o canal. O app e o instalador leem o `versao.json` de lá, e o CI cria a tag que todos baixam. A 3.8.0 saiu sem o `FolhaCaixinha` no `versao.json`, e quem atualizou ficou sem o app: todos os testes liam `src/`, e nenhum abria o que o instalador grava. Num projeto público não há como consertar a instalação de cada pessoa.

**Como fazer em vez disso:** rode `sh testes/portao-publicacao.sh` antes do merge. Arquivo novo em `src/` entra em `ARQUIVOS` (`testes/gerar-versao.mjs`), seguido de `npm run versao`. Quem publicar o instalador atualiza `instalador/publicado.json` no mesmo commit. Portão vermelho não se contorna: corrige-se a causa.

---

## R-013 — A planilha é copiada antes da primeira leitura de cada versão

Na primeira abertura de cada versão, `garantirCopia_` (`src/Dados.gs`) roda antes de qualquer `aba_`, em `carregar` e `sincronizar`: confere as abas, copia a planilha (`Spreadsheet.copy`, nome "Finanças — cópia antes da X.Y.Z (dd/mm/aaaa)") e só então lê. `estado` só confere: sem a cópia desta versão, lê em modo só leitura e não copia. Uma cópia por versão, registrada na `config` como `copia:X.Y.Z` com o ID da cópia, sob `LockService.getDocumentLock()`. O `onEdit` (gatilho simples da planilha) é a exceção: soma a `revisao` na `config` sem esperar a cópia. Se apagar a chave `copia:X.Y.Z` numa corrida, a próxima abertura faz outra cópia; nada se perde.

1. Planilha com dados e sem nenhuma aba do Finanças: recusa com "Esta planilha não parece ser do Finanças" e não grava nada.
2. Planilha vazia: instalação nova, sem cópia (a chave recebe `nova`).
3. Cópia que falha: modo só leitura. O servidor lê sem criar aba (`MODO_LEITURA`), `sincronizar` recusa e o app mostra o motivo com **Tentar de novo**.
4. Vale para toda atualização de versão, por qualquer caminho. O `onEdit` fica de fora: só soma na `config.revisao`.
5. O cartão do atalho também sai quando a cópia desta versão tem menos de 10 minutos (marca `copiaRecente:X.Y.Z` no cache do script, fora do modo leitura), para sobreviver a uma recarga durante a cópia. Ele e a tela final do caminho A pedem para não excluir nada em script.google.com.

**Por quê:** a primeira leitura já grava (o `aba_` cria as abas que faltam), e uma atualização que dê errado não pode custar os dados de anos. A cópia é a rede de segurança que a pessoa abre sozinha, sem instalador nem desfazer.

**Como fazer em vez disso:** código novo que leia ou grave a planilha passa por `carregar`, `estado` ou `sincronizar`, que já chamam o `garantirCopia_`. Não crie caminho de leitura que pule essa função, e não troque o `copia:` por outra marca sem teste em `testes/servidor.test.mjs`.

---

## R-014 — O instalador não joga na lixeira nem manda apagar a planilha da pessoa

No caminho A (`?atualizar=1`), a planilha não foi criada pelo instalador: tem os dados de quem já usa o Finanças. `conferirPlanilha` e `criarProjeto` com `daPessoa` a marcam em `CAMINHO_A`, nas propriedades do usuário, antes de qualquer escrita. Com a marca, `lixeira_` não age, e `falhaInstalacao_` diz que a planilha e os dados continuam como estavam, sem pedir para apagar nada. `publicarApp` com `daPessoa` só publica o projeto que o servidor guardou para aquela planilha.

**Por quê:** a lixeira em caso de falha existe para a planilha vazia que o próprio instalador acabou de criar. Na planilha de quem já usa o app, a mesma limpeza levaria anos de dados. E um `scriptId` vindo da página não pode publicar projeto de outra planilha.

**Como fazer em vez disso:** etapa nova que receba planilha que o instalador não criou chama `marcarDaPessoa_` antes de escrever e leva o `daPessoa` explícito até `falhaInstalacao_` e `lixeira_`, sem depender só da marca em `CAMINHO_A`. Mensagem com "apague" e lixeira só para a planilha que o instalador criou nesta instalação: marcador `appProperties`, criada há no máximo 60 minutos (`createdTime`), sem `daPessoa` e fora de `CAMINHO_A`. Qualquer outra recebe mensagem neutra. `CAMINHO_A` é lido e gravado sob `LockService.getUserLock()` (`comTrava_`, não reentrante). `testes/instalador.test.mjs` cobre a trava, e o ensaio (R-012) cobre a falha no caminho A.
