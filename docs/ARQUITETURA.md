<!-- cobre: src/Codigo.gs, src/Dados.gs, src/Operacoes.gs, src/Cadastros.gs, src/Utilidades.gs, src/Dominio.html, src/Nucleo.html, src/Componentes.html, src/Folhas.html, src/TelaInicio.html, src/TelaMes.html, src/TelaPlanilhaAjustes.html, src/FolhaLancamento.html, src/FolhaCategoria.html, src/FolhaMes.html, src/FolhaCaixinha.html, src/FolhaDados.html, src/App.html, src/Index.html, src/Estilos.html -->
# Arquitetura

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/Codigo.gs` | Servidor: entrada, página e API pública (`doGet`, `carregar`, `sincronizar`) |
| `src/Dados.gs` | Servidor: leitura e gravação das abas, modelo e conversão para o cliente |
| `src/Operacoes.gs` | Servidor: aplicação das operações de lançamento, categoria, orçamento, caixinha, config e fechamento |
| `src/Cadastros.gs` | Servidor: recorrências, cartões, caixinha e importação de backup |
| `src/Utilidades.gs` | Servidor: helpers sem estado (índice, arredondamento, texto, número) |
| `src/Index.html` | Esqueleto da página; junta `Estilos`, `Dominio`, `Nucleo`, `Componentes`, `Folhas`, as telas, as folhas e `App` com `incluir()` |
| `src/Estilos.html` | Visual: tokens de cor (claro e escuro), as cinco paletas por instalação (`[data-cor]`), layout de celular e de computador, fonte DM Sans embutida; índice comentado no topo |
| `docs/fontes/DM-Sans-OFL.txt` | Licença SIL OFL 1.1 da DM Sans, embutida no `Estilos.html` |
| `src/Dominio.html` | Regras puras e formatação: cálculos, leitura de extrato, parcelas e cartões; não toca no DOM |
| `src/Nucleo.html` | Ponte com o servidor, estado local, operações, fila, sincronização e cálculos do app |
| `src/Componentes.html` | Helpers de DOM e de interface, ícones, peças de HTML e avisos |
| `src/Folhas.html` | Infraestrutura comum das folhas: pilha, véu, abrir/fechar e topo |
| `src/TelaInicio.html` | Início e primeiro acesso: cartões do mês, avisos, modelos e dados de exemplo |
| `src/TelaMes.html` | Mês, extrato e planejamento: acompanhar, planejar e filtrar lançamentos |
| `src/TelaPlanilhaAjustes.html` | Planilha, Ajustes, Diagnósticos, atualização assistida e cartão de versão |
| `src/FolhaLancamento.html` | Novo, editar, duplicar e parcelar lançamentos |
| `src/FolhaCategoria.html` | Categoria, recorrência, cartão, fatura e ordenação |
| `src/FolhaMes.html` | Detalhe da categoria, fechamento, sobra, reserva e destino da sobra |
| `src/FolhaCaixinha.html` | Caixinha: saldo, sobra do ano e renda extra; guardar de fora e resgatar, editar e apagar |
| `src/FolhaDados.html` | Importar e exportar backup, extrato e CSV |
| `src/App.html` | Casca do app: navegação, ações, teclado, histórico e partida |
| `src/appsscript.json` | Manifesto: fuso, permissão mínima e configuração do app da Web |
| `versao.json` | Canal de versões lido pelo app: versão, tag, novidades e SHA-256 dos arquivos |
| `instalador/` | Projeto Apps Script separado que instala e atualiza o Finanças no Drive de quem usa |

**Ordem de inclusão no `Index.html`:** `Estilos` no `<head>`; no fim do `<body>`, `Dominio`, `Nucleo`, `Componentes`, `Folhas`, `TelaInicio`, `TelaMes`, `TelaPlanilhaAjustes`, `FolhaLancamento`, `FolhaCategoria`, `FolhaMes`, `FolhaCaixinha`, `FolhaDados` e `App`, nesta ordem. `Dominio` não conhece o DOM nem o estado; `Nucleo` usa o domínio e concentra estado, fila e cálculos; `Componentes` usa os dois; as telas usam os três e as folhas; `App` é a porta de entrada, carrega por último e mantém `iniciar()`. Nenhum módulo usa `incluir()`: só o `Index` é template.

## Dados

A planilha é a fonte da verdade. As abas são as quatro da versão 1, no mesmo formato, mais a `recorrencias`, a `cartoes` e a `caixinha`, todas opcionais e criadas na primeira gravação:

```
lancamentos  id | ano | mes | dia | categoriaId | descricao | valor
categorias   id | nome | grupo (fixo|variavel|renda) | ordem
orcamento    ano | categoriaId | mes | valor              ← o "plano"
config       chave | valor   (nome, tema, revisao, atualizadoEm…)
recorrencias id | categoriaId | descricao | valor | dia | inicio | fim | ativa | automatico   ← opcional (3.1.0)
cartoes      id | nome | fechamento | vencimento | limite | ativo   ← opcional (3.2.0)
caixinha     id | ano | mes | dia | descricao | valor   ← opcional (3.8.0), valor positivo
```

`inicio` e `fim` são números aaaamm (202611), porque o texto "2026-11" viraria data no Sheets; `fim` e `dia` podem ficar vazios; `ativa` e `automatico` são 1 ou 0. Uma planilha sem a aba abre sem criá-la: `linhasOpcionais_()` lê com `getSheetByName`, e `gravarModelo_()` só cria a aba quando `m.sujo.recorrencias` (ou `m.sujo.cartoes`, ou `m.sujo.caixinha`). Está no mapa `CABECALHOS`, então editar a aba à mão também sobe a revisão (`onEdit`).

Chaves da `config` além das básicas, todas preservadas pelas versões anteriores: `categoriaGuardar` (2.8.1), `encerrada:AAAA-MM:<categoriaId>` (2.8.0), `fechado:AAAA-MM` (3.0.0), `pular:AAAA-MM:<recId>` e `categoriaSobra` (3.1.0) e `categoriaResgate` (3.8.0).

O app recebe tudo agrupado por ano:

```js
{ revisao, nome, tema, planilha: { id, nome, url },
  categorias: [{ id, nome, grupo, ordem }],
  recorrencias: [{ id, categoriaId, descricao, valor, dia, inicio, fim, ativa, automatico }],
  caixinha: [{ id, ano, mes, dia, descricao, valor }],
  marcas, fechados, categoriaGuardar, categoriaSobra, categoriaResgate,
  anos: { "2026": { lancamentos: [{ id, mes, dia, categoriaId, descricao, valor }],
                    orcamento: { mercado: { "11": 1200 } } } } }
