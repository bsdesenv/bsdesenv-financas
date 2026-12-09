# Produto: Finanças

> O QUE o sistema é. Não descreve como codar (ver `convencoes.md`) nem o que é proibido (ver `regras.md`).
> Atualizar sempre que uma feature mudar o domínio, os perfis ou os módulos.

## Em uma frase

Controle financeiro pessoal que roda dentro do Google Sheets do usuário, sem servidor próprio: o app envia operações pequenas, o servidor as aplica na planilha e o celular/computador não se sobrescrevem.

## Perfis

Hierarquia de menor para maior alcance: `usuário`.

| Perfil | Quem é | Alcance |
|---|---|---|
| usuário | Quem baixa o projeto e instala o app na própria planilha do Google Sheets | Lê e altera apenas a própria planilha (`@OnlyCurrentDoc`) |

Não há papel gravado no banco nem autorização em camadas: a planilha pertence a quem a criou e o acesso é dado pelo Google.

## Módulos

| Módulo | O que faz | Entrada principal |
|---|---|---|
| Início | Responde, em ordem: quanto posso gastar, o que falta pagar, como estou nos planos e para onde foi o dinheiro | `src/TelaInicio.html` |
| Lançar | Registra despesa, receita ou transferência com poucos toques; parcela uma compra em 2 a 48 vezes; duplica e repete lançamentos | Tela de lançamento |
| Todo mês | Recorrências por categoria (conta ou renda com valor, dia e débito automático); viram o plano do mês e o vencimento em "O que falta pagar" | Folha da categoria |
| Extrato | Lista lançamentos, permite busca e filtros; importa extrato de banco (CSV e OFX) no navegador | Tela de extrato |
| Planilha | Mostra o ano em mapa de calor e os detalhes do mês selecionado | Aba do Google Sheets |
| Planejar | Define valores planejados por categoria/mês, com "Copiar de" | Tela de planejamento |
| Ajustes | Abre num índice (Geral, Categorias, Cartões, Seus dados, Atualizações, Diagnósticos); no computador, índice e seção lado a lado. Categorias é uma lista de leitura: tocar numa linha abre o painel de edição, e **Ordenar** muda a posição dentro do grupo. Configura tema, cor do app, atualização, versão e dados de exemplo; backup (JSON v3), CSVs e importação | Tela de ajustes |
| Fechamento | Fecha o mês passado, guarda a sobra realizada e pode levá-la como renda ao mês seguinte ou guardá-la na caixinha | Folha "Fechar {mês}" |
| Caixinha | Saldo à parte e permanente; recebe a sobra no fechamento, o guardado confirmado da meta e dinheiro de fora; o resgate vira lançamento no mês e o sistema o divide em sobra do ano, guardado da meta e renda extra | Folha "Caixinha"; Extrato abre o resgate somente leitura |

## Entidades e prefixos de coluna

| Entidade | Tabela (aba) | Prefixo | Observação |
|---|---|---|---|
| Lançamento | `lancamentos` | — | `id`, `ano`, `mes`, `dia`, `categoriaId`, `descricao`, `valor` |
| Categoria | `categorias` | — | `id`, `nome`, `grupo`, `ordem` |
| Orçamento/Plano | `orcamento` | — | `ano`, `categoriaId`, `mes`, `valor` |
| Configuração | `config` | — | `chave`, `valor` (inclui `revisao`, `atualizadoEm`, `categoriaGuardar`, `categoriaSobra`, `categoriaResgate`, `tema`, `cor`, `copia:X.Y.Z` e as marcas `encerrada:`, `fechado:` e `pular:`) |
| Recorrência | `recorrencias` (opcional, nasce na primeira gravação) | — | `id`, `categoriaId`, `descricao`, `valor`, `dia`, `inicio`, `fim` (aaaamm), `ativa`, `automatico` |
| Cartão de crédito | `cartoes` (opcional, nasce na primeira gravação; 3.2.0) | — | `id` (`k` + 10 caracteres `[a-z0-9]`), `nome`, `fechamento` (1–31), `vencimento` (1–31), `limite` (opcional), `ativo`. Lançamento de cartão tem id `k<cartao>_<id>`, sem coluna nova |
| Movimento da caixinha | `caixinha` (opcional, nasce na primeira gravação; 3.8.0) | — | `id`, `ano`, `mes`, `dia`, `descricao`, `valor` (sempre positivo; o resgate é lançamento na categoria `categoriaResgate`). Id `cAAAAMM` = sobra do fechamento; `c...` = dinheiro de fora; `g<idDoLançamento>` = guardado da meta (3.11.0), com edição/deleção acompanhando o lançamento |

A caixinha é um array separado (`caixinha`) no JSON do cliente; não entra em `anos`, e nenhum cálculo mensal lê o saldo. O resgate é lançamento comum e a parte dele que é sobra do ano sai do resultado (R-011). O guardado confirmado da meta é uma entrada negativa no orçamento (despesa) e uma entrada positiva na caixinha; o vínculo `g<idDoLançamento>` acompanha edição e deleção, e só vale para lançamentos novos a partir da 3.11.0.

