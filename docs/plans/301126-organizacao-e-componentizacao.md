# Organização, componentização e clean code sem mudança de comportamento

## Resumo

Separar o servidor em cinco arquivos e o front em doze, mantendo nomes públicos, HTML, CSS e
regras intactos. As fases 1 a 5 são movimento puro de código, com teste de domínio, suíte do
servidor e e2e verdes em cada uma; a fase 6 é o clean code interno, opcional. Se o número de
arquivos pesar na instalação manual, o Mapa B reduz para onze arquivos de código sem mudar as
fronteiras lógicas.

## Problema

O app está fechado do ponto de vista de uso, mas o código cresceu sem fronteiras claras:

- `src/App.html` reúne domínio, ponte com o servidor, estado, operações, sincronização, cálculos,
  componentes, telas, folhas, importação, atualização e partida num único `<script>` de 5.164
  linhas, dividido em 12 seções apenas por comentários.
- `src/Codigo.gs` reúne página, API, leitura e gravação das abas, modelo, operações, validação,
  configuração e importação num único arquivo de 961 linhas.
- Qualquer função pode chamar qualquer outra; não existe contrato de dependência entre camadas.
- Funções longas como `abrirNovo()`, `abrirImportarExtrato()`, `abrirAtualizar()`,
  `abrirCategoria()` e `importar_()` misturam estado, HTML, eventos e regra no mesmo corpo.
- Testes e canal de versão estão presos aos nomes atuais dos arquivos.

O custo aparece em toda mudança: é preciso ler um bloco grande, separar mentalmente as camadas e
revisar um diff misturado. O risco de mexer numa regra sem perceber cresce junto.

**Premissa:** nenhuma mudança de layout, funcionalidade, texto de tela, regra de negócio ou
comportamento. Isto é refatoração de estrutura, não redesenho.

## Não objetivos

- Não trocar a arquitetura: continua Apps Script V8, `HtmlService`, JS vanilla e CSS único.
- Não introduzir framework, bundler, transpilador, TypeScript, módulos ES ou etapa de build.
- Não mudar HTML final, CSS, classes, ids, `data-*`, textos, ordem visual ou acessibilidade.
- Não renomear API pública do servidor, tipos de operação, abas, colunas, chaves de `config` ou
  chaves do `localStorage`.
- Não apagar código morto sem autorização explícita, conforme `spec/convencoes.md`.
- Não mexer nas regras invioláveis R-001 a R-010: operações, lock, `MAX_OPS`, formato de dados e
  cálculos continuam iguais.

## Dados disponíveis

### Tamanho e acoplamento atuais

| Arquivo | Tamanho | Papel hoje |
|---|---|---|
| `src/App.html` | 5.164 linhas, 1 `<script>` | Todo o front: domínio, estado, telas, folhas, ações |
| `src/Codigo.gs` | 961 linhas | Todo o servidor: página, API, dados, operações, importação |
| `src/Estilos.html` | 1.311 linhas | Todo o CSS, com tokens de cor e fonte embutida |
| `src/Index.html` | 36 linhas | Esqueleto; inclui `Estilos` e `App` |

### Seções de `src/App.html` e destino lógico

| Seção atual | Conteúdo | Destino lógico |
|---|---|---|
| 1. Utilidades e regras de cálculo | Formatação, parse de valor/data, cálculos puros, extrato | `Dominio` |
| 2. Ponte com o servidor | `PONTE`, `chamar()` | `Nucleo` |
| 3. Estado e armazenamento local | `S`, `LS`, categorias | `Nucleo` |
| 4. Operações — espelho do servidor | `aplicarOp()` e remoções | `Nucleo` |
| 5. Sincronização | Fila, envio, realinhamento, novidades | `Nucleo` |
| 6. Cálculos do app | `resumo()`, `celula()`, `estadoCategoria()`, médias | `Nucleo` |
| 7. Pedaços de HTML | Ícones, `mono()`, `barra()`, `linhaLanc()`, `linhaCat()` | `Componentes` |
| 8. Telas | Início, Mês, Planilha, Ajustes, Diagnósticos | `TelaInicio`, `TelaMes`, `TelaPlanilhaAjustes` |
| 9. Folhas | Infraestrutura, lançamento, categoria, recorrência, cartão, fechamento, importar, atualizar | `Folhas`, `FolhaLancamento`, `FolhaCategoria`, `FolhaMes`, `FolhaDados` |
| 10. Primeiro acesso | Boas-vindas, modelos, dados de exemplo | `TelaInicio` |
| 11. Ações, teclado e histórico | `ACOES`, `DIGITAR`, teclado, histórico | `App` |
| 12. Partida | `iniciar()`, carga, tema, listeners | `App` |

### Blocos de `src/Codigo.gs` e destino lógico

