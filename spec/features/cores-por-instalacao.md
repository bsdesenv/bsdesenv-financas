# Feature: Cor do app por instalação

> status: em-implementacao
> Nota: plano em `docs/plans/081226-cores-por-instalacao.md`, aprovado em 08/12/2026; 3.10.0 publicada e instalador na implantação 12; faltam as conferências ASM-033/ASM-035. Um dev (`devs: 1`).

## Contexto

Toda instalação do Finanças é azul. Quem tem uma cópia pessoal e uma da empresa na mesma conta Google fica com dois atalhos iguais no celular e não sabe onde está sem abrir. A cor por instalação dá preferência e diferenciação: cinco paletas, escolhidas na instalação e trocáveis em Ajustes, com o ícone do atalho acompanhando no Android. A escolha é local: o instalador não a envia ao projeto nem a nenhum servidor.

## Fora de escopo

- Ícone colorido no iPhone: o Safari não usa o favicon e o Apps Script não permite `apple-touch-icon`.
- Rótulo do atalho diferente de "Finanças"; trocar o título do app.
- Cor livre (seletor de cor) ou mais de cinco paletas.
- Cor por dispositivo: a cor é da instalação (a planilha), compartilhada por celular e computador.
- Repintar o instalador central ou a página "Antes de começar" com a cor escolhida.
- Qualquer registro, análise ou envio da escolha de cor para o projeto.
- Atualizar sozinho o ícone de um atalho já criado no Android.
- Colorir a página de recuperação do `doGet`; ela continua azul.
- Mudar as cores semânticas de dados (categorias, calor, pedaços do herói).
- Levar a cor no backup JSON (formato 4); registrado como Q-004 em `spec/estado.md`.

---

## Histórias

### US-023 — Escolher a cor na instalação, sem enviar a escolha a ninguém

Como usuário que instala o Finanças, quero escolher entre cinco cores na instalação e levar essa escolha no endereço do meu app, para reconhecer a instalação e deixar o atalho do celular com a minha cor, sem que o instalador envie a escolha para o projeto.

#### AC-072 — A escolha na tela do nome

- **Dado** o instalador no passo "Escolher o nome", sem escolha anterior
- **Quando** a pessoa vê o campo de cor
- **Então** aparecem cinco opções nomeadas (Azul, Verde, Dourado, Laranja, Rosa), com Azul marcada
- **E** escolher Verde e instalar leva `?cor=verde` ao link "Abrir o Finanças", ao QR code e ao endereço copiado; sem escolha, leva `?cor=azul`

#### AC-073 — Nenhuma telemetria

- **Dado** uma cor escolhida no instalador
- **Quando** a instalação roda as quatro etapas
- **Então** as chamadas ao servidor do instalador não recebem a cor nem qualquer identificador da escolha
- **E** a cor aparece só na URL do app do próprio usuário e no QR/cópia, que são locais

#### AC-074 — O app aplica e guarda a cor

- **Dado** o app aberto com `?cor=verde` e sem cor salva na planilha
- **Quando** a primeira tela carrega
- **Então** o app aplica a paleta verde
- **E** ao concluir ou pular o primeiro acesso, grava `cor=verde` na aba `config` da planilha do usuário
- **E** uma cor já salva na `config` vence o parâmetro da URL

#### AC-075 — O favicon acompanha a cor

- **Dado** uma instalação com `cor=verde` ou aberta com `?cor=verde` e sem cor salva
- **Quando** o `doGet` serve a página
- **Então** o favicon é `icone-verde-192.png`
- **E** sem cor salva e sem parâmetro, o favicon é o azul atual (`icone-192.png`)

### US-024 — Trocar a cor depois e reconhecer a instalação

Como usuário com duas instalações na mesma conta, quero trocar a cor em Ajustes e ver o app inteiro na cor escolhida, para diferenciar pessoal e empresa sem misturar os dados.

#### AC-076 — A cor em Ajustes

