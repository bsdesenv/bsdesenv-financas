# Verificação OAuth do instalador: acabar com o aviso de app não verificado

## Problema

Quem instala pelo instalador vê a tela *"O Google não verificou este app"* (**Avançado › Acessar
Finanças · instalador**) e, com o fluxo de app não verificado, há um teto de 100 novos usuários
(`docs/SEGURANCA.md` §Aviso de app não verificado, `docs/INSTALAR.md` §Limite atual). O app do
dia a dia não tem esse problema para quem usa: roda como `USER_DEPLOYING`, o visitante nunca
autoriza nada. O aviso mora em dois momentos de autorização:

1. Autorizar o **instalador** (projeto da bsdesenv, `executeAs: USER_ACCESSING`).
2. Autorizar a **própria cópia do app** na planilha de quem instala (escopo só da planilha).

## Dados disponíveis

- Escopos do instalador (`instalador/appsscript.json`): `script.projects` e
  `script.deployments` são **sensíveis**; `drive.file` e `script.external_request` são
  **não sensíveis** (fonte: developers.google.com/identity/protocols/oauth2/scopes e
  developers.google.com/workspace/guides/configure-oauth-consent).
- Escopo sensível pede **revisão adicional**, não auditoria de segurança (CASA). CASA é só para
  escopo **restrito** e o instalador não usa nenhum. Verificação é **gratuita**.
- Prazo do Google: resposta em 24–72 h após submeter.
- Requisitos do Google (developers.google.com/apps-script/guides/client-verification): site num
  domínio próprio com verificação de posse (Search Console), homepage pública, política de
  privacidade pública, nome, logo (até 1 MB), e-mail de suporte, domínios autorizados e a lista
  de escopos; o projeto do script tem de ser um **projeto GCP padrão** (não o default).
- A cópia do usuário usa o **projeto GCP default** dela, e o Google não expõe troca de projeto
  do Cloud por API (issue 577213797 no Issue Tracker). Logo, o aviso do momento 2 não é
  removível pela bsdesenv: acontece uma vez, é a planilha e o código da própria pessoa, e passa
  por **Avançado › Acessar** como sempre.

## Plano

### Fase 1 — Repositório (esta sessão)

- `docs/privacidade.html`: política de privacidade pública, estática, sem JS nem recurso
  externo, no mesmo estilo de `docs/index.html`. É a página que o Google exige.
- `docs/index.html`: link para a política no rodapé e na seção "Por que o aviso aparece?".
- `docs/SEGURANCA.md`: link para a política no parágrafo de abertura.
- `docs/index.html` já serve de homepage do aplicativo: descreve o que o app é, como instala e
  para onde vão os dados. Nada a acrescentar para o Google.
- A logo é a que já existe: `docs/img/icone-192.png` (≤ 1 MB).

Não há arquivo em `spec/features/`: a única fase de código é uma página estática e um link;
o resto é operação no console da Google, não tarefa de agente.

### Fase 2 — Console da Google (você, uma vez)

1. Criar um projeto no Google Cloud (console.cloud.google.com) com nome "Finanças · instalador".
2. No Apps Script do instalador: **Configurações do projeto › Projeto do Google Cloud › Alterar
   projeto** e colar o número do projeto. É uma via de mão única (não volta a ser default).
3. No console do Cloud, **Google Auth Platform**: Branding com nome "Finanças · instalador",
   logo `docs/img/icone-192.png`, e-mail de suporte (o seu Gmail), domínios autorizados (o seu
   domínio no GitHub Pages), homepage (`.../index.html`) e política (`.../privacidade.html`).
4. Verificar a posse do domínio no Search Console (Google deve ver você como dono do domínio;
   o dono do domínio precisa ser editor ou proprietário do projeto do script).
5. **Dados › Escopos**: adicionar à mão os quatro escopos de `instalador/appsscript.json`
   (a detecção automática não acha os de serviço nativo do Apps Script).
6. **Audience/Publishing › Submit for verification**. Se pedirem vídeo, gravar a instalação em
   4 passos mostrando cada escopo em uso (o roteiro do `docs/video-tutorial/00-instalacao` serve
   de base).