| Bloco atual | Funções principais | Destino |
|---|---|---|
| Página | `doGet()`, `incluir()` | `Codigo` |
| API | `carregar()`, `versaoServidor()`, `estado()`, `sincronizar()`, `onEdit()` | `Codigo` |
| Leitura/gravação das abas | `planilha_()`, `aba_()`, `linhas_()`, `dadosAba_()`, `escrever_()` | `Dados` |
| Modelo e cliente | `lerModelo_()`, `gravarModelo_()`, `paraCliente_()`, `idScript_()`, `urlApp_()` | `Dados` |
| Operações | `aplicarOp_()`, lançamentos, categorias, orçamento, config, marcas, fechamento | `Operacoes` |
| Recorrências e cartões | `validarRec_()`, `salvarRec_()`, `validarCartao_()`, `salvarCartao_()` | `Cadastros` |
| Importação | `importar_()` | `Cadastros` |
| Utilitários | `indice_()`, `ehRenda_()`, `diasNoMes_()`, `inteiro_()`, `arred_()`, `texto_()` | `Utilidades` |

### O que está preso ao nome do arquivo

| Ponto | Hoje | Passa a |
|---|---|---|
| Teste de domínio | `testes/dominio.test.mjs` lê `src/App.html` entre `<dominio>` e `</dominio>` | lê `src/Dominio.html` |
| Servidor no Node | `testes/gas-mock.mjs` carrega só `src/Codigo.gs` | carrega a lista de arquivos do servidor; `opcoes.codigo` continua para testes históricos |
| Canal de versão | `testes/gerar-versao.mjs` lista cinco arquivos | lista todos os arquivos de `src/` na ordem de carga |
| HtmlService | `testes/htmlservice.test.mjs` varre `PAGINAS` e `ARQUIVOS_DE_ORIGEM` fixos | inclui os módulos novos |
| Documentação | `docs/ARQUITETURA.md`, `INSTALAR.md`, `ATUALIZAR.md` citam `App.html` e `Codigo.gs` | citam os módulos e a ordem de inclusão |
| Instalador | `instalador/Codigo.gs` já lê a lista variável do `versao.json` | nada a mudar no código; só validar com manifesto maior |

## Arquitetura alvo

### Regras de fronteira

1. **Um arquivo, uma responsabilidade.** Nome em português, ASCII, sem acento, como os atuais.
2. **Servidor:** só `Codigo.gs` expõe funções ao front. Os demais arquivos contêm apenas funções
   privadas terminadas em `_`, sem `doGet()` nem API pública.
3. **Domínio puro:** `Dominio.html` não acessa DOM, `S`, `LS`, rede ou `google.script.run`. É o
   trecho entre os marcadores `<dominio>` e `</dominio>` e roda no Node.
4. **Dependência de dados em uma direção:**
   `Dominio` não conhece ninguém; `Nucleo` conhece `Dominio`; `Componentes` conhece os dois;
   telas e folhas conhecem os três; `App` conhece todos. Chamadas de ação entre camadas
   (`abrirFolha()`, `montarApp()`, `aviso()`) continuam por nome global, como hoje; o que não pode
   é uma camada de baixo carregar HTML, duplicar cálculo ou mutar estado que não é dela.
5. **Sem renomear símbolos.** As funções migram com o mesmo nome, os mesmos parâmetros e o mesmo
   corpo. O diff de cada fase deve ser um movimento, não uma reescrita.
6. **Inclusão explícita.** `Index.html` é o único ponto que chama `incluir()`; todos os módulos
   entram no fim do `<body>`, na mesma posição em que `App.html` entra hoje.
7. **Cada módulo é um `<script>` completo**, com `'use strict';` e sem HTML em volta. O `Index`
   apenas empilha os blocos na ordem certa.
8. **Sem include dentro de `App.html`:** `incluir()` usa `HtmlService.createHtmlOutputFromFile()`,
   que não avalia `<?!= ?>`. Include fora do `Index` não funciona.
9. **`App.html` continua sendo a porta de entrada do front** e o último script: ações, teclado,
   histórico e `iniciar()`. Isso preserva o teste de HtmlService que exige `function iniciar()`.

### Regras de clean code

Valem para o código que muda de lugar e para as extrações da fase 6:

- **Uma função, um nível de abstração.** Função de tela monta HTML e liga eventos; não calcula
  disponível. Função de cálculo devolve número; não escreve no DOM.
- **Corpo curto.** Acima de 60 linhas é sinal de extração. Exceção documentada para funções que
  são só uma sequência de HTML, e mesmo assim com as partes nomeadas.
- **Saída cedo.** `if` de guarda no topo; evitar aninhamento de três níveis e ternário dentro de
  template de HTML quando um helper nomeado resolve.
- **Nada de número solto com significado.** Lote de envio, atrasos de retentativa, pilha de
  desfazer, intervalo de novidades e janela de média viram constantes nomeadas.
- **Reuso antes de criar.** Formatação de moeda/data, validação de id, leitura de config e
  aplicação de operação continuam com um dono só, como manda `spec/convencoes.md`.
- **Efeito colateral na borda.** `Dominio` é puro; `Nucleo` concentra estado e fila; tela e folha
  orquestram. Nada de `localStorage` ou `google.script.run` no meio de cálculo.
