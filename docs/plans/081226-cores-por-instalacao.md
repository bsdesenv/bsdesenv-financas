# Cor do app por instalação

> Pesquisa e plano de 08/12/2026.
> Status: aprovado em 08/12/2026; implementado no repositório, aguardando publicação do instalador e conferência em Android. Um dev (`devs: 1`). O grafo executável está em `spec/features/cores-por-instalacao.md`.

## Problema

Toda instalação do Finanças é azul. Quem instala uma segunda cópia na mesma conta Google (por exemplo, pessoal e empresa) fica com duas planilhas, dois apps e dois atalhos iguais no celular. O instalador não oferece nenhuma escolha visual, e o atalho não ajuda a saber onde se está.

A proposta é dar cinco paletas, escolhidas na instalação e trocáveis depois em Ajustes, com o ícone do atalho acompanhando a cor no Android. A escolha precisa ser inteiramente local: nada que o instalador faça pode parecer telemetria.

## Pesquisa

### O que o Apps Script permite

- O app roda dentro de um iframe de sandbox. `setFaviconUrl` é o único caminho para o `<link rel="icon">`; tags de favicon escritas no HTML do app são ignoradas. `addMetaTag` aceita só `viewport`, `apple-mobile-web-app-capable`, `mobile-web-app-capable` e `google-site-verification` — `theme-color` não entra.
- `doGet(e)` recebe `e.parameter`; a URL `/exec` aceita query string, e `c` e `sid` são os únicos nomes reservados (`cor` é livre). No cliente, o `window.location` do iframe não vê a URL externa: a leitura correta é `google.script.url.getLocation`, que o app já usa para os atalhos de mês e tela.
- `SpreadsheetApp.getActiveSpreadsheet()` já sustenta o servidor. O `doGet` pode ler a aba `config`, mas não pode usar `lerConfig_()`: essa função chama `aba_('config')`, que **cria** a aba. A leitura do favicon precisa de um leitor que não escreva nada.
- Fontes: [HtmlOutput e setFaviconUrl](https://developers.google.com/apps-script/reference/html/html-output), [restrições do HTML Service](https://developers.google.com/apps-script/guides/html/restrictions), [web apps e parâmetros de URL](https://developers.google.com/apps-script/guides/web), [google.script.url](https://developers.google.com/apps-script/guides/html/reference/url).

### Android e iPhone

- **Android:** o atalho criado a partir do `/exec` usa o favicon de 192×192, que já é o ícone atual. É o único caminho viável no Apps Script; confirmar num aparelho de verdade (ASM-033). O Chrome descarta ícones pequenos e desenha uma letra, por isso o PNG é 192×192.
- **iPhone:** o Safari usa `apple-touch-icon` para o atalho, e o Apps Script não expõe esse link (o pedido no issue tracker foi marcado como *Won't fix*; um link no HTML interno é ignorado). O app fica colorido, o ícone do atalho no iPhone não acompanha. Isso será documentado, não prometido.
- O Chrome captura o ícone quando o atalho é criado. Trocar a cor depois não atualiza um atalho existente no Android; é preciso remover e adicionar de novo. Também vai para a documentação.
- Fontes: [issue tracker 176760976](https://issuetracker.google.com/issues/176760976), [Android Chrome e o favicon](https://realfavicongenerator.net/blog/android-chrome-and-its-favicon), [Add to Home screen com setFaviconUrl no Apps Script](https://stackoverflow.com/questions/49360451/add-an-icon-to-app-script-deployed-as-web-app-add-to-home-screen).

### Casos parecidos

- **YNAB:** usuários com orçamento pessoal e de trabalho pedem cor por orçamento e resolvem com emoji no nome, justamente para saber onde estão. É a mesma dor que a cor por instalação resolve.
- **Zerosum e Beyond Budget:** vários orçamentos no mesmo app, com nome e ícone por orçamento. Separar por ambiente é o padrão do mercado; aqui a separação já existe (planilha/projeto por instalação), falta a identificação visual.
- **Material 3, Supabase e Radix:** cores por papel (accent, solid, bright), com variantes para claro e escuro, em vez de hex solto pelo CSS. A paleta do projeto se diz orientada a WCAG AA; Radix alerta que trabalha com APCA, então a escolha aqui foi validar WCAG 2.2 em cada par.
- **Padrões de seletor de cor:** opções com nome (não só a bolinha), `radiogroup`, foco visível e nada dependendo apenas da cor.
- Fontes: [YNAB — cor por orçamento](https://www.reddit.com/r/ynab/comments/1gkcvzc/sidebar_colors_for_each_budget/), [Zerosum — múltiplos orçamentos](https://help.zerosumapp.com/articles/2232236-multiple-budgets), [Beyond Budget — múltiplos orçamentos](https://www.beyondbudgetapp.com/user-account/multiple-budgets), [Material 3 — cor](https://developer.android.com/design/ui/mobile/guides/styles/color), [Supabase — uso de cor](https://supabase.com/design-system/docs/color-usage), [Radix Colors](https://www.radix-ui.com/colors), [padrão de color picker](https://uxpatterns.dev/patterns/forms/color-picker).

### Privacidade e confiança

A regra desta entrega:

- A cor escolhida **não** entra em nenhuma chamada ao servidor do instalador. Ela fica no estado da página e no endereço do app do próprio usuário (`?cor=<id>`), que ele abre, copia ou lê pelo QR. Sem analytics, sem log, sem `localStorage` no instalador, sem armazenamento no projeto.
- No app, a cor é gravada na aba `config` da planilha do usuário e no `localStorage` do próprio app; o servidor a lê só para escolher o favicon. O projeto não recebe a escolha.
- O ícone continua vindo do GitHub, o mesmo caminho do ícone atual; nenhum dado da planilha vai junto. Nada de aviso novo sobre isso na interface: o texto de privacidade atual já cobre a busca do ícone no GitHub (decisão do usuário em 08/12/2026).
- O e2e do instalador vai provar que `window.__args` das quatro chamadas não contém a cor.

### Contraste das paletas

Cálculo WCAG 2.2 nos pares que existem hoje:

- acento sobre o fundo claro: 4,78 a 6,56 (azul atual: 7,30);
- branco sobre o acento claro: 5,18 a 7,10 (azul: 7,90);
- forte sobre o fraco, claro: 6,88 a 8,38; escuro: 9,41 a 13,07;
- acento escuro sobre o fundo escuro: 6,13 a 14,36;
- branco sobre o gradiente do botão primário: as quatro cores novas ficam em 4,60 ou mais. O azul atual fica em 4,23/4,37; esta entrega desce um passo o gradiente do azul (violeta 600 → índigo 600) e o leva a 5,70/6,29, sem mudar a matiz percebida.

## Proposta

1. **Contrato:** `cor` em {`azul`, `verde`, `roxo`, `laranja`, `rosa`}, padrão `azul`; chave `cor` na aba `config`; parâmetro `?cor=` na URL do app; precedência **config salva > URL > azul**.
2. **Instalador:** o passo "Escolher o nome" ganha "Cor do app", com cinco opções nomeadas e Azul marcada. A escolha fica só na página; o link "Abrir o Finanças", o QR e o "Copiar endereço" da tela de sucesso levam `?cor=<id>`. Nenhuma etapa (`prepararInstalacao`, `criarPlanilha`, `criarProjeto`, `publicarApp`, `desfazerInstalacao`) recebe a cor. O painel "O que será criado" ganha a frase "A cor fica só no seu app; o instalador não recebe essa escolha."
3. **App:** `paraCliente_` passa `cor`; o cliente aplica `data-cor` no `<html>` (localStorage para o primeiro desenho, config como dona, URL como provisória no primeiro acesso); ao concluir ou pular o primeiro acesso, a cor da URL é gravada na `config` se ainda não houver uma. Ajustes › Geral ganha o grupo "Cor", na Aparência, com as cinco opções nomeadas, troca imediata e gravação; no modo celular (janela até 1023,98 px), a troca mostra o aviso "Cor do app alterada. No celular, remova e adicione o atalho de novo para o ícone acompanhar."; no PC, o aviso não aparece.
4. **`doGet(e)`:** lê a aba `config` sem criar nada, valida e monta a precedência; serve `setFaviconUrl` com o PNG da cor. Se a leitura falhar, cai para a URL e depois para o azul, sem derrubar a página nem a página de recuperação.
5. **CSS:** cinco paletas em `[data-cor]` (clara, escura pela mídia e escura pelo `data-tema`), com tokens de marca (acento, fraco, forte, marca-2/marca-3, herói). Os roxos fixos de hoje (logo, botão primário, botão +, herói, fundo ambiente, barra de destaque) passam a usar os tokens. O azul continua sendo o padrão dos tokens atuais, com o gradiente do botão e do logo um passo mais escuro para passar AA.
6. **Ícones:** quatro PNGs novos de 192×192 em `docs/img/` (`icone-verde-192.png`, `icone-roxo-192.png`, `icone-laranja-192.png`, `icone-rosa-192.png`); o azul continua `icone-192.png`. Um gerador em `testes/gerar-icones.mjs` reproduz os cinco a partir da tabela; `testes/e2e.mjs --prints` continua regerando o azul.
7. **Testes:** servidor (favicon, precedência, validação da config); um teste de contrato do CSS (as cinco paletas e nenhum hex de marca fora delas); e2e do app (Ajustes, URL no primeiro acesso, temas claro/escuro); e2e do instalador (link/QR/cópia com `?cor=`, e nenhuma cor nas chamadas ao servidor); versão.
8. **Docs, spec e release:** INSTALAR, USAR, ARQUITETURA, a página "Antes de começar", a nota de privacidade e a spec; versão 3.10.0; publicar o instalador e atualizar `instalador/publicado.json` depois do merge.

A tabela executável das paletas e os critérios de aceite estão em `spec/features/cores-por-instalacao.md`.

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
- Levar a cor no backup JSON; registrado como Q-004 em `spec/estado.md`.

## Como se prova

- `npm test`: favicon por cor, precedência config/URL/azul, `cor` no `carregar`, `cor` inválida recusada, contrato do CSS.
- `npm run test:e2e`: abrir um app novo com `?cor=rosa` aplica a paleta e grava `cor=rosa` no primeiro acesso; em Ajustes, trocar para verde aplica na hora, grava e mostra o aviso da troca no celular, sem aviso no PC; a cor calculada de `--acento` confere nos temas claro e escuro; a config vence a URL.
- `npm run test:e2e-instalador`: escolher Verde leva `?cor=verde` ao link, ao QR e ao endereço copiado; o padrão leva `?cor=azul`; `window.__args` não contém a cor.
- Prova manual num Android: instalar duas cópias com cores diferentes, adicionar os dois atalhos e ver os ícones distintos; trocar a cor em Ajustes e confirmar que o app muda e que o atalho antigo só muda depois de removido e adicionado de novo.
- `sh spec/_fontes/verificar-entrega.sh` e, antes do merge, `sh testes/portao-publicacao.sh` verdes.

## Rollback

Reverter o commit/tag 3.10.0. A chave `cor` fica na planilha e é ignorada pelo código anterior; nenhum dado financeiro muda. Os quatro PNGs novos podem ficar em `docs/img/` sem uso. O instalador volta a ser o publicado anteriormente, reposto pelo mesmo fluxo de publicação. Não há código morto a remover: os hex fixos saem no próprio diff das paletas.

## O que muda na spec

- `spec/produto.md`: a chave `cor` na aba `config`; a escolha no instalador; o favicon por cor no `doGet`; a seção de Ajustes.
- `spec/glossario.md`: "cor do app".
- `spec/convencoes.md`: a regra de que as paletas moram em `src/Estilos.html` via `[data-cor]` e que componente novo usa os tokens de marca, nunca hex fixo.
- `spec/estado.md`: a direção/decisão da cor por instalação e o limite do iPhone.
- `docs/INSTALAR.md`, `docs/USAR.md`, `docs/ARQUITETURA.md`, `docs/index.html` e `docs/SEGURANCA.md`: o passo, a troca, a arquitetura, a limitação do iPhone e a garantia de que a escolha não é enviada ao instalador.
- `spec/features/cores-por-instalacao.md`: o grafo e os critérios; nasce com este plano.

## Publicação e versão

- `package.json` e `VERSAO_APP` em `3.10.0`; seção `3.10.0 — 2026-12-08` no `CHANGELOG.md`; `npm run versao` para regerar o `versao.json`.
- Depois do merge: publicar o `instalador/` na conta bsdesenv (implantação central) e atualizar `instalador/publicado.json` no mesmo commit de publicação, como manda a R-012. O app chega aos usuários pela tag e pelo aviso de versão.

Executor: grafo em `spec/features/cores-por-instalacao.md`; um dev.

> Adendo de 08/12/2026: a pedido do usuário, o roxo saiu das cinco paletas e entrou o dourado (id `dourado`; valores e ícone na feature). O restante do plano continua.

> Adendo de 08/12/2026: a 3.9.0 e a 3.9.1 já estavam ocupadas pela frente de atualização manual; esta entrega foi integrada sobre a 3.9.1 e saiu na 3.10.0.