7. Aguardar 24–72 h e conferir o status no topo da tela de consentimento.

### Fase 3 — Depois da aprovação (outra sessão)

Atualizar o que hoje ensina o aviso do instalador:

- `docs/INSTALAR.md` passos 2–3 e §Limite atual: o passo "Avançado › Acessar" do instalador
  sai; o aviso da cópia própria (passo 8 e §44) fica, porque é do projeto da própria pessoa.
- `docs/SEGURANCA.md` §Aviso de app não verificado e §Limite de app não verificado.
- `docs/index.html` §Por que o aviso aparece?: passa a explicar só o aviso da cópia própria.
- Trilha de passos do instalador (`instalador/`) se ela ilustrar a tela "Avançado".
- `docs/video-tutorial/roteiros/00-instalacao.mjs` fala do aviso na narração.

## Rollback

Reverter os arquivos da fase 1 com `git revert`. No lado Google, voltar o app para "Testing" na
tela de consentimento remove o estado "verificado"; nenhum código depende de estar verificado,
e os textos dos docs voltam como estão hoje. A troca do projeto Cloud do instalador não volta a
ser default, mas é inofensiva: sem verificação o comportamento é o de antes.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-001 | O dono do domínio no Search Console é a mesma conta Gmail dona do instalador | resolvida | 29/11/2026: `bsdesenvmidia@gmail.com` verificou `bsdesenv.com.br` por TXT e é dona do projeto Cloud |
| ASM-002 | O domínio próprio já está publicado e acessível no GitHub Pages | resolvida | 29/11/2026: subdomínio `financas.bsdesenv.com.br` criado (CNAME na Cloudflare) e HTTPS forçado no Pages |

## Nota datada — fase 2 executada em 29/11/2026

- DNS: CNAME `financas.bsdesenv.com.br` → `bsdesenv.github.io` (DNS only) na Cloudflare; o
  curinga `*.bsdesenv.com.br` não é tocado. GitHub Pages: domínio salvo, "DNS check
  successful", certificado emitido e "Enforce HTTPS" ligado. Site: <https://financas.bsdesenv.com.br/> (200 em HTTP→HTTPS e em `privacidade.html`).
- Search Console: propriedade de domínio `bsdesenv.com.br` verificada por TXT
  (`google-site-verification=…`), gravado na Cloudflare.
- Descoberta: o instalador **já usava** um projeto GCP padrão, `bsdesenv-financas` (nº
  49029789547), criado dias antes com Apps Script API e Drive API ligadas. Nada trocado de
  projeto; a verificação segue nele. Um projeto `financas-instalador` novo acabou criado por
  engano nesta sessão e ficou redundante; pode ser apagado depois.
- Google Auth Platform (projeto `bsdesenv-financas`): marca "Finanças · instalador" com logo
  `docs/img/icone-192.png`, homepage e política no domínio próprio, domínio autorizado
  `bsdesenv.com.br`, e-mail de suporte `bsdesenvmidia@gmail.com`. Os 4 escopos do
  `instalador/appsscript.json` registrados à mão, com justificativa e o vídeo
  <https://youtu.be/CjSQiuXjh84> (tutorial de instalação). Marca verificada e publicada
  ("está aparecendo para os usuários"). Questionário respondido: nada de uso pessoal, interno
  nem de teste; não é plug-in SMTP do WordPress. **Acesso a dados enviado para análise**
  (resposta esperada em 24–72 h).
- Commit dos arquivos da fase 1 empurrado junto com o CNAME automático do GitHub.

## Notas técnicas

- A verificação cobre o cliente OAuth do projeto GCP padrão do instalador. Se um dia o projeto
  Cloud trocar de novo, refazer a fase 2 (o Google cobra a reverificação).
- O app do dia a dia (`src/appsscript.json`) usa só `spreadsheets.currentonly`, não sensível, e
  ninguém o autoriza além do dono da planilha: não entra em verificação.
- Não existe API para apontar a cópia do usuário para um projeto verificado; o aviso único na
  primeira autorização da cópia é permanente e já está documentado nos docs.