- **Comentário só para o porquê.** Regra de negócio e decisão não óbvia ficam; o óbvio sai. Texto
  longo que explica arquitetura vai para `docs/ARQUITETURA.md`.
- **Nome em português claro.** Verbo para ação (`salvarLancamento`), substantivo para dado
  (`categoriaSobra`), privado do servidor com `_` no fim.
- **Sem checagem defensiva sem consumidor.** Antes de acrescentar guarda, provar que o caminho
  existe e que a negação pode acontecer; senão, documentar a garantia.

### Módulos do servidor

| Arquivo novo | Responsabilidade | Símbolos que passam a morar nele |
|---|---|---|
| `Codigo.gs` | Constantes, página e API pública | `VERSAO_APP`, `CABECALHOS`, `GRUPOS`, `TEMAS`, `RE_ID`, `MAX_OPS`, `doGet()`, `incluir()`, `carregar()`, `versaoServidor()`, `estado()`, `sincronizar()`, `onEdit()` |
| `Dados.gs` | Abas, modelo e conversão para o cliente | `planilha_()`, `aba_()`, `linhas_()`, `linhasOpcionais_()`, `dadosAba_()`, `escrever_()`, `lerConfig_()`, `escreverConfig_()`, `lerModelo_()`, `flagLida_()`, `gravarModelo_()`, `idScript_()`, `urlApp_()`, `paraCliente_()` |
| `Operacoes.gs` | Aplicação e gravação de operações | `aplicarOp_()`, `validarLanc_()`, `mapaIds_()`, `salvarLanc_()`, `apagarLanc_()`, `validarCat_()`, `salvarCat_()`, `apagarCat_()`, `salvarOrc_()`, marcas, `fechado:`, `salvarCfg_()` |
| `Cadastros.gs` | Recorrências, cartões e importação | `validarRec_()`, `salvarRec_()`, `apagarRec_()`, `ehPular_()`, `lerPular_()`, `marcas_()`, `apagarPulares_()`, `validarCartao_()`, `salvarCartao_()`, `apagarCartao_()`, `importar_()` |
| `Utilidades.gs` | Helpers sem estado | `indice_()`, `ehRenda_()`, `diasNoMes_()`, `inteiro_()`, `arred_()`, `texto_()`, `celulaTexto_()`, `num_()` |

### Módulos lógicos do front

| Módulo lógico | Responsabilidade | Símbolos principais |
|---|---|---|
| `Dominio` | Regras puras e formatação | `paraNumero()`, `contasDoMes()`, `recorrenciasDoMes()`, `resumo()`-helpers, `lerCSV()`, `lerOFX()`, `mesDaFatura()`, `limiteUsado()`, `slug()` |
| `Nucleo` | Ponte, estado, operações, fila e cálculos do app | `chamar()`, `S`, `LS`, `aplicarOp()`, `registrar()`, `enviar()`, `M()`, `resumo()`, `celula()`, `interpretarLinha()`, `idUnico()`, `situacaoRecs()`, `cartoes()`, `nomeDoCartao()` |
| `Componentes` | Peças visuais reutilizáveis e avisos | `ICONES`, `ic()`, `mono()`, `barra()`, `linhaLanc()`, `linhaCat()`, `vazio()`, `aviso()` |
| `Folhas` | Infraestrutura comum das folhas | `pilha`, `atualizarVeu()`, `abrirFolha()`, `fecharFolha()`, `topoFolha()` |
| `TelaInicio` | Início e primeiro acesso | `telaInicio()`, `cartaoHeroi()`, `cartaoPagar()`, `cartaoPlanoMes()`, `mostrarBoasVindas()`, `gerarDadosExemplo()` |
| `TelaMes` | Mês, extrato e planejamento | `telaMes()`, `telaAcompanhar()`, `telaPlanejar()`, `renderExtrato()`, `kpisMes()`, `planejarSemPlano()` |
| `TelaPlanilhaAjustes` | Planilha, Ajustes, Diagnósticos e atualização | `telaPlanilha()`, `telaAjustes()`, `abrirDiagnosticos()`, `cartaoAtualizacoes()`, `abrirAtualizar()` |
| `FolhaLancamento` | Lançar, editar, duplicar e parcelar | `abrirNovo()`, `abrirEditar()`, `copiarLancamento()`, `proximasParcelas()` |
| `FolhaCategoria` | Categoria, recorrência, cartão, ordenação e exclusão | `abrirCategoria()`, `abrirRecorrencia()`, `abrirCadastroCartao()`, `abrirFatura()`, `abrirFolhaCategoria()`, `moverCategoria()`, `trocarGrupoCategoria()`, `apagarCategoria()` |
| `FolhaMes` | Detalhe da categoria, fechamento, sobra e reserva | `abrirFechamento()`, `levarSobra()`, `encerrarCategoria()`, `abrirDetalheReserva()`, `abrirComoFunciona()` |
| `FolhaDados` | Importar e exportar | `abrirImportar()`, `abrirImportarExtrato()`, `exportarJSON()`, `exportarCSV()` |
| `App` | Casca, navegação, ações, teclado, histórico e partida | `TELAS`, `render()`, `ACOES`, `DIGITAR`, `irPara()`, `lancarRapido()`, `iniciar()` |