```

O backup em JSON (Ajustes › Seus dados › Baixar backup, `exportarJSON()`) usa esse mesmo formato, versão 4, com `config: { tema, marcas, fechados, categoriaGuardar, categoriaSobra, categoriaResgate }`, `recorrencias`, `cartoes` e `caixinha` na raiz. O app guarda a data do último backup só no aparelho (`localStorage`, `ultimo-backup`). A importação aceita backups dos formatos 1 a 4: no modo **substituir**, aplica o `config.tema` do arquivo se ele for válido e troca as recorrências e as marcas `pular:`; no modo **mesclar**, preserva o tema atual, insere ou substitui as recorrências pelo `id` e aceita `pular:` cuja recorrência exista. `categoriaSobra` segue a regra de `categoriaGuardar`, mas exige uma categoria de renda; `categoriaResgate` também, e a importação ignora plano e recorrência dela. Uma versão anterior à 3.1.0 que importe um backup 3 ignora o que não conhece, sem aviso: recorrências, marcas `pular:` e `categoriaSobra` se perdem.

**Prévia e resumo.** Antes de gravar, o navegador mostra quantas categorias e lançamentos entram e o que fica de fora, com o motivo (até 5). A prévia (`previaImportacao()`, que também conta as recorrências) segue as mesmas regras do servidor. No modo substituir, o botão só libera depois de digitar SUBSTITUIR, e a folha oferece baixar um backup antes. O servidor aplica o `importar` em `importar_()`, que devolve `{ categorias: {aceitas, ignoradas}, lancamentos: {aceitos, ignorados}, planos: {aceitos, ignorados}, recorrencias: {aceitas, ignoradas}, cartoes: {aceitas, ignoradas}, caixinha: {aceitos, ignorados}, motivos }`, com até 5 motivos. Em `sincronizar`, esse resumo vem no campo `importacao`.

## Sincronização

O problema da versão 1: cada gravação mandava a base inteira, e o servidor regravava todas as abas. Um aparelho com dados velhos (um celular aberto desde ontem) apagava o que o outro tinha lançado.

Na versão 2:

1. **Operações, não a base.** Cada ação vira uma operação pequena:
   `{t:'lanc', l:{…}}`, `{t:'lanc-', id}`, `{t:'cat', c:{…}}`, `{t:'cat-', id}`, `{t:'orc', ano, categoriaId, mes, valor}`, `{t:'rec', r:{…}}` (insere ou substitui pelo `id`), `{t:'rec-', id}` (apaga a recorrência e as marcas `pular:` dela), `{t:'cartao', c:{…}}`, `{t:'cartao-', id}`, `{t:'caixinha', e:{…}}`, `{t:'caixinha-', id}`, `{t:'cfg', k, v}` e `{t:'importar', dados, modo, confirmado:true}`.
2. **O servidor aplica sobre o que está na planilha agora.** `sincronizar(revisao, ops)`, dentro de uma trava, lê as abas, aplica cada operação pelo `id`, grava só as abas que mudaram e aumenta a `revisao`.
3. **Realinhamento.** Se a revisão do aparelho estava velha, ou se alguma operação foi recusada, a resposta traz a base completa. O app reaplica por cima dela o que ainda não tinha enviado.
4. **Fila local.** As operações ficam numa fila guardada no aparelho até o servidor confirmar. Sem conexão, o app tenta de novo (2 s, 5 s, 10 s, 30 s, 60 s). Ao reabrir, reaplica e reenvia o que ficou.
5. **Novidades.** Ao voltar para a aba, e a cada 3 minutos, o app consulta `estado()` (só a revisão) e recarrega se mudou. Editar a planilha à mão aumenta a revisão pelo gatilho `onEdit`.
6. **Recusa sem perda.** Uma operação inválida é recusada sozinha. As outras do lote seguem, e o app avisa.

A gravação de cada aba é uma escrita única. As linhas que sobram são limpas depois, então a aba nunca fica vazia no meio de uma gravação.

**Cópia por versão (3.9.0).** `carregar`, `estado` e `sincronizar` chamam `garantirCopia_` (`src/Dados.gs`) antes de qualquer `aba_`. Na primeira chamada de cada versão, ela copia a planilha (`Spreadsheet.copy`) sob `LockService.getDocumentLock()` e só então grava `copia:X.Y.Z` na `config`, com o ID da cópia (`nova` em planilha vazia). Se a cópia falha, liga `MODO_LEITURA`: `linhas_` lê sem criar aba, `carregar` devolve `somenteLeitura` com o motivo e `sincronizar` recusa. Planilha com dados e sem nenhuma aba de `ABAS_NUCLEO` é recusada sem gravar. `estado` não copia: só avisa que a cópia falta. No cliente, `somenteLeitura` vira o selo **Só leitura** e um aviso fixo com **Tentar de novo**. Já `copiaAgora`, no primeiro uso de um endereço (cache vazio), mostra uma vez o cartão do atalho. Desde a 3.9.1, ao copiar, `garantirCopia_` também marca `copiaRecente:X.Y.Z` no cache do script (`CacheService`) por 10 minutos, e a `carregar` devolve `copiaAgora` enquanto a marca existir (fora do modo leitura), para o cartão sobreviver a uma recarga durante a cópia. Antes de soltar a trava, `SpreadsheetApp.flush()` grava a chave, para a janela que esperava lê-la e não copiar de novo. `paraCliente_` tira da visão a categoria apagada que a 2.x deixou em `config.categoriaGuardar`, `categoriaSobra`, `categoriaResgate` ou numa recorrência, sem mexer na planilha.

## Limite do sincronizar (3.2.0)

`npm run medir:sincronizar` roda o `sincronizar` contra a planilha falsa de `testes/gas-mock.mjs` e conta o trabalho (leituras, linhas e gravações), não o tempo. Medição desta versão:

N | operações | leituras | linhas lidas | gravações | linhas gravadas
--- | --- | --- | --- | --- | ---
1.000 | 1 | 3 | 1.004 | 2 | 1.005
1.000 | 200 | 3 | 1.004 | 2 | 1.204
5.000 | 1 | 3 | 5.004 | 2 | 5.005
5.000 | 200 | 3 | 5.004 | 2 | 5.204
20.000 | 1 | 3 | 20.004 | 2 | 20.005
20.000 | 200 | 3 | 20.004 | 2 | 20.204
50.000 | 1 | 3 | 50.004 | 2 | 50.005
50.000 | 200 | 3 | 50.004 | 2 | 50.204

- Cada lote lê todas as abas e regrava por inteiro cada aba que mudou. O custo cresce com o número de linhas, não com o número de operações.
- Aba que não mudou não é regravada.
- Lote acima de `MAX_OPS` (500 operações) é recusado com a mensagem de limite.

O tempo real depende do Google e não foi medido aqui: a tabela são contagens do mock, não tempo de resposta. No aparelho, **Ajustes › Diagnósticos** mostra a "Duração do último envio", que é o número para conferir quanto a sincronização leva com a sua planilha.

## Atualização e canal de versões

O app não pede permissão nova para saber se há versão nova:

1. **`versao.json`** na raiz é gerado por `node testes/gerar-versao.mjs` a partir de `package.json`, da seção da versão no `CHANGELOG.md` e dos bytes/SHA-256 de cada arquivo de `src/` (lista `ARQUIVOS` do gerador; o `testes/versao.test.mjs` cobra que todo arquivo de `src/` esteja nela, porque o instalador só grava o que o `versao.json` lista). O `ref` é a tag (`v2.7.0`).
2. **Verificação no navegador:** `verificarAtualizacao()` lê `raw.githubusercontent.com/.../main/versao.json` (alternativa `cdn.jsdelivr.net`) no máximo uma vez a cada 5 minutos — ao abrir o app, ao voltar para a aba e na verificação periódica de 3 min —, com tempo limite de 8 s e `cache: 'no-store'`. O resultado fica em `localStorage` por 5 min; o interruptor `atualizacao-auto` desliga. Qualquer falha vira o estado `erro`, sem exceção e sem aviso intrusivo.
3. **Atualizar agora:** `urlInstalador()` monta o link do instalador com `?script=<scriptId>&implantacao=<id>`, só IDs, tirados de `scriptId` e `urlApp`. Sem `scriptId` (a prévia local, por exemplo), o botão não aparece e fica só o passo a passo.
4. **Atualizar à mão (folha guiada):** ao abrir a folha, o app busca o `versao.json` da própria tag, valida `app`, `versao`, `ref`, caminhos `src/…` e SHA-256, baixa cada arquivo e confere o hash com `crypto.subtle` antes de copiar. A pessoa cola no editor e publica uma **Nova versão** na implantação existente; os dados não mudam. O servidor só acrescenta `scriptId` e `urlApp` em `paraCliente_()`, obtidos por `ScriptApp` (funciona com `spreadsheets.currentonly`). O app lê só o `versao.json`; o `CHANGELOG.md` entra apenas como link.
5. **Publicação:** o workflow `.github/workflows/publicar-versao.yml` roda `npm test` e, se a versão for nova na `main`, cria a tag `vX.Y.Z` e o Release com as notas do changelog. O instalador e o app leem os arquivos **da tag**, nunca de um estado intermediário. Como o `npm test` inclui o ensaio de atualização, a tag só nasce se instalar e atualizar abrirem o app; para isso o checkout do CI precisa trazer as tags.
6. **Portão de publicação (R-012):** nada chega ao `main` sem `testes/portao-publicacao.sh` verde, pelo hook `pre-push` (`spec/_fontes/hooks/pre-push.d/portao-publicacao`). Ele exige a árvore igual ao commit, busca as tags, roda o ensaio no próprio commit (`ENSAIO_REF`), `npm test` e os dois e2e. O ensaio (`testes/ensaio-atualizacao.test.mjs`) instala do zero e atualiza a partir das cinco últimas tags, com o instalador do repositório e com o publicado (`instalador/publicado.json`). Confere que o projeto tem exatamente os arquivos publicados mais os da pessoa, monta a página pelo `doGet` só com esses arquivos, cobra que cada `chamar('x')` exista no servidor gravado e abre a planilha da versão anterior sem perder linhas.

O canal é público e de leitura: o GitHub vê o IP de quem consulta, mas nenhum dado da planilha é enviado. Veja [SEGURANCA.md](SEGURANCA.md).

## Instalador

A pasta [`instalador/`](../instalador) é um projeto Apps Script **separado**, opcional:

- Roda como a pessoa que abre (`executeAs: USER_ACCESSING`, `access: ANYONE`) e usa a API do Apps Script com o token dela (`ScriptApp.getOAuthToken()`).
- Escopos mínimos: `script.projects`, `script.deployments`, `script.external_request` e `drive.file`. Não usa `SpreadsheetApp`, `DriveApp` nem `Session`.
- **Preparo:** `exigirPreparo_()` roda antes de criar ou alterar qualquer coisa. A autorização granular é conferida com `ScriptApp.getAuthorizationInfo` (a tela do Google vem com as caixas desmarcadas). A chave da API é testada por uma sonda de escrita: `apiLigada_()` envia um `PUT projects/<id>/content` para um ID válido que não existe. A chave só barra escrita (leituras passam mesmo desligada), então só o 403 que aponta para `usersettings` conta como API desligada; o 404 de projeto inexistente não cria nem altera nada.
- **Instalar:** baixa a versão da tag e confere os SHA-256 antes de criar qualquer coisa; só então cria a planilha pela API do Drive (`files`), o projeto (`projects`), troca o conteúdo (`projects.updateContent`), cria a versão e a implantação de app da Web, e devolve os links. Se um passo falhar, a limpeza é um `PATCH files/<id>` com `{trashed: true}` na planilha criada.
- **Atualizar:** confere se o projeto é o Finanças (marca `bsdesenv-financas` e `VERSAO_APP`, em `Codigo` ou `Código`), guarda uma versão de segurança, mantém arquivos extras da pessoa, troca o conteúdo e atualiza só as implantações de app da Web (a pedida ou todas), sem mudar o endereço. Se a versão publicada não for maior, devolve `jaAtual` sem escrever.
- **Etapas:** instalar e atualizar são divididos em etapas, chamadas uma a uma pela página do instalador. Instalar usa `prepararInstalacao`, `criarPlanilha`, `criarProjeto`, `publicarApp` e, se algo falhar, `desfazerInstalacao`. Atualizar usa `prepararAtualizacao`, `guardarCopia`, `trocarCodigo`, `publicarAtualizacao` e `voltarVersao`. Cada etapa que escreve código baixa de novo a versão da tag e confere o SHA-256.
- **QR code:** `instalador/Qr.html` gera o QR na própria página, sem serviço externo. Adaptado da biblioteca qrcodegen de Project Nayuki (MIT).
- **Cor do app:** a escolha do passo "Escolher o nome" fica na página e só entra no `?cor=` da URL do app (link, QR e cópia). Nenhuma etapa (`prepararInstalacao`, `criarPlanilha`, `criarProjeto`, `publicarApp`) recebe a cor; o e2e confere que `window.__args` não a contém.
- **Versão:** o app expõe `versaoServidor()`, usada para perceber a atualização.
- **Cloud:** o instalador vive num projeto Google Cloud próprio da bsdesenv, com a API do Apps Script e a do Drive ligadas. Quem instala precisa ligar uma vez a chave da API em `script.google.com/home/usersettings`.
- **`REF_TESTE`:** propriedade de script que só o dono do instalador define. Troca apenas a ref (tag ou branch) de onde vêm os arquivos; a conferência de SHA-256 continua valendo.

## Categoria Guardar

A categoria de economia é a que `catGuardar()` devolve. A função centraliza a busca, nesta ordem: primeiro a categoria indicada em `config.categoriaGuardar`, se existir e não for de renda; depois a que tem `id === 'guardar'`; por último, a primeira categoria que não é de renda cujo nome normalizado começa por "guardar" (por exemplo, "Guardar" ou "Guardar / Investir").

- É criada com `{ id: 'guardar', nome: 'Guardar', grupo: 'fixo', ordem: menor ordem dos fixos − 1 }` pelos modelos de primeiro acesso e pelas ações que precisam dela (`criar-guardar` e `meta-sugestao`, quando ainda não existe).
- O **plano** mensal dela é a meta de economia; o **lançamento** nela é a transferência feita.
- Fica fora da barra de gastos, dos avisos de "passou do plano" e de "Sem plano". O que foi guardado entra em "já saiu" e, se confirmado a partir da 3.11.0, na caixinha; o que falta para a meta entra em "falta guardar", que o disponível desconta. Um resgate (lançamento negativo) não aumenta o que falta guardar.
- O bloco "Contas" de "O que falta pagar" não a mostra. Ela tem bloco próprio, "Guardar", com o botão que lança a transferência; a meta fica em "Plano do mês".
- A **meta** é o plano mensal; não se confunde com a **caixinha**, que é saldo à parte (seção Caixinha).
- A chave `categoriaGuardar` da aba `config` guarda o id dela. `fixarGuardar()` grava a chave uma vez, ao abrir, se ainda não existir; por isso renomear não a perde. `salvarCfg_` valida a chave: a categoria precisa existir e não pode ser de renda.
- `salvarCat_` recusa virar renda para a categoria de economia. `apagarCat_` recusa apagá-la, e o botão de apagar fica desativado no painel da categoria, com o motivo escrito abaixo (`ehGuardar`).
- `importar_` leva `config.categoriaGuardar` do backup, se a categoria existir e não for de renda. No modo mesclar, só quando ainda não há uma escolhida.
- `sugestaoMeta()` devolve `{ valor, meses }` a partir da média de `rendaReal − gastoConsumoReal` dos últimos 3 meses fechados que tenham lançamentos. O valor é 80% dessa média, arredondado para baixo em múltiplos de 10 quando for pelo menos 100; se a média for menor ou igual a zero, o valor é 0. A sugestão só vira plano quando a pessoa usa o botão da sugestão ou grava o campo.

## Lançamento rápido

No computador, a barra do topo é um campo de lançamento rápido de gasto. `lancarRapido()` usa `interpretarLinha()` — o mesmo interpretador do campo de valor do formulário completo — para separar valor, categoria e descrição; grava no mês em exibição (no mês atual, com a data de hoje; em outro mês, sem dia, e o aviso diz o mês) e mostra o aviso com **Desfazer**. Um valor muito acima do habitual abre o formulário completo, que pede confirmação. Se a categoria não for reconhecida, abre o formulário completo com o texto (`abrirNovo({ texto })`), sem gravar nada.

O atalho `N` foca esse campo no computador; no celular, como o campo não existe, abre o formulário completo. **Novo lançamento** e `Ctrl+K` sempre abrem o formulário completo. Na tela Início, o bloco **Plano do mês** mostra as categorias variáveis, e **Onde foi** desenha as maiores saídas do mês — no computador, as 6 barras + **Demais categorias**; no celular, a legenda do donut com as 3 maiores + **Demais categorias**. São agregações de exibição da regra descrita em "Regras de cálculo".

## Avisos e Desfazer

`aviso(msg, { acao, fn, tipo, tempo })` mostra um aviso por vez, no contêiner `#avisos`. Quando `acao` é `'Desfazer'` e há `fn`, o item entra na pilha `desfazeres`, com no máximo 10 itens. Um aviso novo não remove os itens da pilha. `Ctrl+Z`, fora de um campo de texto, chama `desfazerUltimo()`, que desfaz o item mais recente ainda não desfeito.