**Cópia de segurança** (3.9.0): na primeira abertura de cada versão, o app copia a planilha inteira para o Drive de quem a possui, antes de ler, e registra `copia:X.Y.Z` na `config` (R-013). Se a cópia falha, o app abre só para ver, com **Tentar de novo**. Planilha com dados e sem as abas do Finanças é recusada. Na primeira abertura de um endereço novo do app (sem cache do app neste aparelho) em planilha que já tinha dados, um cartão único diz "Apague o atalho do app antigo e use este" (o servidor devolve `copiaAgora` quando copiou agora ou há menos de 10 minutos, para valer também depois de uma recarga durante a cópia). O cartão e a tela final do caminho A pedem para não excluir nada em script.google.com (3.9.1). O app tolera o que o 2.x deixa: categoria apagada que segue em `categoriaGuardar`, `categoriaSobra`, `categoriaResgate` ou numa recorrência some da visão sem alterar a planilha, e resgate negativo ou saldo da caixinha já negativo não travam a caixinha nem o fechamento; só não podem piorar.

**Fatura** (3.2.0) não é entidade gravada: é o agrupamento dos lançamentos de um cartão pelo mês de pagamento, mostrado no Mês. O total aparece, nunca é somado de novo, e a fatura não vira conta a mais.

**Diagnósticos** (3.2.0) é a folha de Ajustes com versão, revisão, fila, última sincronização, operações recusadas e sinais da planilha. Mostra só contagens e datas, e o texto copiado segue a mesma regra.

**Cor do app** (3.10.0) é uma preferência da instalação, guardada na chave `cor` da aba `config`: `azul` (padrão), `verde`, `dourado`, `laranja` ou `rosa`. É escolhida na instalação — o instalador passa `?cor=<id>` no endereço do próprio app — e trocável em Ajustes › Geral; a troca vale na hora e no próximo acesso. O `doGet` serve o favicon `icone-<cor>-192.png` (`icone-192.png` no azul), que vira o ícone do atalho no Android; no iPhone o atalho não acompanha a cor. A escolha não é enviada ao instalador nem a nenhum servidor do projeto; fica na página do instalador, no endereço do app do usuário e na planilha dele.

Não há convenção de FK por prefixo: as colunas são literais (`categoriaId` aponta para `categorias.id`).

Parcela e transporte de sobra não têm aba: são lançamentos comuns com id de formato fixo (`p{grupo}-{kk}` nas parcelas, `sAAAAMM` na sobra levada, `x`+hash nos importados). O movimento de fechamento da caixinha tem id `cAAAAMM` e fica na aba `caixinha`.

## Ambiente

| Camada | Tecnologia |
|---|---|
| Frontend | HTML, CSS e JavaScript vanilla servidos pelo `HtmlService` do Apps Script |
| Backend | Google Apps Script (runtime V8), `src/Codigo.gs` |
| Banco | Google Sheets (`lancamentos`, `categorias`, `orcamento`, `config` e as opcionais `recorrencias`, `cartoes` e `caixinha`) |
| Deploy | Web App do Apps Script (`doGet`) |
| Testes | Node.js 20+ com `node --test`, mocks da planilha em `testes/` |

Layout do repositório:

- `src/` — arquivos que vão para o projeto Apps Script (`.gs`, `.html`, `appsscript.json`).
- `instalador/` — projeto Apps Script separado que cria a planilha e publica o app. Instalar e atualizar são divididos em etapas que a página chama uma a uma e mostra como progresso (`prepararInstalacao`, `criarPlanilha`, `criarProjeto`, `publicarApp`, `desfazerInstalacao`; `prepararAtualizacao`, `guardarCopia`, `trocarCodigo`, `publicarAtualizacao`, `voltarVersao`); `instalar` e `atualizar` continuam e encadeiam as mesmas etapas. `estado()` informa `alvo.copia`, a cópia antes de atualizar mais recente. A página tem a trilha "Passo n de 4", QR code do endereço do app gerado por `instalador/Qr.html` (adaptado da qrcodegen, MIT) e voltar para a versão anterior com confirmação. Sem `?script=`, a tela do nome traz "Já tem o Finanças e ele não abre?": o campo aceita o ID do script ou o endereço do editor do Apps Script e o instalador passa para a atualização daquele projeto na mesma página (3.8.2). Antes de qualquer etapa, ele confere a autorização escopo a escopo (`ESCOPOS_NECESSARIOS`, os mesmos do manifesto): com o consentimento granular do Google, uma permissão desmarcada (por exemplo `drive.file`) não muda o status geral, mas faria a criação da planilha falhar com 403. Com `?atualizar=1` (botão **Já uso o Finanças** do site; 3.9.0), a página segue o caminho A, para quem instalou à mão antes da 2.7, inclusive no celular. A pessoa cola o link da planilha, e `conferirPlanilha` confere o link, o tipo do arquivo e a versão publicada, sem ler as abas: o `drive.file` não alcança a planilha da pessoa, e quem confere as abas é o app, na primeira abertura (R-013). Depois, `criarProjeto` e `publicarApp` com `daPessoa` criam um projeto novo ligado à mesma planilha e publicam um endereço novo. Numa nova tentativa, o projeto criado antes para a mesma planilha é reaproveitado, sem criar outro; se estiver numa versão mais velha que a pedida, `criarProjeto` guarda uma cópia, troca o código e aponta a implantação existente para a versão nova (`apontarImplantacoes_`), e o endereço não muda. Procurar, criar e lembrar o projeto, como ler e gravar `CAMINHO_A`, rodam sob `LockService.getUserLock()`: duas abas não criam dois projetos. A marca da planilha fica em `CAMINHO_A`, nas propriedades do usuário, sem escopo novo. A planilha nunca vai para a lixeira nem recebe a ordem de apagar: o `daPessoa` vai explícito até `falhaInstalacao_` e `lixeira_`, e só a planilha com o marcador `appProperties` do instalador, criada há no máximo 60 minutos (`createdTime`), fora de `CAMINHO_A` e sem `daPessoa`, é tratada como criada nesta instalação (R-014). Qualquer outra recebe mensagem neutra. No mesmo modo, "Manter o endereço atual (no computador)" leva ao caminho B, a atualização no lugar do projeto antigo: a marca do Finanças é procurada em todo arquivo de servidor, e vale a versão mais antiga; o código antigo repetido sai na troca, e a cópia de segurança o guarda; sem escrever nada, o instalador recusa a troca se um arquivo da pessoa repete um nome de topo do código novo (`function`, `var`, `let`, `const`, `class`); e avisa quando o acesso do app da Web não é "Somente eu" (`entryPointConfig.access`).
- `docs/index.html` — página estática "Antes de começar", sem JS nem recurso externo, que explica a instalação antes de abrir o instalador. Publicada pelo GitHub Pages quando ligado (QF-001). Traz também **Já uso o Finanças**, que abre o instalador com `?atualizar=1` (3.9.0).
- **Cor do app:** a escolha do passo "Escolher o nome e a cor" só entra no `?cor=` do endereço do app; nenhuma etapa (`prepararInstalacao`, `criarPlanilha`, `criarProjeto`, `publicarApp`) recebe a cor.
- Atualizações no app — `versaoServidor()` devolve a `VERSAO_APP` do código implantado; o app a consulta ao voltar à aba depois de "Atualizar para X" e mostra "Atualizado para X · Recarregar". O `versao.json` é conferido no máximo uma vez a cada 5 minutos (resultado guardado por 5 min), ao abrir o app, ao voltar para a aba e na verificação periódica. A faixa de versão nova na Visão geral e a folha "O que mudou" usam as chaves locais `versao-fechada` e `versao-vista`. Se o `doGet` não conseguir montar a página (por exemplo, um HTML faltando depois de atualizar), devolve a página de recuperação (3.8.2): sem `<script>`, diz que os dados estão intactos, traz o botão "Corrigir pelo instalador" (`URL_INSTALADOR` do servidor, igual à de `TelaPlanilhaAjustes.html`, mais `?script=` com o ID do projeto), o link do `docs/ATUALIZAR.md` e o erro escapado num `<details>`; o ensaio de atualização reprova essa página.
- `testes/` — testes de domínio, servidor, HTML service, versão e e2e.
- `exemplos/` — dados fictícios para testes e primeiro acesso.
- `docs/` — guias de instalação, uso, arquitetura, segurança e atualização.
- `versao.json` — canal de versões lido pelo app.

## Autenticação

O usuário entra pela conta Google que criou a planilha. O app pede escopo `https://www.googleapis.com/auth/spreadsheets.currentonly` (`@OnlyCurrentDoc`), restringido à planilha aberta. O instalador tem permissões próprias para criar a planilha e o projeto; ele não lê dados do usuário. A planilha que ele cria leva o marcador `appProperties.financasInstalador`, e a lixeira em caso de falha só alcança planilha com esse marcador criada há no máximo 60 minutos. Toda escrita de código baixado é precedida da conferência SHA-256; `voltarVersao` é a exceção, porque só repõe a cópia que o próprio projeto guardou.

## Inventário detalhado

- Backend: funções expostas em `src/Codigo.gs` (`doGet`, `carregar`, `estado`, `sincronizar`, `onEdit`, etc.).
- Frontend: `src/Index.html` inclui `Dominio`, `Nucleo`, `Componentes`, `Folhas`, as telas, as folhas e `App`; o CSS fica em `src/Estilos.html`.
- Testes: `testes/*.mjs`.
- O inventário completo de nomes está na skill `bsdesenv-financas` (`spec/templates/inventario.md`).