As funções de ação que hoje moram na seção 11 seguem o fluxo dono, não o arquivo antigo: ordenação,
arraste, grupo e exclusão de categoria vão para `FolhaCategoria`; planejamento e guardar vão para
`TelaMes`; seletor de mês, teclado, histórico e partida ficam em `App`.

### Layout físico recomendado

O desenho lógico acima cabe em dois empacotamentos. A fronteira lógica é a mesma; muda só o
número de arquivos no editor e no guia de instalação manual.

**Mapa A, recomendado: 17 arquivos de código (5 servidor + 12 front).**

| Ordem | Arquivo | Módulos lógicos |
|---|---|---|
| 1 | `src/Codigo.gs` | API e página |
| 2 | `src/Dados.gs` | dados e modelo |
| 3 | `src/Operacoes.gs` | operações |
| 4 | `src/Cadastros.gs` | recorrências, cartões, importação |
| 5 | `src/Utilidades.gs` | helpers |
| 6 | `src/Dominio.html` | domínio puro |
| 7 | `src/Nucleo.html` | ponte, estado, operações, sincronização, cálculos |
| 8 | `src/Componentes.html` | ícones, peças de HTML, avisos |
| 9 | `src/Folhas.html` | infraestrutura comum das folhas |
| 10 | `src/TelaInicio.html` | Início e primeiro acesso |
| 11 | `src/TelaMes.html` | Mês, extrato, planejar |
| 12 | `src/TelaPlanilhaAjustes.html` | Planilha, Ajustes, Diagnósticos, atualização |
| 13 | `src/FolhaLancamento.html` | lançar e editar |
| 14 | `src/FolhaCategoria.html` | categoria, recorrência e cartão |
| 15 | `src/FolhaMes.html` | detalhe, fechamento, sobra, reserva |
| 16 | `src/FolhaDados.html` | importar e exportar |
| 17 | `src/App.html` | casca, ações, teclado, histórico e partida |

`src/Index.html`, `src/Estilos.html` e `src/appsscript.json` continuam existindo; o total no
editor passa de 5 para 20 arquivos.

**Mapa B, enxuto: 11 arquivos de código (5 servidor + 6 front).** Junta `TelaInicio`,
`TelaMes` e `TelaPlanilhaAjustes` em `Telas.html`; e `Folhas`, `FolhaLancamento`,
`FolhaCategoria`, `FolhaMes` e `FolhaDados` em `Folhas.html`. Preserva a fronteira lógica, mas
cria dois arquivos de aproximadamente 2 mil linhas. Serve só se o custo da instalação manual for
inegociável.

**Recomendação:** Mapa A. O instalador já é o caminho principal e lê a lista variável do
`versao.json`; a instalação manual passa a listar mais arquivos, mas cada um é curto e copiável.
O checkpoint da fase 4 permite migrar para o Mapa B sem mudar nenhuma fronteira lógica.

### Ordem de inclusão no `Index.html`

```text
Estilos                     (head)
Dominio
Nucleo
Componentes
Folhas
TelaInicio
TelaMes
TelaPlanilhaAjustes
FolhaLancamento
FolhaCategoria
FolhaMes
FolhaDados
App                         (último; chama iniciar())
```

Todos entram no fim do `<body>`, exatamente onde `App.html` entra hoje. A ordem respeita as
inicializações de topo: `S` usa `hoje()` de `Dominio`; `LS` usa `S`; `TELAS`, `ACOES` e `DIGITAR`
ficam em `App`, depois de tudo. Nenhum módulo novo tem inicialização de topo que dependa de outro
módulo carregado depois.

### Contratos congelados

Nada abaixo muda de nome, formato ou semântica durante a refatoração:

- **Servidor:** `doGet`, `incluir`, `carregar`, `versaoServidor`, `estado`, `sincronizar`,
  `onEdit`; tipos `lanc`, `lanc-`, `cat`, `cat-`, `rec`, `rec-`, `cartao`, `cartao-`, `orc`, `cfg`,
  `importar`; abas `lancamentos`, `categorias`, `orcamento`, `config`, `recorrencias`, `cartoes`;
  chaves `revisao`, `atualizadoEm`, `categoriaGuardar`, `categoriaSobra`, `encerrada:`, `pular:`,
  `fechado:`; `VERSAO_APP` no formato `X.Y.Z`.
- **Front:** nomes usados em `google.script.run`; `data-acao`, `data-f`, `data-foco`, `data-cat`,
  `data-ano`, `data-mes`, `data-i`, `data-b`, `data-digitar`; ids e classes usados por `$` e pelo
  CSS; chaves `bf:<escopo>:<nome>`; parâmetros `tela`, `ano`, `mes`, `novo`; formato do
  `versao.json`.