- O aviso com Desfazer dura 10 s. O temporizador para com `mouseenter` ou `focusin` e recomeça ao sair do aviso.
- Com uma folha aberta, o aviso sai no topo (celular) ou à esquerda do painel (computador), para não cobrir o Salvar nem o teclado.
- Com uma folha aberta, o resto da tela fica inerte (`inert` no `#app`). Problemas de sincronização (sem conexão, alterações guardadas no aparelho) e a volta ao normal são anunciados na região `#sinc-anuncio`, e não cada "Salvando…".
- O corpo da folha rola; os blocos mantêm a altura natural (`.folha-corpo > * { flex-shrink: 0; }`), para listas de lançamentos não serem recortadas pelo `overflow: hidden` de `.lista` nem ficarem sem toque.

## Camada visual do Início

`telaInicio()` monta o Início pela fase do mês (`resumo(ano, mes).fase`). Cada bloco é uma função que devolve HTML a partir de `resumo()`. Os blocos, em ordem:

| Fase | Blocos |
|---|---|
| `atual` | `cartaoHeroi` · `heroi-acoes` (celular) · `cartaoPagar` · `cartaoCaixinha` · `cartaoPlanoMes` · `cartaoOndeFoi` · `cartaoAno` (celular) · `cartaoUltimos` |
| `passado` | `cartaoHeroi` (sobra realizada, fechamento e destino) · `heroi-acoes` (celular) · `cartaoCaixinha` · `cartaoOndeFoi` · `cartaoAno` (celular) · `cartaoUltimos` |
| `futuro` | `cartaoHeroi` · `heroi-acoes` (celular) · `cartaoCaixinha` · `cartaoCategorias` · `cartaoAno` (celular) · `cartaoUltimos` |

A ordem visual no celular (grade por `order`, `max-width: 639.98px`) é: herói, Onde foi, Últimos lançamentos, O que falta pagar, Plano do mês (ou Plano por categoria), Sobra mês a mês, Avisos e Caixinha por último; o computador mantém a própria grade por áreas.

`heroi-acoes` é a linha de atalhos do celular (`novo` e `planejar`), oculta no computador. Depois dos blocos vem o link `Ver <ano> na Planilha`, agora só no computador; no celular o cartão `cartaoAno(true)` entra no Início com o link `gráfico anual` que leva à Planilha. Sem plano, renda nem saída prevista no mês atual, `cartaoPagar` não aparece e o herói mostra o estado vazio.

