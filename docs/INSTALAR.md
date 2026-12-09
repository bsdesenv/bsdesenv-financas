<!-- cobre: src/Codigo.gs, src/Dados.gs, src/Operacoes.gs, src/Cadastros.gs, src/Utilidades.gs, src/appsscript.json, src/Dominio.html, src/Nucleo.html, src/Componentes.html, src/Folhas.html, src/TelaInicio.html, src/TelaMes.html, src/TelaPlanilhaAjustes.html, src/FolhaLancamento.html, src/FolhaCategoria.html, src/FolhaMes.html, src/FolhaDados.html, src/App.html, src/Index.html, src/Estilos.html -->
# Instalar

O resultado é um endereço (termina em `/exec`) que você abre no computador e no celular. Os dados ficam numa planilha do seu Google Drive.

Há dois caminhos:

- **Com o instalador** (recomendado): uns 2 minutos, só cliques.
- **À mão**: uns 10 minutos, colando os arquivos num editor.

Faça a instalação **no computador**. Depois é só abrir o endereço no celular. Você precisa de **uma conta Google pessoal** (Gmail): contas de empresa ou de escola costumam bloquear scripts pessoais.

Já usa o Finanças (instalou à mão, antes do instalador)? Não instale de novo: no [site](https://financas.bsdesenv.com.br), toque em **Já uso o Finanças**. Veja [ATUALIZAR.md](ATUALIZAR.md#instalei-à-mão-antes-do-instalador).

## Instalar com o instalador (recomendado)

O instalador é um projeto separado da bsdesenv. Ele cria a planilha, o projeto e a publicação no seu Drive, com o código conferido por SHA-256. Não lê seus dados. Veja as permissões em [SEGURANCA.md](SEGURANCA.md#instalador-opcional).

Antes, se quiser ver o que vai acontecer, leia a página `docs/index.html` ("Antes de começar", publicada pelo GitHub Pages quando ligado). Ela mostra o aviso do Google com ilustrações.

**O que será criado.** O painel **O que será criado** mostra o que vai para a sua conta: uma planilha no seu Drive, um projeto Apps Script vinculado a ela e um app da Web só seu. O instalador também pergunta a **cor do app** (Azul, Verde, Dourado, Laranja ou Rosa). A escolha fica só no endereço do seu app e na sua planilha; o instalador não a recebe nem a envia para lugar nenhum.

A trilha **Passo n de 4** mostra onde você está: **Autorizar**, **Ligar a API**, **Escolher o nome** e **Instalar**. No computador ela fica à esquerda; no celular, uma barra no topo e um botão fixo embaixo.

1. **Autorizar.** Abra o [instalador do Finanças](https://script.google.com/macros/s/AKfycbwjAGEw8zZ_ju1NImYSjU539npZRQPM48cl-tgJLugXVe0gxE0lkx_gKmEi3DIL6wFzZA/exec).
2. O Google pede autorização. Clique em **Revisar permissões** e escolha a sua conta.
3. Aparece *"O Google não verificou este app"*. Clique em **Avançado › Acessar Finanças · instalador (não seguro)**. O aviso aparece porque o instalador ainda não passou pela verificação do Google.
4. Marque **todas** as permissões (**Selecionar tudo**) e clique em **Continuar**. Sem todas, o instalador não funciona.
5. **Ligar a API.** Se o instalador pedir, ligue **uma vez** a chave **API Google Apps Script** em <https://script.google.com/home/usersettings>. Ao voltar para esta aba, o instalador confere sozinho e avança. Se não avançar, clique em **Já liguei**.
6. **Escolher o nome e a cor.** Escolha o **nome da planilha** e a **cor do app** (Azul, Verde, Dourado, Laranja ou Rosa). A cor vai no endereço do app e pode ser trocada depois em Ajustes.
7. **Instalar.** Clique em **Instalar**. Leva uns 20 segundos. O progresso aparece em 4 etapas, descritas abaixo.
8. Clique em **Abrir o Finanças**. Na primeira vez o Google pede para autorizar o app. A permissão é só para a planilha dele, e o aviso de app não verificado aparece porque o desenvolvedor é você mesmo.
9. No primeiro acesso do app, escolha um nome e um modelo de categorias, ou importe um backup.

**Progresso.** Ao instalar, a tela mostra quatro etapas: **Conferir o código**, **Criar a planilha**, **Enviar o código** e **Publicar**.

**Se der erro.** A tela diz em que etapa parou e o que foi desfeito: a planilha criada vai para a lixeira, e nada fica pela metade. Ela oferece **Tentar de novo**, **Instalar à mão** (o passo a passo mais abaixo) e o detalhe técnico, para copiar se precisar pedir ajuda.

**Se faltou uma permissão.** Se você desmarcou alguma caixa na tela do Google, o instalador percebe antes de criar a planilha: **Tentar de novo** volta ao passo **Autorizar**, que pede só o que falta. Marque todas as permissões e continue.

Guarde o endereço do app: é ele que você vai abrir sempre.

**Tela de sucesso.** No computador, aparecem o QR code do endereço do app e o botão **Copiar endereço**. Para levar o app ao celular, leia o QR com a câmera ou copie o endereço. No celular, ponha o app na tela inicial:

- **iPhone:** Safari › **Compartilhar** › **Adicionar à Tela de Início**.
- **Android:** Chrome › **⋮** › **Adicionar à tela inicial**.

No **Android**, o ícone do atalho usa a cor escolhida. No **iPhone**, o ícone é definido pelo Safari e não acompanha a cor; o app fica colorido normalmente. Trocar a cor depois pede remover e adicionar o atalho de novo no Android.

No celular, abra o mesmo endereço e entre com a mesma conta Google. O aviso *"O Google não verificou este app"* é esperado: o desenvolvedor é você.

**Limite atual:** enquanto o instalador não for verificado pelo Google, no máximo 100 pessoas no total conseguem autorizá-lo. Se não funcionar para você, use a instalação à mão, que não tem esse limite.

**Próximo passo:** [USAR.md](USAR.md) explica as telas e o dia a dia.

## Instalar à mão

Alternativa ao instalador, sem permissões extras: só a da sua planilha. Os passos continuam os mesmos de sempre.

### Antes de começar

Você precisa de **uma conta Google pessoal** (Gmail). Contas de empresa ou de escola costumam bloquear scripts pessoais.

Não precisa de conta no GitHub: os arquivos daqui podem ser vistos e copiados por qualquer pessoa.

#### Como copiar um arquivo do GitHub

Os passos abaixo pedem para "colar o conteúdo" de alguns arquivos. Para copiar sem perder nenhum pedaço:

1. Clique no nome do arquivo (por exemplo, [`src/App.html`](../src/App.html)).
2. No canto superior direito do código, clique no botão **Copy raw file** (ícone de duas folhas sobrepostas).
3. Cole no editor do Apps Script com `Ctrl+V`.

Não selecione o texto com o mouse: o `App.html` é longo, e faltar uma linha no final faz o app não abrir.

Se preferir baixar tudo de uma vez: na página inicial do repositório, botão verde **Code › Download ZIP**. Descompacte e abra os arquivos da pasta `src` no Bloco de Notas para copiar.

### 1. Criar a planilha

1. Abra <https://sheets.new>.
2. Dê um nome no topo, por exemplo **Finanças**.

Não precisa digitar nada nela: as abas são criadas no primeiro acesso.

### 2. Abrir o editor de código

Na mesma planilha: **Extensões › Apps Script**. Abre uma aba nova com um arquivo `Código.gs`. Se aparecer "Selecione um projeto para abrir", escolha **Finanças**.

### 3. Colar os arquivos

Os arquivos estão na pasta [`src/`](../src) deste repositório. No editor:

| No editor do Apps Script | Conteúdo a colar |
|---|---|
| `Código.gs` (já existe: apague o que tem, inclusive o `function myFunction`) | [`src/Codigo.gs`](../src/Codigo.gs) |
| **+ › Script**, nome `Dados` | [`src/Dados.gs`](../src/Dados.gs) |
| **+ › Script**, nome `Operacoes` | [`src/Operacoes.gs`](../src/Operacoes.gs) |
| **+ › Script**, nome `Cadastros` | [`src/Cadastros.gs`](../src/Cadastros.gs) |
| **+ › Script**, nome `Utilidades` | [`src/Utilidades.gs`](../src/Utilidades.gs) |
| **+ › HTML**, nome `Index` | [`src/Index.html`](../src/Index.html) |
| **+ › HTML**, nome `Estilos` | [`src/Estilos.html`](../src/Estilos.html) |
| **+ › HTML**, nome `Dominio` | [`src/Dominio.html`](../src/Dominio.html) |
| **+ › HTML**, nome `Nucleo` | [`src/Nucleo.html`](../src/Nucleo.html) |
| **+ › HTML**, nome `Componentes` | [`src/Componentes.html`](../src/Componentes.html) |
| **+ › HTML**, nome `Folhas` | [`src/Folhas.html`](../src/Folhas.html) |
| **+ › HTML**, nome `TelaInicio` | [`src/TelaInicio.html`](../src/TelaInicio.html) |
| **+ › HTML**, nome `TelaMes` | [`src/TelaMes.html`](../src/TelaMes.html) |
| **+ › HTML**, nome `TelaPlanilhaAjustes` | [`src/TelaPlanilhaAjustes.html`](../src/TelaPlanilhaAjustes.html) |
| **+ › HTML**, nome `FolhaLancamento` | [`src/FolhaLancamento.html`](../src/FolhaLancamento.html) |
| **+ › HTML**, nome `FolhaCategoria` | [`src/FolhaCategoria.html`](../src/FolhaCategoria.html) |
| **+ › HTML**, nome `FolhaMes` | [`src/FolhaMes.html`](../src/FolhaMes.html) |
| **+ › HTML**, nome `FolhaDados` | [`src/FolhaDados.html`](../src/FolhaDados.html) |
| **+ › HTML**, nome `App` | [`src/App.html`](../src/App.html) |

O **+** fica ao lado da palavra *Arquivos*, na coluna da esquerda do editor. Os nomes precisam ser exatamente os da tabela, com maiúscula e sem `.gs` nem `.html` (o editor acrescenta sozinho). Cada arquivo novo já vem com algumas linhas de exemplo: apague tudo antes de colar. Salve com `Ctrl+S`.

**Opcional, mas recomendado:** em **Configurações do projeto** (engrenagem), marque *Mostrar o arquivo de manifesto "appsscript.json" no editor* e cole nele o [`src/appsscript.json`](../src/appsscript.json). Isso fixa o fuso horário e a permissão mínima.

### 4. Publicar

1. **Implantar › Nova implantação**.
2. Na engrenagem ao lado de *Selecione o tipo*, escolha **App da Web**.
3. Preencha:
   - **Executar como:** Eu
   - **Quem pode acessar:** Somente eu
4. **Implantar**.

> Use sempre **Somente eu**. Com "Qualquer pessoa", quem tivesse o endereço veria e alteraria seus dados.

### 5. Autorizar

Na primeira vez o Google pede permissão:

1. **Autorizar acesso** e escolha sua conta.
2. Aparece *"O Google não verificou este app"*. Clique em **Avançado › Acessar (não seguro)**. O aviso é padrão para scripts pessoais: o código é o que você colou.
3. **Permitir.** A permissão é só para esta planilha.

### 6. Abrir

Copie o **URL do app da Web** (termina em `/exec`) e abra. No primeiro acesso você escolhe um nome e um modelo de categorias, ou importa um backup. A instalação à mão começa no azul; a cor pode ser trocada em **Ajustes › Geral**.

Guarde esse endereço: é ele que você vai abrir sempre. Se perder, ele aparece de novo em **Implantar › Gerenciar implantações**.

No topo do app aparece uma faixa cinza: *"Este aplicativo foi criado por um usuário do Google Apps Script"*. É normal. O Google mostra essa faixa em todo app feito com Apps Script, e o "usuário" é você.

- **No celular:** abra o mesmo endereço, entre com a mesma conta Google e use **Adicionar à tela inicial** (Chrome: menu ⋮; Safari: Compartilhar). Fica um ícone como o de um aplicativo. No Android ele usa a cor escolhida; no iPhone, o ícone é do Safari e não acompanha a cor.
- **Atalho para lançar direto:** acrescente `?novo=1` ao endereço para abrir já na tela de lançamento. Veja os outros atalhos em [USAR.md](USAR.md#atalhos).

**Próximo passo:** [USAR.md](USAR.md) explica as telas e o dia a dia. Para experimentar com dados de mentira antes, veja abaixo.

## Experimentar com dados de exemplo (opcional)

São um ano de dados fictícios, bons para ver as telas cheias.

1. **Antes, guarde o seu estado atual:** no app, **Ajustes › Seus dados › Baixar backup (JSON)**.
2. Abra [`exemplos/dados-exemplo.json`](../exemplos/dados-exemplo.json) no GitHub e clique em **Download raw file** (ícone de seta para baixo, no canto superior direito).
3. No app: **Ajustes › Seus dados › Importar backup**, escolha o arquivo de exemplo e **Substituir tudo**.

Para voltar ao seu estado: **Ajustes › Seus dados › Importar backup**, escolha o arquivo do passo 1 e **Substituir tudo**.

## Atualizar o código depois

O app avisa quando há versão nova (uma faixa na **Visão geral**, conferida no máximo uma vez a cada 5 minutos ao abrir o app, ao voltar para a aba e com ele aberto). Em **Ajustes › Atualizações**:

- **Atualizar para X** abre o instalador, que guarda uma cópia de segurança e troca o código em um clique, no mesmo endereço.
- **Atualizar à mão…** mostra o passo a passo para colar cada arquivo no editor.

Os dois valem para quem instalou pelo instalador e para quem instalou à mão. Os dados não são tocados. Detalhes e como voltar atrás em [ATUALIZAR.md](ATUALIZAR.md). Quem instalou à mão, antes do instalador, começa em [Instalei à mão](ATUALIZAR.md#instalei-à-mão-antes-do-instalador).

A versão 3.8.0 não muda a instalação: a aba `caixinha` é opcional e só nasce na primeira gravação. O escopo continua `spreadsheets.currentonly`.

## Problemas comuns

**"Não é possível abrir o arquivo neste momento" ou "Desculpe, não foi possível abrir o arquivo".** Acontece quando o navegador está logado em mais de uma conta Google ao mesmo tempo, e o Google escolhe a conta errada. Abra o endereço numa janela anônima e entre só com a conta dona da planilha. Outra opção é usar um perfil do navegador só com essa conta.

**"Este app está bloqueado" ou não aparece a opção "Avançado".** A conta é de empresa ou de escola, e o administrador bloqueia scripts pessoais. Use uma conta Gmail pessoal.

**A página do instalador diz para ligar a API.** Abra <https://script.google.com/home/usersettings>, ligue a chave **API Google Apps Script**, volte à página do instalador. Ela confere sozinha ao voltar para a aba; se não avançar, clique em **Já liguei**.

**Tela branca ou "função não encontrada".** Algum arquivo HTML está com nome diferente de `Index`, `Estilos` ou `App`.

**Erro de sintaxe ao salvar, ou o app abre pela metade.** Algum arquivo foi colado incompleto, ou sobrou o código de exemplo do editor. Apague tudo do arquivo e cole de novo usando o botão **Copy raw file** (veja [Como copiar um arquivo do GitHub](#como-copiar-um-arquivo-do-github)).

**Abri o endereço no celular e pediu para entrar.** Entre com a mesma conta Google da planilha. O acesso é "Somente eu", então outra conta não abre.

**"Não consegui abrir a planilha".** No editor do Apps Script, rode a função `carregar` uma vez pelo botão *Executar*. Isso dispara a autorização que ficou pendente.

**Editei a planilha à mão.** Pode editar. O app percebe a mudança quando você volta para a aba dele, e cada gravação do app parte do que está na planilha naquele momento.

**Quero voltar a uma versão antiga dos dados.** No Google Sheets: **Arquivo › Histórico de versões**. Em **Ajustes › Seus dados › Baixar backup** o app também gera um JSON completo.