- **Testes e canal:** marcadores `<dominio>`/`</dominio>`; `function iniciar()` em `src/App.html`;
  lista de arquivos do `versao.json` na ordem de carga; SHA-256 de cada arquivo.

## Plano de execução

Cada fase termina com o app funcionando, suíte verde e um release próprio. As fases 1 a 5 são
movimento de código; as fases 6 e 7 são opcionais e só entram depois de aprovação.

### Fase 0 — Linha de base

- Rodar `npm test`, `npm run test:e2e` e `sh spec/_fontes/verificar-entrega.sh` e registrar o
  resultado verde antes de tocar em qualquer arquivo.
- Gerar uma captura de referência com `npm run prints` para comparação visual manual depois das
  fases 4 e 5.
- Não muda `src/`; não gera release.

### Fase 1 — Servidor em módulos

- Criar `Dados.gs`, `Operacoes.gs`, `Cadastros.gs` e `Utilidades.gs`; mover os blocos da tabela
  acima, com o corpo das funções idêntico.
- `Codigo.gs` fica só com constantes, `doGet()`, `incluir()` e a API pública.
- `testes/gas-mock.mjs` passa a concatenar a lista de arquivos do servidor; `opcoes.codigo`
  continua com prioridade para os testes históricos que rodam uma versão antiga inteira.
- `testes/gerar-versao.mjs`, `versao.json`, `docs/ARQUITETURA.md` (`cobre:` e tabela de arquivos),
  `docs/INSTALAR.md` e `docs/ATUALIZAR.md` passam a listar os arquivos novos.
- Prova: `npm test`, `npm run test:e2e` e o portão de entrega verdes; a API pública e o formato
  dos dados não mudaram.

### Fase 2 — Domínio e componentes de base

- Criar `Dominio.html` com o trecho puro entre `<dominio>` e `</dominio>`; tirar dali `$`, `$$`,
  `mascararValor()`, `hora()` e `sleep()`, que são de interface.
- Criar `Componentes.html` com esses helpers de DOM, os ícones, as peças de HTML e os avisos.
- `Index.html` passa a incluir `Dominio`, `Componentes` e `App`, no fim do `<body>`.
- `testes/dominio.test.mjs` passa a ler `src/Dominio.html`; `testes/htmlservice.test.mjs` inclui
  os arquivos novos em `PAGINAS` e `ARQUIVOS_DE_ORIGEM`.
- Prova: testes de domínio iguais aos de antes, `npm run test:e2e` verde, app abre e nenhuma
  string de HTML mudou.

### Fase 3 — Núcleo do front

- Criar `Nucleo.html` com a ponte (`chamar()`), o estado (`S`, `LS`, `ESCOPO`), as categorias, o
  espelho de operações (`aplicarOp()`), a fila (`registrar()`, `enviar()`, `verificarNovidades()`)
  e os cálculos do app (`M()`, `resumo()`, `celula()`, `media3()`, `estadoCategoria()`).
- `App.html` continua com telas, folhas, ações e partida nesta fase.
- Prova: fluxos de sincronização, fila offline, realinhamento e os cálculos continuam iguais;
  `npm test` e `npm run test:e2e` verdes.

### Fase 4 — Telas e primeiro acesso (checkpoint A/B)

- Criar `TelaInicio.html` (Início e primeiro acesso), `TelaMes.html` (Mês, extrato, planejar) e
  `TelaPlanilhaAjustes.html` (Planilha, Ajustes, Diagnósticos e atualização).
- Mover as funções que devolvem HTML sem tocar nas strings; nenhum `data-*`, classe ou id muda.
- Checkpoint: manter os três arquivos (Mapa A) ou agrupar em `Telas.html` (Mapa B). A decisão não
  altera as fronteiras lógicas nem as provas.
- Prova: `npm run test:e2e` completo, capturas comparadas com a fase 0, `npm test` e portão.

### Fase 5 — Folhas, dados e partida

- Criar `Folhas.html` (pilha, véu, abrir/fechar, `topoFolha()`), `FolhaLancamento.html`,
  `FolhaCategoria.html`, `FolhaMes.html` e `FolhaDados.html`.
- `App.html` fica com a casca (`TELAS`, `render()`, `renderLateral()`, `renderTopo()`,
  `renderInferior()`, `renderSinc()`), as ações (`ACOES`, `DIGITAR`), o teclado, o histórico e a
  partida (`iniciar()`, `carregarDoServidor()`, listeners).
- Prova: todos os fluxos de folha do e2e (lançar, editar, categoria, recorrência, cartão, fechar
  mês, importar, exportar, atualizar, primeiro acesso), `npm test` e portão verdes.
- Resultado esperado: `src/App.html` abaixo de 800 linhas, `src/Codigo.gs` abaixo de 250 linhas,
  nenhum módulo acima de 900 linhas.

### Fase 6 — Clean code dentro dos módulos (opcional)

Só depois das fases 1 a 5 verdes. Cada extração é um commit pequeno, com teste antes e depois.