- `cartaoHeroi(r)`: o disponível, com o anel e a barra de composição, desenhados a partir de `jaSaiu`, `reservado` e `disponivel`. No CSS do celular, o anel vira uma barra compacta com as mesmas partes; o rótulo, a frase e a legenda têm variantes `.so-celular`/`.so-desktop`: no celular o rótulo é "Disponível neste mês", a frase fala do ritmo para fechar o mês e o resumo fica em duas linhas ("Já saiu + reservado" somado, em cor neutra porque soma duas cores da barra, e "Disponível" na cor do próprio segmento), com a composição inteira no `aria-label` da barra; a renda e os percentuais ficam no computador. No mês atual, traz `notaFechamentoAnterior()` (o aviso de pendências do mês anterior) e `avisoMudanca()`, o aviso único da 2.8.0, que usa `legado.disponivel` e fica guardado em `localStorage`. Desde a 3.0.0, ele só aparece quando o cache local do aparelho era de uma versão anterior à 2.8.0 (`aviso-2.8.0-mostrar`, gravado em `iniciar()`): quem instala depois nunca conheceu a regra antiga. No mês passado, mostra a sobra realizada e o chip "Mês fechado", a partir de `fechamentoDe()`; os valores ficam dentro de `.sem-quebra` e o botão "Fechar {mês}" numa linha própria à direita (`.heroi-fechar`), para não quebrar frase e botão no meio no celular.
- `cartaoPagar(r)`: "O que falta pagar". `gruposAPagar(r, ano, mes)` separa os três grupos de `porCat`: **Contas** são as saídas `fixo` que não são Guardar (ações `confirmar` e `encerrar`, com os rótulos Confirmar e Liberar), **Guardar** é a categoria de `catGuardar()` (ação `confirmar`, rótulo Guardar) e **A receber** são as rendas com falta (rótulos Recebi e Não vem). O detalhe das contas e do Guardar é curto ("faltam R$ X"); o vencimento entra como texto depois do detalhe no cartão e como selo na folha. O total do título é `contasAPagar + faltaGuardar`, seguido de "· N itens". O cartão preenche a altura do herói com os itens que couberem, na ordem Contas, Guardar e A receber. `ajustarPagar()` mede o espaço a cada `render()` e resize e esconde o resto atrás de `ver-pagar`, que abre `abrirPagar()`, a folha com a lista completa e os totais por grupo: dois itens no celular, três no tablet e quatro no computador, com o rodapé atualizando o "Ver os n restantes". No desktop a partir de 1280 px, `contain: size` impede o cartão de aumentar a linha do herói.
- `cartaoCaixinha()`: o saldo da caixinha e o botão **Abrir**; no mês atual aparece mesmo vazio, com R$ 0,00 e o convite **Guardar**, e nos meses passado/futuro só quando há movimento. É um botão que abre `abrirCaixinha()`; fica fora do herói e do bloco da meta, inclusive no grid (`.g-caixinha`).
- `cartaoPlanoMes(r)`: o ritmo do consumo (`planoGastos`, `gastoComPlano`, `ritmo` e a situação de `estadoCategoria`); a meta de Guardar (`planoExp`, `celReal`, `sugestaoMeta()`) como uma conversa de estados: `.pm-topo` com "guardado R$ X de R$ Y ✏" (o valor guardado é o link `ajustar-guardado` para os lançamentos; o ✏ abre `.pm-editar`, o editor sob demanda com o campo `data-mudar="plano"` e o link "Limpar"), a barra, `.pm-estado` ("Falta R$ Z." / "✓ Meta guardada." com `caixinha` / "Defina quanto quer guardar.") e uma ação por estado (`meta-guardar` chama `confirmarPrevisto` e cria o vínculo na caixinha; `meta-sugestao` e `meta-editar` sem meta); as categorias variáveis (`linhaCat`); a cobertura (`semPlano`, `semPlanoQtd`) e `blocoAvisos(r)`, alimentado por `calcularAvisos(r)`. No celular, os blocos `plano-ritmo` e a faixa ficam `.so-desktop`, entram os `.plano-tiles` (situação e guardado, com o ✏ da meta ao lado de "meta deste mês"), e o cabeçalho traz "Ajustar" com "Como funciona" nos links de rodapé.
- `cartaoOndeFoi(r)`: as maiores saídas, sem Guardar. No computador, barras com as 6 maiores + "Demais categorias", com nome, valor e percentual, sem depender de cor. No celular, donut à esquerda (`.onde-donut`, arcos `conic-gradient` com `var(--c)` de `cor-N`; "Demais categorias" usa `cor-demais`, cinza fora das oito cores) com o total no centro e legenda clicável à direita (`.od-item`, as 3 maiores + "Demais categorias", mesmas ações `categoria` da barra, nome em uma linha); o cabeçalho mostra o mês junto ao total, e quando o título não cabe o mês quebra para a linha de baixo. No mês passado, o título é "Para onde foi o dinheiro".
- `cartaoCategorias(r)`: só nos meses futuros, com o plano de cada categoria.
- `cartaoUltimos()`: os 6 lançamentos mais recentes do mês.
- `cartaoAno(inicio)`: o gráfico "Sobra mês a mês". Sem argumento, fica no topo da Planilha (`telaPlanilha()`); com `cartaoAno(true)` entra no Início do celular (`.so-celular`, oculto a partir de 1024 px) com o link "gráfico anual" no cabeçalho. Usa a sobra realizada dos meses passados e o disponível dos demais.

Os números de todos os blocos vêm de `resumo(ano, mes)`, descrito em "Regras de cálculo".

## Regras de cálculo

Desde a 2.8.0, as contas de um mês ficam em `contasDoMes()`, hoje em `src/Dominio.html`, entre os marcadores `<dominio>` e `</dominio>` (na 2.8.0, era a seção 1 de `src/App.html`): funções puras, sem DOM nem estado, testadas no Node por `testes/dominio.test.mjs`. `resumo(ano, mes)` só junta os dados do app e guarda o resultado até a próxima alteração ou a virada do dia. Os valores são somados em centavos inteiros e convertidos para reais no fim.

Para uma categoria num mês:

- **lançado** (`real`): a soma dos lançamentos, sempre no valor exato;
- **plano**: o valor gravado em `orcamento` para o mês;
- **falta**: o que ainda falta do plano, `max(0, plano − lançado)`, enquanto houver plano e a categoria não tiver sido **encerrada** no mês. Em Guardar, `max(0, meta − max(0, guardado))`.

Campos de `resumo(ano, mes)`:

| Campo | Como é calculado |
|---|---|
| `recebida` | lançado nas categorias de renda |
| `aReceber` | falta das categorias de renda |
| `renda` | `recebida + aReceber` |
| `jaSaiu` | lançado em todas as saídas, inclusive Guardar |
| `contasAPagar` | falta dos fixos, exceto Guardar |
| `faltaGuardar` | falta de Guardar, em qualquer grupo de saída |
| `nosPlanos` | falta dos variáveis, exceto Guardar |
| `reservado` | `contasAPagar + faltaGuardar + nosPlanos` |
| `disponivel` | `renda − jaSaiu − reservado` |
| `saidasPrevistas` | `jaSaiu + reservado` |
| `sobraRealizada` | `recebida − jaSaiu` |
| `porDia` | `disponivel / dias restantes`, em reais inteiros, no mês atual; 0 nos demais |
| `pendencias` | num mês passado: o que falta dos fixos, de Guardar e da renda, e os planos de variáveis sem nenhum lançamento |
| `legado.disponivel` | a regra até a 2.7 (o lançado substitui o plano no primeiro lançamento), só para o aviso "O que mudou" |
| `planoVariaveis`, `gastoVariaveis`, `semPlano`, `semPlanoQtd` | os dois primeiros somam só categorias variáveis de consumo (sem fixas, renda e Guardar); `semPlano` e `semPlanoQtd` cobrem qualquer consumo sem plano; alimentam o ritmo do bloco Plano do mês e a cobertura "Sem plano" |
| `porCat` | por categoria: `real`, `plano`, `falta`, `encerrada`, `qtd`, `tipo` e `valor` (o lançado ou, sem lançamento, o plano, usado nas células da planilha) |

Consequências, cobertas pelos testes de domínio:

- gastar dentro do plano não muda o disponível (sai de "ainda nos planos"); gastar sem plano ou além do plano reduz na mesma medida;
- o primeiro lançamento abaixo do plano não aumenta o disponível;
- receber parte de uma renda prevista não muda o disponível: o resto fica "a receber";
- estorno numa categoria com plano volta para o plano; sem plano, aumenta o disponível;
- nenhum gasto positivo numa saída aumenta o disponível (teste de propriedade).

**Encerrar no mês (Liberar).** "Liberar R$ X" (conta fixa paga em parte ou variável) e "Não vem mais" (renda) gravam na aba `config` a marca `encerrada:AAAA-MM:<categoriaId>` com valor `1`. A falta daquela categoria naquele mês vira zero; o plano continua gravado. "Voltar a reservar" (na renda, "Reabrir no mês") apaga a marca. A folha de composição (`abrirDetalheReserva(foco)`) tem o botão `liberar` em cada linha de "Contas a pagar" e "Ainda nos planos" e `liberar-todos` no bloco dos planos (uma marca por categoria, um só Desfazer); ela expõe `atualizar` para o `render()` repintar. O herói mostra "Revisar sobras" (`revisar-sobras`) quando faltam de 1 a 7 dias para o fim do mês e há reserva em contas ou planos; ele abre a composição com `foco = 'planos'`. O servidor valida a chave em `salvarCfg_` e devolve as marcas em `carregar()` (campo `marcas`); o backup as leva em `config.marcas` (formato 3). Versões anteriores preservam essas chaves ao regravar a `config`. A marca `pular:AAAA-MM:<recId>` (3.1.0) segue o mesmo tratamento: `salvarCfg_` valida a chave (`RE_PULAR`) e exige que a recorrência exista, e `carregar()` a devolve no mesmo campo `marcas`.