- **Dado** o app aberto em Ajustes › Geral
- **Quando** a pessoa escolhe uma das cinco cores
- **Então** a cor aplica na hora e é gravada em `config`
- **E** no modo celular (janela até 1023,98 px) aparece o aviso "Cor do app alterada. No celular, remova e adicione o atalho de novo para o ícone acompanhar."; no PC, o aviso não aparece
- **E** a opção escolhida fica marcada; em outro aparelho, a mesma instalação abre na cor salva

#### AC-077 — A paleta vale no app inteiro, nos dois temas

- **Dado** uma instalação em qualquer das cinco cores
- **Quando** o app está no tema claro ou escuro
- **Então** links, foco, botão primário, logo, herói, barra de destaque e fundo ambiente usam a paleta escolhida, com o contraste da tabela
- **E** nenhum elemento de marca usa o roxo fixo atual fora da paleta azul

#### AC-078 — O atalho no Android e o limite do iPhone

- **Dado** o app aberto no Android e adicionado à tela inicial
- **Quando** o atalho é criado
- **Então** o ícone do atalho é o da cor escolhida
- **E** no iPhone o app fica colorido, mas o ícone do atalho não acompanha a cor, e isso está documentado

---

## Notas técnicas

### Contrato `ContratoCor`

- Valores: `azul` (padrão), `verde`, `dourado`, `laranja`, `rosa`.
- Chave `cor` na aba `config`; a validação de negócio recusa valor fora da lista.
- URL do app: `?cor=<id>`; precedência **config salva > URL > azul**.
- `src/Codigo.gs`: constante `CORES`, `corValida_`, `iconeDaCor_` e `doGet(e)`. `doGet` lê `config` numa função própria (`corSalva_`, em `src/Dados.gs`) que **não** usa `aba_` nem `lerConfig_`, para não criar aba num GET; leitura que falha cai para a URL e depois para o azul.
- `src/Dados.gs::paraCliente_` passa `cor` (vazio quando a chave não existe; o cliente usa `azul` como padrão); `src/Operacoes.gs::salvarCfg_` valida `cor`.
- O favicon: `azul` continua `icone-192.png`; as outras quatro usam `icone-<id>-192.png`.
- O instalador não passa a cor a nenhuma função do servidor; ela só entra na URL que a página entrega, no QR e na cópia.

### Contrato `ContratoTokensCor`

`src/Estilos.html`:

- Os tokens atuais do `:root` continuam sendo o azul padrão (claro) e os blocos escuros continuam valendo para o azul.
- Cada cor nova define seus tokens no claro em `:root[data-cor="<id>"]`; no escuro pela mídia em `:root[data-cor="<id>"]:not([data-tema="claro"])` dentro de `@media (prefers-color-scheme: dark)`; e no escuro explícito em `:root[data-cor="<id>"][data-tema="escuro"]`.
- Tokens por paleta: `--acento`, `--acento-fraco`, `--acento-forte`, `--marca-2`, `--marca-3`, `--heroi-a`, `--heroi-meio`, `--heroi-b`, `--heroi-centro`.
- `--acento-tinta` continua branco no claro e `#0B1020` no escuro; `--gasto: var(--acento)`.
- `--marca-2`/`--marca-3` e o herói são iguais nos dois temas (é um gradiente escuro com texto branco). No azul, os valores do tema claro passam a valer também no escuro, porque as duas variantes escuras atuais eram divergentes.
- Componentes deixam de ter roxo fixo: logo, botão primário, botão +, item ativo da lateral, barra de destaque, fundo ambiente e a onda do herói usam os tokens. O SVG decorativo do herói deixa de carregar a cor violeta.
- O `--toast-acao` acompanha a paleta (claro: o acento escuro; escuro: o `--acento-forte` do tema claro).

### Paletas

Acento por tema:

| Cor | id | claro: acento / fraco / forte | escuro: acento / fraco / forte |
|---|---|---|---|
| Azul | `azul` | `#4338CA` / `#EEF0FF` / `#3730A3` | `#8585FF` / `#1E2648` / `#B4B4FF` |
| Verde | `verde` | `#047857` / `#ECFDF5` / `#065F46` | `#34D399` / `#0B2A22` / `#6EE7B7` |
| Dourado | `dourado` | `#854D0E` / `#FEFCE8` / `#713F12` | `#FDE047` / `#2A260C` / `#FEF08A` |
| Laranja | `laranja` | `#C2410C` / `#FFF7ED` / `#9A3412` | `#FB923C` / `#2B1A0D` / `#FDBA74` |
| Rosa | `rosa` | `#BE185D` / `#FDF2F8` / `#9D174D` | `#F472B6` / `#2B1520` / `#F9A8D4` |