- Quebrar `abrirNovo()`, `abrirImportarExtrato()`, `abrirAtualizar()`, `abrirCategoria()` e
  `abrirFechamento()` em funções de estado, HTML, ligação de eventos e confirmação.
- Trocar números soltos por constantes nomeadas: lote de envio, atrasos de retentativa, tamanho da
  pilha de desfazer, intervalo de novidades e média de meses.
- Reduzir ramos repetidos em `notaCategoria()` e `linhaCat()` com predicados pequenos.
- No servidor, quebrar `importar_()` e `salvarCfg_()` por tipo de dado, mantendo o mesmo resumo e
  as mesmas recusas.
- Aplicar a regra de comentários de `spec/convencoes.md`: o texto longo que não decide nada sai do
  código e vai para `docs/ARQUITETURA.md`.
- Não apagar código morto; listar candidatos para autorização posterior.
- Prova: `npm test`, `npm run test:e2e` e portão verdes em cada extração.

### Fase 7 — Índice do CSS (opcional)

- Só acrescentar um índice comentado e marcadores de seção no topo de `src/Estilos.html`.
- Não mover regras, não reordenar seletores, não trocar valores: qualquer mudança de cascata pode
  alterar o layout.
- Se houver dúvida, pular esta fase.

### Releases

| Fase | Versão | Mudança visível ao usuário |
|---|---|---|
| 1 | 3.7.4 | Nenhuma |
| 2 | 3.7.5 | Nenhuma |
| 3 | 3.7.6 | Nenhuma |
| 4 | 3.7.7 | Nenhuma |
| 5 | 3.7.8 | Nenhuma |
| 6 | 3.7.9 ou próxima | Nenhuma |
| 7 | próxima | Nenhuma |

Cada fase segue o rito de `spec/convencoes-processo.md`: `package.json` e `VERSAO_APP` iguais,
seção no `CHANGELOG.md`, `npm run versao`, `npm test` verde, commit e push. A seção do changelog
leva um item em negrito curto, como **Organização interna do código, sem mudança de uso**, porque
o app abre a folha "O que mudou" quando a versão sobe. O item é informativo; nenhuma tela, texto
de fluxo ou regra muda. Se as fases forem executadas na mesma janela, dá para agrupar em um único
release e reduzir a folha a uma aparição.

## Rollback

Cada fase é um commit (ou uma série curta) com release próprio. Reverter é `git revert` da fase e
publicar a versão anterior; nenhum dado é migrado, porque abas, colunas e operações não mudam.

Os contratos congelados garantem compatibilidade nos dois sentidos: um cliente antigo fala com o
servidor novo e um cliente novo fala com o servidor antigo, desde que a fase revertida não tenha
introduzido contrato novo. As fases 6 e 7 são independentes e podem ser revertidas sozinhas.

## Riscos e mitigação

| Risco | Impacto | Mitigação |
|---|---|---|
| Ordem de carga errada muda `const`/funções globais | App não abre ou calcula errado | Ordem explícita no `Index`, teste de fumaça do HtmlService, e2e após cada fase |
| `google.script.run` indisponível no momento em que `PONTE` é avaliado | Falha total na ponte | Todos os includes ficam no fim do `<body>`, na mesma posição de `App.html` hoje; e2e cobre carga e sincronização |
| Comentário com `//` ou `/*` cortado pelo HtmlService nos arquivos novos | Script quebrado em produção | Incluir os arquivos novos em `PAGINAS` de `testes/htmlservice.test.mjs` |
| Instalador/atualizador não conhecer arquivo novo | Atualização incompleta | Arquivo novo entra no `versao.json`; manter os nomes de entrada atuais para não sobrar duplicata em instalações antigas; validar com `testes/instalador.test.mjs` |
| Teste de domínio ou de versão apontando para o arquivo antigo | Falso verde ou falha em série | Atualizar `dominio.test.mjs`, `gerar-versao.mjs` e `versao.json` na mesma fase |
| Diff grande esconder mudança de comportamento | Regressão silenciosa | Commits de movimento puro; revisão com `git diff --color-moved=blocks`; nenhuma string/CSS alterada |
| Documentação envelhecer | Instalação/atualização manuais erradas | Atualizar `docs/ARQUITETURA.md`, `INSTALAR.md` e `ATUALIZAR.md` na fase que cria os arquivos; `Doc-OK` só para movimento puro |
| Muitos arquivos no editor e no guia manual | Instalação manual mais longa | Mapa A recomendado; Mapa B no checkpoint da fase 4; instalador como caminho principal |
| `Estilos.html` grande continuar monolítico | Navegação de CSS ruim | Fase 7 só com índice; não dividir CSS nesta refatoração |

## Métricas de sucesso

- `src/App.html` termina abaixo de 800 linhas; `src/Codigo.gs`, abaixo de 250.
- Nenhum módulo novo acima de 900 linhas, exceto `Dominio.html` e `Estilos.html` por natureza.
- `npm test` e `npm run test:e2e` verdes em todas as fases; nenhuma captura visual alterada.
- `versao.json` lista todos os arquivos na ordem de carga e o instalador os reconhece.
- Nenhum símbolo público renomeado; nenhuma operação, chave de config ou `data-*` alterada.
- Depois da fase 6, nenhuma função acima de 60 linhas, salvo template de HTML puro com motivo
  escrito; nenhum número mágico nos fluxos de envio, retentativa, desfazer ou atualização.