**Por fase do mês:**

- **mês atual:** o herói mostra `disponivel` ("Disponível para gastar") e a composição renda − já saiu − contas a pagar − falta guardar − ainda nos planos;
- **mês passado:** `sobraRealizada` ("Sobra realizada"), com as pendências à parte;
- **mês futuro:** a mesma fórmula do disponível, com o nome "Sobra prevista".

A Planilha usa a mesma regra no rodapé (meses fechados: só o lançado; mês atual e futuros: com o que falta dos planos). O gráfico "Sobra mês a mês", no topo da Planilha (`cartaoAno()`), mostra a sobra realizada dos meses fechados, a partir do primeiro mês com lançamentos, e o mês atual e os futuros em contorno; a média, o melhor e o pior mês usam só os meses fechados.

**Médias e sugestões.** `media3()`, por `mediaRealizada()`, é a média do lançado nos 3 meses fechados antes do mês planejado: sem o mês corrente e sem planos; mês sem lançamento conta zero, a partir do primeiro mês com dados. Ela alimenta "Usar sugestão", "Preencher com as médias", "Planejar agora", as projeções dos avisos e a confirmação de valor fora do normal.

**Valor digitado.** Um único leitor (`paraNumero` e `paraNumeros`) para todos os campos: aceita "1200", "1.200", "12,00", "R$ 89,90" e o sinal "−" que o app mostra; vários valores separados por espaço ou "+"; só o asterisco multiplica ("36*4"), e "1200x10" é recusado com uma dica. Todo campo de valor tem a máscara de centavos (`mascararValor`, ouvinte global em `input.valor`): os dígitos se acomodam da direita para a esquerda e o campo mostra o valor formatado enquanto se digita, como no teclado numérico do celular; o sinal de estorno é preservado. Ficam sem máscara só os campos de texto que aceitam valor e descrição juntos: o lançamento rápido e o valor do Novo lançamento no computador. O painel da categoria (`#fc-valor`) usa a máscara e aceita um valor por vez. O tipo **Estorno** grava o valor negativo numa categoria de gasto. Valor muito acima do habitual (mais de 10× a média de 3 meses da categoria e acima de R$ 5.000; sem histórico, acima de R$ 100.000) pede uma segunda confirmação.

- **Ritmo do plano:** primeiro item do bloco Plano do mês (`cartaoPlanoMes`); usa `planoVariaveis` e `gastoVariaveis`, só categorias variáveis (sem fixas, renda e Guardar). O estado vem de `estadoRitmo()`: `acima` quando o gasto passa o plano; `atencao` quando, a partir de 25% do mês decorrido, `gasto > plano × ritmo` (projeção de fechamento); senão `ok`. A barra é só ritmo; a reserva do que falta de cada plano está no disponível. Conta fixa paga no início do mês não pinta "Acima do ritmo".
- **Ritmo:** a marca nas barras é o dia de hoje sobre os dias do mês. O mesmo `estadoRitmo()` decide a categoria variável: "acima do ritmo" quando a projeção passa do plano, com a guarda de 25%. Guardar é sempre `ok`: guardar mais do que a meta é bom. Categoria com gasto e sem plano desenha a barra listrada (`.semplano`), sem preenchimento sólido.
- **Mapa de calor:** cada mês fechado é comparado com a média dos meses fechados da própria categoria no ano (a partir de 3 meses). Acima de 15% fica laranja; abaixo de −15%, azul.

## Fechamento do mês

Um mês passado pode ser fechado. O fechamento é uma marca na aba `config`: a chave `fechado:AAAA-MM`, com a **sobra realizada** como valor (texto numérico, com até duas casas). Ela é uma operação `cfg` como as outras: entra na fila e vai ao servidor.

- **Servidor:** `salvarCfg_` valida a chave (`RE_FECHADO`, com ano entre 1900 e 2200) e o valor (`RE_VALOR_FECHADO`). Valor vazio apaga o fechamento. `fechados_(cfg)` devolve o mapa `{ 'AAAA-MM': valor }`, e `carregar()` o envia no campo `fechados` (via `paraCliente_`).
- **Navegador:** `aplicarOp` grava a chave `fechado:` em `d.fechados`. `fechamentoDe(ano, mes)` devolve a sobra guardada ou `null`, e `mesFechado()` diz se o mês está fechado.
- **Folha:** `abrirFechamento(ano, mes)` lista as pendências de `resumo().pendencias.itens`. Cada uma tem três ações: `feito` (lança o valor que falta, sem dia), `nao` (`encerrarCategoria`, que deixa de reservar o que faltava) e `depois` (só no estado da folha). O botão `fechar-mes` fica desabilitado enquanto há pendências. Quando não há nenhuma, grava `fechado:` com `sobraRealizada.toFixed(2)`. O aviso de fechamento oferece Desfazer, que volta ao valor anterior.
- **Destino da sobra:** `planoDestino(ano, mes, sobra)` lê o transporte (`sAAAAMM`), a caixinha (`cAAAAMM`) e o padrão. Com sobra positiva, a folha mostra um rádio com **Levar**, **Caixinha** e **Deixar**; `guardarNaCaixinha()` cria/atualiza/remove o movimento `cAAAAMM` (data no último dia do mês, descrição "Sobra de {mês}") e `levarSobra()` continua cuidando do transporte. Os dois são exclusivos: fechar com um remove o outro, e o Desfazer restaura a marca, o transporte e a caixinha. O herói do mês fechado mostra o destino.
- **Mudança em mês fechado:** `pedirConfirmacaoFechado(meses, estado)` faz o primeiro toque avisar e pede o segundo. O `estado` guarda a chave dos meses já avisados. Vale para editar, apagar e lançar pela Planilha. Depois da mudança, `atualizarFechamento(ano, mes)` regrava a marca com a sobra nova, se ela mudou. Os Desfazer dessas ações também chamam `atualizarFechamento`.
- **Alterado depois:** se a `sobraRealizada` atual é diferente da marca, o herói mostra "Alterado depois do fechamento" e o link "Fechar de novo". Isso acontece quando outro aparelho ou a própria planilha muda o mês.
- **Backup:** o backup gerado pelo app leva `config.fechados`, e a importação o aceita.

## Caixinha (3.8.0)

A caixinha é um saldo à parte e permanente, para o dinheiro que não deve entrar no orçamento. Ela não é a meta de Guardar: a meta é plano; a caixinha é saldo. Desde a 3.11.0, o valor **confirmado** como guardado na meta entra na caixinha com vínculo ao lançamento. Regra: R-011; contrato do resgate: `@ContratoResgate` em `spec/features/caixinha.md`; contrato do vínculo: `spec/features/guardado-da-meta-na-caixinha.md`.

**Dados e operações.** Aba opcional `caixinha` com `id | ano | mes | dia | descricao | valor`; o valor é sempre positivo (`validarCaixinha_`). O id do fechamento é `cAAAAMM`; o manual é `c` + sufixo (`novoIdCaixinha`); o guardado da meta é `g` + id do lançamento (`idGuardadoCaixinha`), reconhecido por `ehGuardadoCaixinha`. `salvarCaixinha_`/`apagarCaixinha_` recusam id `g...`: o vínculo só muda pelo lançamento. `lerModelo_` lê a aba com `linhasOpcionais_`, `gravarModelo_` grava quando `m.sujo.caixinha`, e `paraCliente_` devolve `caixinha` na raiz, fora de `anos`. As operações são `{t:'caixinha', e:{…}}` e `{t:'caixinha-', id}`, aplicadas por `salvarCaixinha_`/`apagarCaixinha_` (`validarCaixinha_`). O vínculo `g...` é criado, atualizado e removido por `sincronizarGuardadoCaixinha_` em `salvarLanc_`/`apagarLanc_`: só lançamento novo na categoria de economia atual cria; edição de um vínculo existente acompanha valor, data e descrição; troca de categoria, valor ≤ 0 ou deleção removem; a mudança é validada com `caixinhaAceita_` antes de aplicar. Lançamento antigo não ganha vínculo. O saldo corrido não pode ficar negativo em nenhuma data: `saldoCorridoOk_(caixinha, resgates)` ordena por `(ano, mes, dia, peso, id)` (fora 0, resgate 1, sobra no dia 32 com peso 2) e é conferido em `salvarCaixinha_`, `apagarCaixinha_`, `salvarLanc_` (lançamento na categoria do resgate), `salvarCfg_` (`categoriaResgate`) e `importar_`.

**Fora dos cálculos.** Nenhum total mensal ou anual, disponível, sobra, meta ou média lê o saldo: o array fica separado de `anos`.