Tokens iguais nos dois temas:

| Cor | marca-2 | marca-3 | herói a / meio / b / centro | ícone: fundo / barras |
|---|---|---|---|---|
| Azul | `#7C3AED` | `#4F46E5` | `#4653E2` / `#2F38AA` / `#242B84` / `#1B2166` | `#4338CA` / `#A5B4FC` e branco |
| Verde | `#0F766E` | `#047857` | `#0F766E` / `#0B5A4A` / `#064E3B` / `#053A2C` | `#047857` / `#6EE7B7` e branco |
| Dourado | `#A16207` | `#854D0E` | `#A16207` / `#854D0E` / `#713F12` / `#422006` | `#854D0E` / `#FDE047` e branco |
| Laranja | `#C2410C` | `#9A3412` | `#C2410C` / `#9A3412` / `#7C2D12` / `#5C1A0A` | `#C2410C` / `#FDBA74` e branco |
| Rosa | `#DB2777` | `#BE185D` | `#DB2777` / `#BE185D` / `#831843` / `#6B1235` | `#BE185D` / `#F9A8D4` e branco |

Contraste conferido (WCAG 2.2): acento sobre fundo claro de 4,78 a 7,30; branco sobre acento claro de 5,18 a 7,90; forte sobre fraco claro de 6,88 a 8,77 e escuro de 9,41 a 13,07; acento escuro sobre fundo escuro de 6,13 a 14,36; branco sobre o gradiente do CTA a partir de 4,60 nas cores novas e 5,70 no azul (o par antigo do azul era 4,23; desce um passo nesta entrega).

### Contrato `ContratoCorInstalador`

- `instalador/Index.html`: a variável de página `corPlanilha` nasce `azul`; `desenharNome` mostra o grupo "Cor do app" com as cinco opções nomeadas e Azul marcada; a escolha não vai para o `ctx` das chamadas ao servidor, que continua recebendo só o nome da planilha.
- A tela de sucesso monta `urlDoApp(r.appUrl, corPlanilha)` com `?cor=<id>` e usa essa URL no link "Abrir o Finanças", no QR e na cópia.
- O painel "O que será criado" diz que a cor fica só no app e que o instalador não recebe a escolha.
- O e2e confere que `window.__args` de `prepararInstalacao`, `criarPlanilha`, `criarProjeto` e `publicarApp` não contém a cor.

### Contrato `ContratoCorCliente`

- `src/App.html::aplicarCor` põe `data-cor` no `<html>`, grava `cor` no `localStorage` e é chamada na partida com o valor local; depois da carga, a `config` manda.
- A URL é lida por `google.script.url.getLocation` (com `location.search` como reserva no e2e); se a `config` não tem `cor`, a cor da URL é aplicada e guardada em `corPendente`.
- `src/TelaInicio.html::concluir` grava `cor` em `config` quando há `corPendente` e a `config` ainda não tem cor; `Pular` também grava.
- `src/TelaPlanilhaAjustes.html`: `CORES` com os cinco nomes; o grupo "Cor" fica na seção "Aparência", em Geral, com `role="radiogroup"`, botões nomeados e `aria-pressed`.
- `src/App.html::ACOES.cor` aplica a cor, grava no `localStorage`, envia `{t:'cfg', k:'cor', v:<id>}` e atualiza o estado dos botões; o resumo de Geral pode mostrar o nome da cor.
- A cor vinda da `config` vence a URL; a URL só vale no primeiro acesso ou quando a `config` não tem `cor`.

### Reuso

- O padrão de `tema` (`TEMAS`, `aplicarTema`, `ACOES.tema`, `salvarCfg_`, `LS`) é o molde.
- `paraCliente_`, `setFaviconUrl`, `ICONE_URL`, a tela de sucesso/QR do instalador, o `window.__args` e os helpers do e2e são reaproveitados; nenhuma biblioteca nova.
- `ICONE_URL` continua sendo o azul da página de recuperação e do instalador.

