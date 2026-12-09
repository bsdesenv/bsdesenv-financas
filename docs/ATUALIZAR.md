<!-- cobre: instalador/Index.html, instalador/Codigo.gs, src/Codigo.gs, src/Dados.gs, src/Operacoes.gs, src/Cadastros.gs, src/Utilidades.gs, src/Dominio.html, src/Nucleo.html, src/Componentes.html, src/Folhas.html, src/TelaInicio.html, src/TelaMes.html, src/TelaPlanilhaAjustes.html, src/FolhaLancamento.html, src/FolhaCategoria.html, src/FolhaMes.html, src/FolhaDados.html, src/App.html -->
# Atualizar

## Instalei à mão (antes do instalador)

Se você copiou os arquivos à mão, siga estes passos. Pode ser no celular ou no computador. Seus dados ficam na planilha.

1. Abra o site **financas.bsdesenv.com.br** e toque em **Já uso o Finanças**, lá embaixo.
2. Autorize com a mesma conta Google da planilha.
3. Cole o link da planilha. Para achar: abra a planilha (no app antigo, **Ajustes › Abrir a planilha**) e toque em ⋮ › **Compartilhar** › **Copiar link**.
4. Toque em **Criar o app novo** e espere aparecer "Pronto! O app novo está ligado à sua planilha".
5. Abra o endereço novo, ponha na tela inicial e apague o atalho do app antigo.
6. Antes de ler seus dados, o app novo faz sozinho uma cópia da planilha no seu Drive: "Finanças — cópia antes da X.Y.Z (dd/mm/aaaa)".

**Não exclua o projeto do app antigo** em script.google.com. Ele está ligado à mesma planilha, e o Google apaga a planilha junto, sem volta. Basta apagar o atalho. A última tela do **Já uso o Finanças** e o cartão do app novo repetem esse aviso.

No computador, quem quer manter o endereço atual usa **Manter o endereço atual (no computador)** e cola o endereço do editor do Apps Script.

### Se não der certo

Em todos estes casos, nada na sua planilha foi alterado ou apagado.

- **"Não achei o link de uma planilha"** ou **"Esse link não é de uma planilha do Google"**: copie o link de novo pelo menu ⋮ › **Compartilhar** › **Copiar link**. Ele começa com `https://docs.google.com/spreadsheets/`.
- **"Esse é o endereço do editor do Apps Script"**: cole o link da planilha, não o do editor. Para manter o endereço atual, use **Manter o endereço atual (no computador)**.
- **"Essa planilha está na lixeira do Drive"**: restaure a planilha no Drive e tente de novo.
- **"Falta autorizar o instalador"**: recarregue a página e marque todas as permissões.
- **"Ligue a API do Apps Script"**: abra `script.google.com/home/usersettings`, ligue a **API Google Apps Script** e tente de novo.
- **"O arquivo … do seu projeto declara …, nome que o código novo do Finanças também usa"**: um arquivo seu no projeto tem uma `function`, `var`, `let`, `const` ou `class` com o mesmo nome de uma do app. Nada foi alterado. Abra **Extensões › Apps Script**, renomeie ou apague essa declaração no arquivo citado e tente de novo.
- **"A atualização não terminou"**: tente de novo. O instalador reaproveita o que já criou.
- **"Esta planilha não parece ser do Finanças"** (no app novo): o link era de outra planilha. Volte ao site e cole o link da planilha que o app antigo abre.
- **"Só leitura"** (no app novo): o app não conseguiu fazer a cópia de segurança, por exemplo com o Drive cheio. Dá para ver tudo, mas não lançar. Libere espaço e toque em **Tentar de novo**.

## Da versão 2 em diante

Na 2.7.0 o próprio app avisa quando há versão nova. No máximo uma vez a cada 5 minutos — ao abrir o app, ao voltar para a aba e com ele aberto — ele consulta o arquivo público de versões no GitHub (só esse arquivo, sem enviar dados) e mostra uma faixa na **Visão geral** quando há versão nova. Dá para desligar a consulta em **Ajustes › Atualizações › Sobre e privacidade**.

Em **Ajustes › Atualizações**, a ação principal é **Atualizar para X**. Em **Outras formas** ficam **Atualizar à mão…** e **Verificar agora**. **Sobre e privacidade** fica recolhido.

Quando há versão nova, a **Visão geral** mostra a faixa **Versão X disponível**, com **Ver novidades** e ✕. Fechar a faixa não a traz de volta para essa versão.

As duas formas de atualizar são estas:

- **Atualizar para X:** abre o instalador já apontando para o seu projeto. Em um clique ele guarda uma cópia de segurança (uma versão do projeto) e troca o código, mantendo o mesmo endereço. O link leva só o ID do projeto e da implantação, nenhum dado seu. Na primeira vez o Google pede para autorizar o instalador, como em [INSTALAR.md](INSTALAR.md#instalar-com-o-instalador-recomendado).
- **Atualizar à mão…:** abre um passo a passo que copia cada arquivo da versão nova, conferido por SHA-256, para você colar no editor, salvar e publicar uma **Nova versão** na implantação existente. Não pede permissão nova.

As duas valem para quem instalou pelo instalador e para quem instalou à mão (o instalador reconhece o arquivo `Código.gs` do guia manual). O endereço e os dados não mudam. A cor do app também: é a chave `cor` da `config` e continua valendo. Se a sua versão já for a mais nova, o instalador avisa e não escreve nada.

**Pelo instalador.** A tela mostra o nome do projeto, a versão atual → nova, as novidades e o que fica: seus dados (inclusive a cor do app), o endereço e os arquivos seus. O progresso tem 4 etapas: **Conferir o código**, **Guardar a cópia**, **Trocar o código** e **Publicar**.

**Código antigo repetido e acesso.** O instalador reconhece o Finanças em qualquer arquivo de código do projeto (por exemplo `Code`, nome que o editor em inglês dá ao arquivo). Se há uma cópia antiga do código em outro arquivo, ela sai na troca e a cópia de segurança a guarda; a tela diz quais arquivos saíram. Se o acesso do app da Web não estava em **Somente eu**, a tela avisa, sem impedir a atualização.

**Faltou uma permissão.** Se alguma caixa ficou desmarcada na tela do Google, o instalador percebe antes de escrever e **Tentar de novo** volta ao passo **Autorizar**, que pede só o que falta; nada do seu projeto muda.

**Voltar atrás.** Depois de atualizar, ou ao abrir o instalador num projeto que tem cópia, **Voltar para a versão anterior** pede confirmação na própria tela e volta para a cópia guardada antes de atualizar. Depois, a tela oferece **Atualizar de novo**. Também dá para voltar pela implantação: em **Implantar › Gerenciar implantações › ✏️**, escolha a versão anterior e implante.

**Depois de atualizar.** Ao voltar ao app, ele avisa **Atualizado para X**, com o botão **Recarregar**. Na primeira abertura da versão nova, mostra uma vez **O que mudou na X**.

**Atualizar à mão no celular.** A folha avisa que o passo a passo precisa de computador. O contador mostra **n de m copiados**.

Para atualizar sem o aviso, cole os arquivos novos por cima dos antigos em **Extensões › Apps Script**, salve com `Ctrl+S` e publique em **Implantar › Gerenciar implantações › ✏️ › Versão: Nova versão › Implantar**. Não use *Nova implantação*: ela gera outro endereço. Se aparecer "Selecione um projeto para abrir", escolha **Finanças**.

## Da versão 1 para a 2

A versão 2 lê **as mesmas quatro abas, com as mesmas colunas** da versão 1 (`lancamentos`, `categorias`, `orcamento`, `config`). Atualizar é trocar o código: não há migração, e os lançamentos que você já fez continuam valendo.

## O que continua igual

- Todos os lançamentos, categorias e valores de orçamento, exatamente onde estão.
- Todos os meses continuam calculados a partir das mesmas abas. A regra das contas mudou na 2.8.0 (veja "Da 2.7 para a 2.8").
- O endereço do app, se você atualizar pela implantação existente (passo 4).

## O que muda

- O **titular** vira o **nome do controle** (dá para trocar em Ajustes › Geral).
- O **orçamento** passa a se chamar **plano**. Até a 2.7, a regra das contas era a da versão 1: vale o que foi lançado e, numa categoria sem lançamento, o plano. A 2.8.0 mudou essa regra (veja "Da 2.7 para a 2.8").
- Editar a planilha à mão passa a ser seguro: o app grava operações sobre o que está na planilha e percebe as edições.

## Da 2.8 para a 3.0

A 3.0 muda o **Início**, que agora se organiza por perguntas, e traz o **fechamento do mês**, a **escolha do mês** e os **dados de exemplo**. A fonte DM Sans passa a vir com o app.

Nos dados, aparece só uma linha nova por mês fechado, na aba `config` (`fechado:AAAA-MM`, com a sobra realizada). A 2.8 preserva essas linhas se você voltar.

**Voltar para a 2.8.1:** reimplante o código dela no mesmo endereço. Os dados continuam válidos.

## Da 3.0 para a 3.1

A 3.1 traz contas que se repetem todo mês, parcelas, o transporte da sobra e a importação de extrato. Nada muda para quem não usa essas telas.

- **Aba nova, sozinha.** A aba `recorrencias` só aparece na planilha quando você grava a primeira conta que se repete. Você não precisa criá-la, e as outras abas não ganham colunas. Na `config` entram as linhas `pular:AAAA-MM:id` (uma conta que "não vem" num mês) e `categoriaSobra` (a categoria da sobra levada de um mês para o outro).
- **Backup.** O arquivo passa a levar as recorrências e essas chaves. Um backup da 3.1 importado numa versão anterior perde o que ela não conhece, sem aviso: importe-o só na 3.1 ou mais nova.
- **Importar extrato** é feito no navegador: o arquivo não vai para a planilha nem para fora do aparelho, e só os lançamentos que você marcar são gravados.

**Voltar para a 3.0:** reimplante o código dela no mesmo endereço. A 3.0 não lê nem regrava a aba `recorrencias` e preserva as linhas novas da `config`: os dados continuam válidos, mas as contas que se repetem deixam de contar enquanto você estiver nela. As parcelas e a sobra levada continuam, porque são lançamentos comuns.

## Da 3.1 para a 3.2

Nada a fazer. A aba `cartoes` aparece sozinha quando você cadastrar o primeiro cartão.

## Se o app não abrir depois de atualizar

A atualização troca só o código. A planilha e os dados ficam como estavam. Para voltar a usar o app:

1. Abra a planilha e vá em **Extensões › Apps Script**. Se aparecer "Selecione um projeto para abrir", escolha **Finanças**.
2. Em **Implantar › Gerenciar implantações**, clique em ✏️ e, em **Versão**, escolha a anterior (quem atualizou pelo instalador vê **Cópia antes de atualizar para X**). Clique em **Implantar**. O endereço continua o mesmo.
3. Abra o app. Quando sair a correção, a **Visão geral** mostra a faixa de versão nova: atualize por ela.

**Pelo instalador (a partir da 3.8.2).** Se o app não abrir, aparece uma página de recuperação: os dados na planilha estão intactos e o botão **Corrigir pelo instalador** leva ao instalador já com o seu projeto. Se nem essa página abrir (versões anteriores à 3.8.2), abra o instalador, vá em **Já tem o Finanças e ele não abre?** e cole o ID do script ou o endereço do editor do Apps Script. O ID está na planilha, em **Extensões › Apps Script › ⚙️ Configurações do projeto › ID do script**. O instalador oferece atualizar para a versão mais recente ou voltar para a cópia anterior.

**3.8.0.** Quem atualizou para a 3.8.0 viu *Nenhum arquivo HTML com o nome FolhaCaixinha foi encontrado*. Faça os passos 1 e 2 e atualize para a 3.8.1 ou mais nova, que corrige. Desde então, nenhuma versão chega ao GitHub sem antes ser instalada e atualizada num ensaio automático que abre o app com o que o instalador grava.

## Da 3.7 para a 3.8

A 3.8.0 acrescenta a **caixinha**: uma aba opcional `caixinha`, criada só na primeira gravação. A atualização não migra nem apaga dados; quem não usa a caixinha não vê diferença. O backup passa ao formato 4, e a importação aceita os formatos 1 a 4.

## Da 2.7 para a 2.8

A 2.8.0 muda as contas do mês, não os dados. Nenhuma aba nem coluna nova.

- **Disponível:** renda do mês − o que já saiu − o que ainda está reservado (contas a pagar, o que falta guardar e o que resta dos planos). Gastar dentro de um plano não muda o disponível; receber parte de uma renda prevista também não.
- **Meses que já passaram:** mostram a sobra realizada, só com o que foi lançado. Planos que ficaram sem lançamento aparecem à parte.
- **Encerrar uma categoria no mês** ("Quitar", "Encerrar no mês", "Não vem mais") grava uma linha `encerrada:AAAA-MM:categoria` na aba `config`.
- Na primeira abertura, quem já usava o app vê o disponível pela regra antiga e pela nova.

**Voltar para a 2.7.1:** reimplante o código da 2.7.1 no mesmo endereço (ou use a cópia de segurança que o **Atualizar agora** guarda). Os dados continuam válidos: a 2.7.1 preserva as linhas `encerrada:` da aba `config` e simplesmente as ignora, e os números voltam a seguir a regra antiga. Não volte para a versão 1: ela regrava todas as abas.

## Passo a passo

**0. Feche o app em todos os aparelhos** (computador e celular). Uma aba antiga aberta tentaria gravar com o código velho e mostraria erro.

**1. Guarde uma cópia (recomendado).** Na planilha: **Arquivo › Fazer uma cópia**. Em caso de dúvida, é só voltar a ela.

**2. Abra o editor:** na planilha, **Extensões › Apps Script**. Se aparecer "Selecione um projeto para abrir", escolha **Finanças**.

**3. Troque os arquivos:**

| No editor | O que fazer |
|---|---|
| `Código.gs` | apague tudo e cole [`src/Codigo.gs`](../src/Codigo.gs) |
| `Dados` (novo) | **+ › Script**, nome `Dados`, cole [`src/Dados.gs`](../src/Dados.gs) |
| `Operacoes` (novo) | **+ › Script**, nome `Operacoes`, cole [`src/Operacoes.gs`](../src/Operacoes.gs) |
| `Cadastros` (novo) | **+ › Script**, nome `Cadastros`, cole [`src/Cadastros.gs`](../src/Cadastros.gs) |
| `Utilidades` (novo) | **+ › Script**, nome `Utilidades`, cole [`src/Utilidades.gs`](../src/Utilidades.gs) |
| `Index` | apague tudo e cole [`src/Index.html`](../src/Index.html) |
| `Estilos` (novo) | **+ › HTML**, nome `Estilos`, cole [`src/Estilos.html`](../src/Estilos.html) |
| `Dominio` (novo) | **+ › HTML**, nome `Dominio`, cole [`src/Dominio.html`](../src/Dominio.html) |
| `Nucleo` (novo) | **+ › HTML**, nome `Nucleo`, cole [`src/Nucleo.html`](../src/Nucleo.html) |
| `Componentes` (novo) | **+ › HTML**, nome `Componentes`, cole [`src/Componentes.html`](../src/Componentes.html) |
| `Folhas` (novo) | **+ › HTML**, nome `Folhas`, cole [`src/Folhas.html`](../src/Folhas.html) |
| `TelaInicio` (novo) | **+ › HTML**, nome `TelaInicio`, cole [`src/TelaInicio.html`](../src/TelaInicio.html) |
| `TelaMes` (novo) | **+ › HTML**, nome `TelaMes`, cole [`src/TelaMes.html`](../src/TelaMes.html) |
| `TelaPlanilhaAjustes` (novo) | **+ › HTML**, nome `TelaPlanilhaAjustes`, cole [`src/TelaPlanilhaAjustes.html`](../src/TelaPlanilhaAjustes.html) |
| `FolhaLancamento` (novo) | **+ › HTML**, nome `FolhaLancamento`, cole [`src/FolhaLancamento.html`](../src/FolhaLancamento.html) |
| `FolhaCategoria` (novo) | **+ › HTML**, nome `FolhaCategoria`, cole [`src/FolhaCategoria.html`](../src/FolhaCategoria.html) |
| `FolhaMes` (novo) | **+ › HTML**, nome `FolhaMes`, cole [`src/FolhaMes.html`](../src/FolhaMes.html) |
| `FolhaDados` (novo) | **+ › HTML**, nome `FolhaDados`, cole [`src/FolhaDados.html`](../src/FolhaDados.html) |
| `App` (novo) | **+ › HTML**, nome `App`, cole [`src/App.html`](../src/App.html) |

Para copiar cada arquivo inteiro, use o botão **Copy raw file** do GitHub (veja [Como copiar um arquivo do GitHub](INSTALAR.md#como-copiar-um-arquivo-do-github)). Salve com `Ctrl+S`. O manifesto [`src/appsscript.json`](../src/appsscript.json) é opcional (veja o passo 3 de [INSTALAR.md](INSTALAR.md)).

**4. Publique uma nova versão no mesmo endereço:** **Implantar › Gerenciar implantações › ✏️ › Versão: Nova versão › Implantar**.

Não use *Nova implantação*: ela gera outro endereço.

**5. Autorize de novo, se o Google pedir.** A versão 2 pede menos permissão ("somente esta planilha"), e o Google pode querer confirmar.

**6. Abra o app.** Seus dados aparecem como estavam. Confira um mês fechado na **Planilha** contra o que você via antes. Se algo der erro, veja os [problemas comuns](INSTALAR.md#problemas-comuns).

As telas novas estão explicadas em [USAR.md](USAR.md).

## Voltar atrás

Em **Implantar › Gerenciar implantações › ✏️**, escolha a versão anterior e implante. Os dados não mudam de formato, então a versão 1 continua lendo tudo, inclusive o que foi lançado pela versão 2.