**Resgate.** É um lançamento de renda na categoria técnica Resgate Caixinha (`config.categoriaResgate`, `ehResgate`/`ehTecnica`), criada no primeiro resgate pelo lote `cat` + `cfg` + `lanc`. `alocarResgates(entradas, resgates)` divide cada resgate em `{ sobra, guardado, extra }`: a sobra vem de entradas `cAAAAMM` do mesmo ano com mês anterior ao do resgate; depois o guardado (`g...`) disponível até a data, primeiro os mais antigos; o resto é dinheiro de fora. Guardado e fora contam como renda no resgate; só a sobra é abatida por `resgateSobra`. O Nucleo guarda a divisão no `M()` (`resgatesCaixinha()`, `alocacaoCaixinha()`) e o `resumo` passa `resgateSobra` a `contasDoMes`, que o tira do `resultado`; renda recebida, disponível e sobra realizada levam o total. A linha Renda da Planilha, o CSV, a sugestão de meta e a sobra prevista descontam `resgateSobra` junto do `transporte`. A categoria não tem plano nem recorrência (`orc`/`rec` recusados) e fica fora da escolha de categoria e de `media3`. O transporte de sobra continua sendo o único destino que entra no disponível do mês seguinte. No fechamento, `planoDestino()` lê os dois destinos; `guardarNaCaixinha()` cria/atualiza/remove `cAAAAMM`; `levarSobra()` cuida do transporte. Eles são exclusivos, e o Desfazer restaura os dois lados.

**Tela.** `FolhaCaixinha.html` (`abrirCaixinha()`) mostra Saldo e a divisão em linhas (Sobra de {ano} disponível, Guardado da meta quando há, e Renda extra), com o valor em uma linha só, os botões Guardar/Resgatar e a lista; o item `g...` sai com o selo **Guardado** e abre `abrirEditar` do lançamento (com callback para repintar a caixinha), enquanto `abrirMovimentoCaixinha()` grava, edita e apaga a entrada de fora; `abrirResgateCaixinha()` cria, edita e apaga o resgate, com a prévia da divisão, o máximo de `folgaCaixinha`, a regra de mês fechado e Desfazer. No editor do lançamento, a mudança de um vínculo é validada contra o saldo da caixinha antes de enfileirar, e Guardar negativo é recusado com a orientação de usar **Resgatar**. No Extrato, `abrirEditar` leva o resgate a `abrirResgateLeitura()`, somente leitura. O Início ganha `cartaoCaixinha()` no mês atual mesmo vazio (saldo R$ 0,00 e convite para o primeiro Guardar) e, nos meses passado/futuro, quando há movimento, entre O que falta pagar e Plano do mês; no mês fechado, o herói mostra o destino. O saldo não aparece no Extrato nem na Planilha; o resgate aparece como Resgate Caixinha. O guardado antigo (antes da 3.11.0) não é migrado; só lançamentos novos ganham vínculo. Em mês fechado, a caixinha acompanha o lançamento, mas a marca `fechado:` e o destino `cAAAAMM` só mudam ao fechar de novo.

**Backup.** Formato 4, com `caixinha` na raiz. A importação valida os movimentos (inclusive `g...`), ignora entrada não positiva com motivo, recusa saldo corrido negativo e resgate não positivo e aceita os formatos 1 a 4 (campo ausente = lista vazia). Um vínculo importado sem lançamento não derruba a caixinha; a tela avisa que o lançamento não existe mais.

## Recorrências, parcelas e transporte de sobra


Tudo no domínio puro (`<dominio>` de `src/Dominio.html`), testado em `testes/dominio.test.mjs`.

**Recorrências (3.1.0).**

- `recorrenciasDoMes(recs, ano, mes, pulada)` devolve, por categoria, `{ cent, itens }`. Entra a recorrência com `ativa`, `inicio <= aaaamm` e `fim` vazio ou `>= aaaamm`; o `dia` é limitado ao último dia do mês; o item pulado aparece, mas não soma.
- **Plano efetivo.** `contasDoMes` recebe `p.recorrentes`. Em cada categoria vale o plano gravado no mês; sem ele, a soma das recorrências. Nada é gravado em massa, e nada é contado duas vezes. `porCat[].v.recorrente` marca o plano que veio delas. No app, `planoGravado()` lê só o `orcamento`, `planoExp()` devolve o plano efetivo, `pulada()` lê a marca e `recorrentesDoMes()` memoriza o Map por mês em `M()`.
- `situacaoContas(itens, realCent, hojeDia)` reparte o lançado entre as contas não puladas, na ordem do dia, e devolve `pago`, `restante`, `atrasada` (dia passou, falta pagar e não é automática) e `venceHoje`. Débito automático nunca fica atrasado.
- `aplicarOp` trata `rec` e `rec-` (este também limpa `pular:` em `d.marcas`). `abrirRecorrencia()`, `encerrarRec()` e `pularRec()` montam o bloco "Todo mês" da folha da categoria. `confirmarPrevisto()` e `lancarPrevisto()` lançam, no dia do vencimento, o `restante` de cada conta. O fechamento oferece `todas-auto`. O lote `nao-todas` grava, num `registrarLote` só, a marca `encerrada:` de cada pendência visível que não é de débito automático (as adiadas com Depois ficam de fora); o Desfazer apaga as marcas.
- No servidor, `validarRec_`, `salvarRec_` e `apagarRec_` validam e aplicam as operações. `apagarCat_` apaga também as recorrências da categoria e as marcas `pular:` delas.

**Parcelas.** `dividirParcelas(totalCent, n)` devolve `n` inteiros (2 a 48) que somam `totalCent`; a sobra do arredondamento vai para a primeira. `planoParcelas()` monta a prévia e as operações. Cada parcela é um `lanc` comum, com id `p{10 base36}-{kk}` (o mesmo prefixo liga as irmãs, mesmo entre anos) e descrição "base (k/n)". Como o id passa por `RE_ID`, o servidor não conhece o conceito: não há coluna nem aba. `registrarLote()` grava todas com um só Desfazer. `lerVezes()` e `pareceVezes()` reconhecem "1200x10". `proximasParcelas(id)` alimenta "Só nesta" e "Nesta e nas próximas". `copiarLancamento()` serve a Duplicar e a Repetir no próximo mês.

No celular (`abrirNovo()` com ponteiro grosso), o painel Parcelar nasce dentro de `.nv-teclado-area` e a folha ganha `parcelando`: o teclado de dígitos sai e o painel ocupa o lugar, sem rolagem interna. **Em quantas vezes** é um `select` de 2 a 48, então o teclado do sistema não abre. Em `max-height: 700px` o `.folha-corpo` (descrição) some enquanto parcela; em `max-height: 560px`, as categorias também. No computador, o campo de digitar e o painel dentro do corpo continuam iguais.

**Descrição no celular.** Tocar em `#nv-desc` põe a folha em `descrevendo`: o `textarea` sobe para o topo do corpo, `.nv-teclado-area`, `.nv-cats-area` e `.nv-opcoes` saem, e o valor fica compacto com a categoria e a data em `#nv-resumo`. A classe é ligada no clique, não no `pointerdown`, e o `focus` agenda a mesma entrada: mudar o layout antes do clique moveria o campo para fora do dedo e o clique cairia no véu. `Enter`, o check (`[data-f="desc-pronto"]`) ou `Escape` saem sem gravar; o valor e o texto ficam. Em `descrevendo`, `--vvh` e `--kb` vêm de `window.visualViewport` e mantêm a folha acima do teclado do sistema; sem a API valem `innerHeight` e zero. O véu ignora um clique até 400 ms depois de um toque na folha, para a mudança de altura não fechar a folha. No computador, `#nv-desc` continua `INPUT` e `Enter` continua salvando.

**Folhas que rolam.** Nos painéis com corpo rolável (`.folha-corpo`), os blocos mantêm a altura natural (`flex-shrink: 0`), então a folha rola em vez de comprimir um bloco. Na categoria, `#fc-lista` mostra todos os lançamentos do mês; sem a regra, a lista encolhia e cortava os últimos.

**Transporte de sobra.** `levarSobra()` e `planoSobra()`, no fechamento. A categoria da sobra é uma categoria de renda técnica ("Sobra do mês anterior") guardada em `config.categoriaSobra`. O lançamento tem id determinístico `sAAAAMM` (do mês de origem), cai no dia 1 do mês seguinte, e fechar de novo atualiza o mesmo id. `salvarCat_` recusa tirá-la de renda, e `apagarCat_` recusa apagá-la. Em `contasDoMes`, `p.sid` separa o valor transportado: a saída ganha `transporte` e `resultado = sobraRealizada − transporte`. O disponível e a sobra do mês incluem o transporte, porque o dinheiro veio junto. Os totais do ano (gráfico, rodapé da Planilha, CSV da tabela), a média, o melhor e o pior mês, `sugestaoMeta()` e `media3()` usam `resultado` e `rendaReal − transporte`.

## Cartões de crédito (3.2.0)