### Regras respeitadas

- R-002: nenhum escopo novo; a chave `cor` é config e o `doGet` só lê.
- R-004: chave nova em `config`, sem coluna nem migração; código antigo ignora `cor`.
- R-005: nenhum dado pessoal; as paletas são valores fixos.
- R-008/R-003: `doGet` é leitura pura; nenhuma escrita ou criação de aba no GET.
- R-012: a entrega termina em 3.10.0 e passa pelo portão de publicação; o instalador publicado é atualizado no mesmo fluxo.
- Privacidade: a escolha não é enviada ao instalador, não é registrada e não sai do navegador do usuário e da planilha dele.

---

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-033 | O Chrome no Android usa o favicon de 192x192 como ícone do atalho, como já acontece com o ícone atual. | aberta | Confirmar num Android com as duas instalações antes de fechar a feature. |
| ASM-034 | O Safari no iPhone não usa o favicon nem permite `apple-touch-icon` no Apps Script; o atalho no iPhone não acompanha a cor. | confirmada | Issue tracker 176760976 (Won't fix) e docs do HtmlService; documentar o limite. |
| ASM-035 | O `doGet` consegue ler a aba `config` como o usuário que implantou e, se falhar, cai para a URL/azul sem derrubar a página. | aberta | Conferir na instalação de teste depois da publicação. |
| ASM-036 | O instalador não consegue gravar a `config` do app (projeto e escopos separados); a URL é o único transporte da escolha. | confirmada | `instalador/Codigo.gs` e `instalador/appsscript.json`. |
| ASM-037 | As paletas passam os pares usados no app nos dois temas; o azul mantém o restante e só o CTA desce um passo. | confirmada | Cálculo WCAG 2.2 no plano. |
| ASM-038 | Dois atalhos podem ter o mesmo rótulo "Finanças"; a cor é a diferença principal no celular e o nome do controle aparece dentro do app. | confirmada | Fora de escopo trocar o rótulo; a cor resolve a identificação. |

## Perguntas em aberto

Nenhuma.

---

## Grafo de execução

```plano
limite: 2
justificativa: 7 tarefas; um dev; o contrato do servidor e as paletas são a base, e docs e release fecham.
devs: 1

### T-041 — Servidor: contrato da cor, doGet e favicon [concluida]
- refs: AC-074, AC-075
- depende: -
- escreve: src/Codigo.gs, src/Dados.gs, src/Operacoes.gs, src/Utilidades.gs, testes/servidor.test.mjs
- possui: ContratoCorServidor
- le: -
- contexto: spec/features/cores-por-instalacao.md, src/Codigo.gs, src/Dados.gs, src/Operacoes.gs, src/Utilidades.gs
- prova: doGet com `cor=verde` e sem config serve `icone-verde-192.png`; com `config.cor=rosa` serve o rosa mesmo com `cor=verde` na URL; sem nada, serve `icone-192.png`; `carregar()` devolve `cor`, vazio quando não há a chave; `{t:'cfg',k:'cor',v:'cinza'}` é recusado; a leitura não cria a aba `config`
- verifica: node --test testes/servidor.test.mjs
- executor: mecanico

### T-042 — CSS: cinco paletas e tokens de marca [concluida]
- refs: AC-077
- depende: -
- escreve: src/Estilos.html, testes/cores.test.mjs, package.json
- possui: ContratoTokensCor
- le: -
- contexto: spec/features/cores-por-instalacao.md, src/Estilos.html, spec/convencoes.md
- prova: o CSS define as cinco paletas nos três contextos de tema e nenhum hex de marca sobra fora dos blocos de paleta; o azul continua nos tokens padrão; `--acento` de cada cor confere com a tabela
- verifica: node --test testes/cores.test.mjs
- executor: pleno
- decidir: a estrutura dos seletores `[data-cor]` nos dois temas e a substituição dos roxos fixos por tokens sem quebrar o azul

### T-043 — Ícones PNG das quatro cores novas [concluida]
- refs: AC-075, AC-078
- depende: -
- escreve: testes/gerar-icones.mjs, docs/img/icone-verde-192.png, docs/img/icone-dourado-192.png, docs/img/icone-laranja-192.png, docs/img/icone-rosa-192.png
- possui: -
- le: -
- contexto: spec/features/cores-por-instalacao.md, testes/e2e.mjs
- prova: os quatro PNGs têm 192x192 e fundo da cor da tabela; a conferência do script lê os arquivos sem gerar
- verifica: node testes/gerar-icones.mjs --check
- executor: mecanico

### T-044 — Instalador: escolha local e URL do app [concluida]
- refs: AC-072, AC-073
- depende: -
- escreve: instalador/Index.html, testes/e2e-instalador.mjs
- possui: -
- le: -
- contexto: instalador/Index.html, testes/e2e-instalador.mjs, testes/preview-instalador.mjs
- prova: escolher Verde leva `cor=verde` ao link, ao QR e ao endereço copiado; o padrão leva `cor=azul`; `window.__args` das quatro chamadas não contém a cor; a tela diz que o instalador não recebe a escolha
- verifica: node testes/e2e-instalador.mjs
- executor: mecanico

### T-045 — App: aplicar, salvar e trocar a cor [concluida]
- refs: AC-074, AC-076, AC-077
- depende: T-041, T-042
- escreve: src/App.html, src/TelaInicio.html, src/TelaPlanilhaAjustes.html, src/Nucleo.html, testes/e2e.mjs
- possui: ContratoCorCliente
- le: ContratoCorServidor, ContratoTokensCor
- contexto: src/App.html, src/TelaInicio.html, src/TelaPlanilhaAjustes.html, src/Nucleo.html, testes/e2e.mjs
- prova: abrir um app novo com `cor=rosa` na URL aplica a paleta rosa e, ao concluir ou pular o primeiro acesso, grava `cor=rosa`; em Ajustes, trocar para verde aplica na hora, grava e mostra o aviso da troca no celular, sem aviso no PC; a config salva vence a URL; `--acento` confere nos temas claro e escuro
- verifica: E2E_SO="cor" npm run test:e2e
- executor: pleno
- decidir: onde ler a cor provisória da URL, quando aplicá-la e como salvá-la no primeiro acesso sem sobrescrever a config existente

### T-046 — Documentação, página de entrada e spec [concluida]
- refs: AC-073, AC-078
- depende: T-041, T-043, T-044, T-045
- motivo_depende: a documentação descreve o comportamento final do app, do instalador e dos ícones, sem compartilhar arquivo nem contrato com as tarefas de código
- escreve: docs/INSTALAR.md, docs/USAR.md, docs/ARQUITETURA.md, docs/ATUALIZAR.md, docs/index.html, docs/SEGURANCA.md, spec/produto.md, spec/glossario.md, spec/convencoes.md, spec/estado.md
- possui: -
- le: -
- contexto: spec/features/cores-por-instalacao.md, docs/INSTALAR.md, docs/USAR.md, docs/ARQUITETURA.md, docs/ATUALIZAR.md, docs/index.html, docs/SEGURANCA.md, spec/produto.md, spec/glossario.md, spec/convencoes.md, spec/estado.md
- prova: os guias mostram a escolha da cor, a troca em Ajustes, o atalho no Android e o limite do iPhone; dizem que a escolha não é enviada ao instalador; a spec registra a chave `cor`; o verificador de documentação passa
- verifica: sh spec/_fontes/verificar-documentacao.sh
- executor: mecanico

### T-047 — Release 3.10.0 [concluida]
- refs: US-023, US-024
- depende: T-041, T-042, T-046
- motivo_depende: o release só entra depois da spec e da doc aprovadas em T-046
- escreve: package.json, src/Codigo.gs, CHANGELOG.md, versao.json
- possui: -
- le: -
- contexto: package.json, CHANGELOG.md, spec/convencoes-processo.md
- prova: package.json e VERSAO_APP em 3.10.0; CHANGELOG com a seção; versao.json regerado; npm test verde
- verifica: npm test
- executor: mecanico
```