- `docs/ARQUITETURA.md` descreve os módulos e a ordem de inclusão; `INSTALAR.md` e `ATUALIZAR.md`
  listam os arquivos que a pessoa precisa colar.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-017 | O Apps Script aceita vários `.gs` e `.html` no mesmo projeto, com escopo global compartilhado, sem etapa de build. | confirmada | Plataforma Apps Script e instalador, que já trabalha com lista variável de arquivos |
| ASM-018 | `incluir()` dentro de `App.html` não é avaliado; só o `Index.html` é template. | confirmada | `Codigo.gs::incluir()` usa `createHtmlOutputFromFile`; `testes/gas-mock.mjs::avaliarTemplate()` só expande o `Index` |
| ASM-019 | Vários `<script>` no fim do `<body>`, cada um com `'use strict'`, preservam a visibilidade de `const` e a ordem de execução atuais. | confirmada | Fase 2: `Dominio`, `Componentes` e `App` com `npm test` 205/205 e e2e 130/130 |
| ASM-020 | O instalador e o atualizador lidam com arquivos novos vindos do `versao.json` sem mudança de código. | confirmada | `testes/instalador.test.mjs` já cobre manifesto com arquivo `Extra` mantido/atualizado |
| ASM-021 | Manter `Codigo.gs` e `App.html` como nomes de entrada evita arquivos órfãos e duplicados em instalações antigas. | confirmada | Fluxo de `extras` do instalador, em `instalador/Codigo.gs::trocarCodigo()` |
| ASM-022 | O Mapa A é aceitável mesmo com mais arquivos no editor e no guia manual. | confirmada | Confirmado com o usuário antes da fase 4 |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| QF-001 | Executar tudo no Mapa A (17 arquivos) ou no Mapa B (11 arquivos, com dois arquivos grandes)? | resolvida | Mapa A, confirmado antes da fase 4 |
| QF-002 | As fases 6 e 7 (clean code interno e índice do CSS) entram nesta entrega ou ficam para depois da estrutura? | resolvida | Fase 7 feita; fase 6 adiada para uma tarefa focada, sem ganho visível que justifique o risco agora |

## Notas técnicas

- **Lista do servidor no mock.** `testes/gas-mock.mjs` passa a ter uma constante com a ordem:
  `Codigo.gs`, `Dados.gs`, `Operacoes.gs`, `Cadastros.gs`, `Utilidades.gs`. O código carregado é
  `opcoes.codigo ?? arquivos.map(ler).join('\n')`; assim os testes históricos que passam uma
  versão antiga inteira continuam funcionando.
- **Lista do canal de versão.** `testes/gerar-versao.mjs` exporta `ARQUIVOS`; a ordem é a mesma do
  editor e do `Index`: servidor, `Index`, `Estilos`, módulos do front, `appsscript`. O teste
  `versao.test.mjs` compara essa lista com o `versao.json`.
- **HtmlService.** `testes/htmlservice.test.mjs` varre cada arquivo de `PAGINAS`; os módulos novos
  entram como `<script>` completos para continuar cobertos pela regra de comentários.
- **Domínio.** `testes/dominio.test.mjs` lê `src/Dominio.html`; os marcadores continuam iguais e a
  lista de símbolos exportados no `vm` não muda.
- **Atualização manual.** `abrirAtualizar()` lê a lista do `versao.json` e mostra um item por
  arquivo. Com o Mapa A, a folha passa a listar os 20 arquivos; o teste de e2e com GitHub falso
  pode continuar com cinco arquivos falsos, porque o manifesto fake é independente do real.
- **Documentação.** `docs/ARQUITETURA.md` ganha a tabela de módulos e a ordem de inclusão;
  `docs/INSTALAR.md` e `docs/ATUALIZAR.md` ganham as linhas dos arquivos novos. `docs/USAR.md`
  não muda de conteúdo: movimento puro usa `Doc-OK` no commit.

## Nota datada — 30/11/2026

- **Fase 0.** `npm test` passou 205 de 205. O e2e tinha um caso que dependia da página compartilhada
  `pc` e falhava por foco/rAF; o caso passou a abrir página própria. Depois disso, 130 de 130.
- **Fase 1 executada.** `src/Codigo.gs` ficou com 127 linhas (constantes, página e API); nasceram
  `Dados.gs` (220), `Operacoes.gs` (292), `Cadastros.gs` (266) e `Utilidades.gs` (55). O conteúdo
  foi reconstruído byte a byte antes da escrita, e os testes de servidor passaram 57 de 57.
- **Release preparado.** `3.7.4`, seção no `CHANGELOG.md`, `versao.json` com nove arquivos,
  `docs/ARQUITETURA.md`, `INSTALAR.md` e `ATUALIZAR.md` atualizados. Ainda sem commit, tag ou push.