A aba opcional `cartoes` (`id | nome | fechamento | vencimento | limite | ativo`) nasce na primeira gravação de um cartão. Nenhuma aba existente ganha coluna (R-004).

- **Operações.** `{t:'cartao', c:{…}}` insere ou substitui pelo `id` (`salvarCartao_`, com `validarCartao_`). `{t:'cartao-', id}` apaga (`apagarCartao_`), e só sem lançamentos: com lançamentos, o servidor recusa, e a tela oferece **Arquivar**, que só põe `ativo` em 0. Validação: id no padrão `^k[a-z0-9]{10}$`; nome obrigatório, até 60 caracteres; fechamento e vencimento de 1 a 31; limite vazio ou entre zero e 1e10, sem zero; `ativo` 1 ou 0.
- **Id de lançamento.** O lançamento do cartão tem id `k<cartao>_<id>` (`idNoCartao`); `cartaoDoId` lê o prefixo. Não há coluna nova para ligar o lançamento ao cartão: o `RE_ID` já aceita o `_`, então `validarLanc_` não muda. As parcelas seguem o mesmo prefixo (`ehIdParcela`).
- **Mês de pagamento.** `mesDaFatura(cartao, ano, mes, dia)` devolve o mês em que a compra é paga. Compra até o dia do fechamento (`dia <= fechamento`) entra na fatura que fecha naquele mês; depois, na seguinte. Se o vencimento é maior que o fechamento, a fatura é paga no mês do fechamento; se não, no mês seguinte. `diaDoVencimento` limita o dia ao último dia do mês.
- **Regime de caixa.** O lançamento é um lançamento comum, com categoria, no mês de pagamento e no dia do vencimento (R-010). `contasDoMes`, `planoExp` e `resultado` não mudam. A fatura é só agrupamento (`lancamentosDoCartao`, `blocoFaturas`, `abrirFatura`): o total aparece na folha e nunca entra em soma. A data real da compra não é guardada, suposição aberta em `spec/estado.md`.
- **Limite.** `limiteUsado(dados, cartao, ref)` soma as compras do cartão do mês de referência em diante (faturas por pagar e parcelas futuras), com o mês de referência inteiro. Sem limite, a conta não se aplica. Não há pagamento de fatura modelado.
- Importar extrato não escolhe cartão, e recorrência não é de cartão.

## Diagnósticos (3.2.0)

- `S.recusadas` guarda as 20 últimas operações recusadas desta sessão, só na memória: nada vai para `localStorage`.
- `S.duracaoEnvio` e `S.operacoesUltimoEnvio` medem o último envio ao `sincronizar`. A folha mostra "Duração do último envio".
- `sinaisDaPlanilha(dados, ref, pendenciasDoMes)` é domínio puro: conta lançamentos sem descrição e meses com plano, e recebe a contagem de pendências por parâmetro.
- `dadosDiagnostico()` monta os números que a folha mostra e que **Copiar diagnóstico** leva. O texto copiado tem só contagens e datas (R-005): nunca nome, descrição ou valor.

## Impressão (3.2.0)

`@media print` em `src/Estilos.html` deixa o Mês em cores claras e esconde a navegação, os avisos, a folha e os botões (`.mes .acoes`, `.mes .botao`, `.mes .icone`, `.mes-cab .segmentado`). O botão **Imprimir este mês** (ação `imprimir`) chama `window.print()` e só aparece no Acompanhar. Não há tela nova nem PDF próprio.

## Importar extrato

Folha `abrirImportarExtrato()`, aberta em Ajustes e no Extrato. O arquivo nunca sai do navegador. Limites: 2 MB (`LIMITE_EXTRATO`) e 2.000 linhas (`MAX_LINHAS_EXTRATO`). A decodificação usa `decodificarTexto()`: UTF-8 estrito e, se falhar, windows-1252 (também quando o OFX declara `CHARSET:1252`).

- **Leitura:** `lerOFX()` (SGML e XML), `lerCSV()` (separador `;`, `,` ou tabulação detectado pela consistência das colunas, aspas e BOM), `adivinharColunasCSV()` e `extratoDeCSV()`. `lerDataBr()` e `lerValorBr()` leem os formatos brasileiros e os de fora ("1.234,56", "1,234.56", "(1.234,56)", sufixo D/C).
- **Sinal:** no extrato, débito é negativo. `valorDoExtrato()` grava gasto positivo para débito e estorno para crédito em categoria de gasto; em renda, o sinal fica. `inverterSinal()` serve à opção "Fatura de cartão".
- **Duplicados sem coluna nova.** O id do lançamento é `x` + dois `hash53` (cyrb53, base36) da conta e da chave: `idImportado(conta, chave)`. A chave é o `FITID`, quando existe; senão, `AAAA-MM-DD|centavos|descNormalizada|ocorrencia`, em que `ocorrencia` conta as linhas iguais do próprio arquivo. `classificarExtrato()` devolve a situação: `nova`, `ja-importada` (já existe o id), `duplicada-arquivo`, `possivel-duplicada` (mesma data, valor e descrição de um lançamento existente, contando ocorrências; vem desmarcada) ou `invalida`. `sugerirCategoria()` usa o histórico.
- **Gravação:** uma operação `lanc` por linha, em lotes pela fila normal (`registrarLote()`), com um só Desfazer. Descrição com `esc` na tela; o servidor já protege fórmulas. Linha em mês fechado chama `atualizarFechamento`.

## CSV

`exportarCSV()` escreve com `;`, BOM e vírgula decimal. `textoCSV()` protege texto que começa com `=`, `+`, `-` ou `@`. `linhasTabelaAno(ano)` monta a tabela (categorias × meses, com saídas, renda e sobra sem o transporte). Os botões são "CSV dos lançamentos" e "CSV da tabela de {ano}".

## Navegação e links

- **Mês:** `irParaMes(ano, mes)` troca o mês, reescreve o endereço com `hist.replace` e renderiza. Por isso, andar de mês não cria entradas no histórico. As setas usam `mudarMes(±1)`. `abrirSeletorMes()` é a folha **Escolher mês**: setas de ano, grade de 12 meses (`data-f="mes"`), **Hoje** e **Copiar link deste mês**, que aparece quando há `S.dados.urlApp`.
- **Endereço:** `parametros(estado)` monta `{ tela, ano, mes }`. Com `google.script.history`, dentro do Apps Script, `push` e `replace` usam essa API. Fora dele, usam `history.pushState` e `history.replaceState` com `?tela=…&ano=…&mes=…`. `irPara(tela)` faz `hist.push`, que cria uma entrada; `irParaMes` faz `hist.replace`.
- **Atalhos de entrada:** `lerAtalhosDaUrl()` aplica `ano` (1900 a 2200), `mes` (1 a 12), `tela` (uma das chaves de `TELAS`) e `novo` (abre `abrirNovo` com a categoria, se ela existir). No Apps Script, os parâmetros vêm de `google.script.url.getLocation`. Na página comum, vêm de `BUSCA_INICIAL`, capturada quando o script carrega. `iniciar()` chama `hist.replace` antes de carregar os dados, e esse replace reescreve `location.search`. Por isso a busca é guardada antes.

## Modo exemplo

`entrarExemplo()` troca `S.dados` por `gerarDadosExemplo(h)`: um controle fictício de 12 meses até o mês atual, com as categorias do modelo Essencial. O gerador usa uma sequência pseudoaleatória com semente fixa, então os valores são sempre os mesmos. A planilha real fica em `S.exemplo.real`. `planilha`, `urlApp`, `versaoApp` e `scriptId` são copiados para o exemplo, para os links continuarem funcionando.

Com `S.exemplo` definido:

- `registrar()` aplica a operação só na memória e não a põe em `S.fila`.
- `persistirFila()`, `salvarCache()` e `LS.gravar()` não gravam nada. O cache e o localStorage ficam como estavam.
- `enviar()` não faz nada, e `verificarAtualizacao()` sai cedo.
- A importação é recusada, com o aviso para usar **Começar do zero**.
- A faixa `#faixa-exemplo`, no topo da coluna, mostra o aviso e o botão `sair-exemplo`.

`sairExemplo()` fecha as folhas abertas, restaura `S.dados` com a planilha real e volta às boas-vindas. Se houver operações na fila, elas são enviadas.

## Fonte e cores

- **Fonte:** a DM Sans (SIL Open Font License 1.1) está embutida no início de `src/Estilos.html`, num `@font-face` com `src` em `data:font/woff2;base64`. Cobre os pesos 400 a 700, usa `font-display: swap` e tem `unicode-range` no subconjunto latino. As barras `/` do base64 estão escapadas como `\/`, que o CSS lê como `/`. A licença fica em `docs/fontes/DM-Sans-OFL.txt`. A variável `--fonte` usa a DM Sans e, de reserva, a fonte do sistema. O app não consulta o Google Fonts. Os tamanhos de texto usam `rem`, então acompanham a fonte padrão do navegador.
- **Ícones das categorias:** `mono(c)` em `src/Componentes.html` desenha o avatar da categoria. O ícone vem de `PALAVRAS_ICONE` (palavra-chave no nome: mercado, luz, saúde, lazer, combustível, casa, telefone, educação, guardar), com a inicial como reserva, sempre `aria-hidden`; o nome acessível vem do texto da linha.
- **Data relativa nas linhas de lançamento (3.12.0):** `linhaLanc(l, ano, mapa, opc)` abre o subtítulo com "Hoje", "Ontem" ou "dia N" quando o lançamento tem dia, comparando com `hoje()` no mês da tela; com `opc.dia` a folha mantém o formato "dia N". Lançamento sem dia e sem descrição continua "sem dia definido".
- **Cores das categorias:** `corCat(id)` devolve um índice de 0 a 7, que vira a classe `.cor-N` em `Estilos.html`, com variantes para o modo escuro. As categorias que não são de renda seguem a ordem da lista (`i % 8`). As de renda começam no índice 3. Um id fora da lista cai num índice pelo nome (`corDe(id) % 8`). O mapa fica no cache de `M()`, que é zerado quando `S.versao` ou o dia muda. Verde, âmbar e vermelho ficam só para situação.
- **Cor do app (3.10.0):** preferência da instalação, guardada na chave `cor` da aba `config` (`azul`, `verde`, `dourado`, `laranja`, `rosa`; padrão azul). O cliente aplica `data-cor` no `<html>`: a `config` manda, a URL `?cor=` só vale no primeiro acesso (quando a config ainda não tem cor) e é gravada ao concluir ou pular o primeiro acesso. As paletas ficam em `Estilos.html` em `:root[data-cor="<id>"]`, no escuro pela mídia e no escuro explícito, com tokens de marca (`--acento`, `--marca-2`, `--marca-3`, `--heroi-*`); o azul usa os tokens padrão. O `doGet(e)` lê a `config` sem criar aba (`corSalva_`) e serve `icone-<cor>-192.png` (o azul continua `icone-192.png`); se a leitura falhar, cai para o `?cor=` e depois para o azul. No Android o favicon vira o ícone do atalho; no iPhone o Safari não usa esse ícone. A troca em Ajustes avisa sobre o atalho só no modo celular (até 1023,98 px).

## Segurança

- `@OnlyCurrentDoc`: o script só enxerga a planilha onde está instalado.
- Sem `ALLOWALL`: outros sites não conseguem embutir o app.
- Validação no servidor: ids no padrão `[A-Za-z0-9_-]`, mês 1–12, dia válido para o mês (`diasNoMes_()` recusa 31/02, por exemplo), valor finito e diferente de zero, categoria existente, troca de grupo recusada quando a categoria tem lançamentos e muda entre renda e gasto (`salvarCat_`), lote de até 500 operações; recorrência com valor, dia, `inicio` e `fim` válidos e categoria existente; categoria da sobra sempre de renda.
- Texto que começa com `=`, `+`, `-` ou `@` recebe um apóstrofo antes de ir para a planilha, para não virar fórmula.
- No navegador, todo texto vindo dos dados é escapado antes de entrar no HTML.
- A consulta de versão é feita pelo navegador (leitura pública, sem dados da planilha); o GitHub vê o IP. O instalador é opcional e tem escopos próprios, descritos em [SEGURANCA.md](SEGURANCA.md).

## Testes

- `testes/gas-mock.mjs` imita `SpreadsheetApp`, `LockService` e `HtmlService`, inclusive o que a planilha faz com texto que parece número ou fórmula. Os arquivos do servidor rodam dentro do Node na ordem `Codigo`, `Dados`, `Operacoes`, `Cadastros`, `Utilidades`.
- `testes/servidor.test.mjs` cobre leitura do formato da v1, operações, dois aparelhos, recusas, fórmulas, importação (inclusive o tema, as marcas e as recorrências), data inválida, `onEdit` a página, as marcas `encerrada:`, `pular:` e os fechamentos `fechado:` na `config`, a aba `recorrencias` (que não é criada ao ler e nasce na primeira gravação), `categoriaSobra` e a compatibilidade com o `Codigo.gs` da versão anterior. Da 3.2.0, cobre a aba `cartoes`, as operações `cartao` e `cartao-` e a recusa de apagar cartão com lançamentos. Da 3.8.0, cobre a aba `caixinha` (opcional, criada na primeira gravação), as operações `caixinha`/`caixinha-`, o saldo não negativo e a importação do backup 4, inclusive o backup antigo sem o campo.
- `testes/dominio.test.mjs` roda o trecho de `src/Dominio.html` (entre os marcadores `<dominio>`) num `vm`: as regras do disponível, de renda, Guardar, estornos e encerramento, a propriedade "nenhum gasto aumenta o disponível", centavos, pendências, o leitor de valores e a média das sugestões; da 3.1.0, as recorrências e o plano efetivo, os vencimentos, a divisão de parcelas, o transporte de sobra e a leitura de extrato (CSV, OFX, datas, valores, ids e duplicados); da 3.2.0, a fatura (`mesDaFatura`, vencimento, ids `k<cartao>_<id>`, total em centavos), o limite (`limiteUsado`) e os sinais de Diagnósticos (`sinaisDaPlanilha`); da 3.8.0, o saldo da caixinha e a prova de que ela não entra no índice do ano nem nos cálculos do mês.
- `testes/e2e.mjs` abre o app de verdade num Chrome sem janela, ligado ao servidor de verdade. A data é fixa (18/11/2026) para os testes não dependerem do dia. Cobre lançar, editar, apagar e desfazer, dois aparelhos, queda de conexão com recarga, plano, planilha, primeiro acesso, disponível para gastar, meta de economia, cobertura do plano, foco do teclado, transbordo no celular e o aviso de versão nova com a folha de atualização assistida (GitHub simulado). Cobre também os recursos da 2.8.0 (quitar, encerrar no mês, não vem mais, estorno, lançamento rápido em outro mês, `1200x10`, valor fora do normal, aviso único) e da 2.8.1 (avisos fora da folha, repetir até dezembro com confirmação, proteção de grupo e de Guardar, importação com prévia, Desfazer em pilha e acessibilidade). Os cenários da 3.1.0 cobrem recorrências e vencimentos, parcelas, duplicar e repetir, transporte de sobra, importação de extrato (CSV e OFX) e o backup com CSVs.
- Para rodar o e2e é preciso o `puppeteer` (`npm i -D puppeteer`, ou `PUPPETEER_MODULE` com o caminho do módulo) e um Chrome, indicado por `CHROME_PATH`. `node testes/e2e.mjs` roda os cenários; `--prints` também regrava os prints de `docs/img/`; `E2E_SO="3.1.0"` roda só os cenários com esse texto no nome.
- Os cenários da 3.8.0 cobrem a caixinha no fechamento, guardar de fora, o resgate com a divisão, o mês e o ano, o mês fechado, a virada do ano, o Extrato somente leitura, editar, apagar e Desfazer, o cartão do Início e o destino no mês fechado, em PC e em 390 px. Os cenários da 3.2.0 cobrem o cartão e a fatura (inclusive em 320 px), a compra no cartão, a importação e o backup com cartões, Diagnósticos, a impressão do Mês, o Novo lançamento no celular, a recorrência com fim, o teclado sem mouse e a acessibilidade.
- **Acessibilidade (3.2.0).** O cenário de axe usa o `axe-core` por `AXE_PATH` (caminho do `axe.min.js`, relativo à pasta atual ou à raiz) ou por `import('axe-core')`. O projeto não tem essa dependência; para rodar localmente, `npm i --no-save --no-package-lock axe-core` e depois `AXE_PATH=node_modules/axe-core/axe.min.js`. Sem axe, o cenário pula com aviso. Com `E2E_EXIGE_AXE=1`, a falta do axe reprova, e qualquer violação `critical` ou `serious` também reprova. As mesmas telas passam em 200% de zoom (640 px, com `deviceScaleFactor` 2) e no limite de reflow de 320 px, medindo rolagem lateral e texto cortado. O teclado sem mouse é testado no PC.
- `node testes/e2e.mjs --capturas` grava PNG em `testes/saida/capturas` (320, 390 e 1440 px, claro e escuro), pasta fora do git. Exemplo com o Chrome do sistema: `CHROME_PATH=/usr/bin/google-chrome AXE_PATH=node_modules/axe-core/axe.min.js E2E_EXIGE_AXE=1 node testes/e2e.mjs --capturas`.
- `testes/htmlservice.test.mjs` confere que nenhum `<script>` servido pelo HtmlService tem `//` ou `/*` fora de comentário, e que as origens externas do app são as fixadas em [SEGURANCA.md](SEGURANCA.md).
- `testes/versao.test.mjs` confere o `versao.json` contra o `package.json`, o `VERSAO_APP`, o changelog e os hashes dos arquivos.
- `testes/instalador.test.mjs` roda o `instalador/Codigo.gs` num `vm` com as APIs do Google e do GitHub simuladas: canal, hashes, instalação e atualização (cópia de segurança, arquivo `Código` removido, extras mantidos, só a implantação pedida).
- `npm run versao -- --conferir` falha se o `versao.json` estiver desatualizado.