- **Portão.** Verde. `docs/SEGURANCA.md` foi tocado para registrar que a divisão em arquivos não
  mudou escopo, permissão nem fluxo de autorização; não é preciso `Doc-OK` neste commit.
- **Fase 2 executada.** `Dominio.html` (697 linhas) recebeu o trecho puro entre `<dominio>` e
  `</dominio>`, sem `$`, `$$`, `mascararValor()`, `hora()` nem `sleep()`. `Componentes.html` (233)
  recebeu esses helpers, os ícones, as peças de HTML e os avisos. `App.html` ficou com 4.247
  linhas; o `Index` inclui `Dominio`, `Componentes` e `App` no fim do `<body>`.
- **Prova da fase 2.** `npm test` 205/205, `npm run test:e2e` 130/130 e `versao.json` com 11
  arquivos na ordem de carga. O e2e ganhou uma espera pelo ponto de versão nova, que dependia do
  próximo quadro de renderização.
- **Release 3.7.5 preparado.** `CHANGELOG.md`, `package.json`, `Codigo.gs`, `versao.json`,
  `docs/ARQUITETURA.md`, `INSTALAR.md`, `ATUALIZAR.md` e a feature atualizados. Ainda sem commit,
  tag ou push.
- **Fase 3 executada.** `Nucleo.html` (411 linhas) recebeu a ponte, o estado, as operações, a fila,
  a sincronização e os cálculos do app. `lancarRapido()` e `esvaziarFila()` ficaram em `App.html`
  (3.846 linhas), junto das ações, porque orquestram tela e núcleo. `Index` inclui
  `Dominio`, `Nucleo`, `Componentes` e `App`.
- **Prova da fase 3.** `npm test` 205/205, `npm run test:e2e` 130/130 e `versao.json` com 12
  arquivos na ordem de carga; a conferência de símbolos antes/depois não achou função perdida.
- **Release 3.7.6 preparado.** Mesmos documentos e `versao.json` atualizados para 12 arquivos.
  Ainda sem commit, tag ou push.
- **Fase 4 executada no Mapa A.** `TelaInicio.html` (500 linhas), `TelaMes.html` (190) e
  `TelaPlanilhaAjustes.html` (470) receberam as telas, o primeiro acesso, os diagnósticos e a
  atualização. `App.html` ficou com 2.703 linhas (casca, folhas, exportação, ações e partida).
- **Prova visual da fase 4.** Prints gerados numa cópia de trabalho da fase 3 e comparados com os
  da fase 4: as únicas diferenças foram o texto de versão `v3.7.6` para `v3.7.7`; nenhum layout
  mudou. Os PNGs rastreados em `docs/img` são da 3.4.0 e foram deixados como estavam.
- **Prova da fase 4.** `npm test` 205/205, `npm run test:e2e` 130/130 e `versao.json` com 15
  arquivos na ordem de carga; a conferência de símbolos antes/depois não achou função perdida.
- **Release 3.7.7 preparado.** `CHANGELOG.md`, `package.json`, `Codigo.gs`, `versao.json`,
  `docs/ARQUITETURA.md`, `INSTALAR.md`, `ATUALIZAR.md` e a feature atualizados. Ainda sem commit,
  tag ou push.
- **Fase 5 executada.** Nasceram `Folhas.html` (65 linhas), `FolhaLancamento.html` (508),
  `FolhaCategoria.html` (752), `FolhaMes.html` (245) e `FolhaDados.html` (401). `TelaMes` (230) e
  `TelaPlanilhaAjustes` (612) receberam as ações de planejamento e de atualização; `App.html`
  ficou com 580 linhas. `versao.json` lista os 20 arquivos do editor.
- **Metas da fase 5.** `App.html` abaixo de 800, `Codigo.gs` com 127 linhas e nenhum módulo acima
  de 900. A conferência de símbolos antes/depois manteve os 361 nomes.
- **Prova da fase 5.** `npm test` 205/205, `npm run test:e2e` 130/130 e portão verdes.
- **Release 3.7.8 preparado.** `CHANGELOG.md`, `package.json`, `Codigo.gs`, `versao.json`,
  `docs/ARQUITETURA.md`, `INSTALAR.md`, `ATUALIZAR.md` e a feature atualizados. Ainda sem commit,
  tag ou push.
- **Fase 7 executada.** `src/Estilos.html` ganhou um índice comentado no topo, com as seções já
  existentes como marcadores. Nenhuma regra, seletor, valor ou ordem mudou; o CSS continua com
  1.311 linhas.
- **Fase 6 adiada.** As extrações de funções grandes e a troca de números soltos não trazem ganho
  visível e mexem em fluxos já verdes; ficam para uma tarefa focada, se houver dor concreta.
- **Release 3.7.9 preparado.** `CHANGELOG.md`, `package.json`, `Codigo.gs`, `versao.json`,
  `docs/ARQUITETURA.md` e a feature atualizados. Ainda sem commit, tag ou push.
