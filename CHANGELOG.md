## 3.11.6 — 2026-12-10

### Mudou
- **Ritmo por projeção.** "Acima do ritmo" acende quando o gasto no ritmo atual projeta passar do plano no fim do mês (a partir de 25% do mês), no lugar dos 12 pontos percentuais.
- **Plano do mês só de variáveis.** O ritmo do Plano do mês compara só as categorias variáveis; conta fixa paga no início do mês não pinta "Acima do ritmo". O herói segue a mesma regra.
- **Barra sem plano listrada.** Categoria com gasto e sem plano deixa de aparecer com a barra cheia; o preenchimento fica listrado.

## 3.11.5 — 2026-12-10

### Mudou
- **Ordem dos cartões no Início do celular.** Agora: **Onde foi**, **Últimos lançamentos**, **O que falta pagar**, **Plano do mês**, **Sobra mês a mês**, **Avisos** e **Caixinha** por último. No computador, a composição não muda.
- **Legenda no resumo do herói.** Cada linha ganha o pontinho da cor do seu pedaço na barra: azul em **Já saiu**, âmbar junto de **reservado** e verde em **Disponível**.
- **Fim da página no celular.** O vão entre o último card e a barra de navegação fica igual ao vão entre os cartões (12 px), em todas as telas.

## 3.11.4 — 2026-12-10

### Corrigido
- **Cor do resumo do herói.** O valor de **Já saiu + reservado** no celular pintava com a cor do reservado, mas o número é quase todo "já saiu" (azul na barra). Ele fica em cor neutra, que não pertence a nenhum segmento; **Disponível** segue na cor do próprio segmento.

## 3.11.3 — 2026-12-10

### Mudou
- **Onde foi no celular.** A legenda do donut mostra as 3 maiores saídas e **Demais categorias**, no acabamento do mockup; no computador seguem as 6 barras.
- **Cores das categorias.** Paleta mais viva — azul, roxo, teal, laranja, verde, fúcsia, coral e limão — e **Demais categorias** com cinza próprio, que não repete mais a cor de uma categoria.
- **Topo do celular sem quebras.** No herói do mês passado, os valores não se quebram no meio e **Fechar {mês}** fica em linha própria à direita; no **Onde foi**, o cabeçalho leva o mês para a linha de baixo quando o título é comprido, a legenda não quebra nomes e o donut volta a ser menor no celular (regras que a ordem do CSS anulava). A dica de rodapé vira texto puro, sem a seta que sugeria acordeão.

## 3.11.2 — 2026-12-09

### Mudou
- **Início no computador.** A Caixinha fica abaixo de **O que falta pagar**, na coluna direita; nomes de categoria aparecem completos em até duas linhas; o cartão de contas mostra até quatro itens, com o resto em **Ver todos**. O herói ganha a barra de composição em qualquer tamanho de tela, a dica de imprevistos vira uma faixa no pé do cartão e o anel ancora no topo.
- **Plano do mês.** As categorias ficam em linhas compactas — nome e valores na mesma linha, estado e percentual do plano nas pontas da linha de baixo —, sem ícone nem média; no computador, todas as categorias aparecem (o corte em seis saiu). A meta de economia vira uma faixa com a explicação à esquerda e a meta em negrito à direita.
- **Mês em telas largas.** Acompanhar distribui os grupos em duas colunas a partir de 1440 px, mantendo uma coluna em janelas menores.

## 3.11.1 — 2026-12-09

### Corrigido
- **Topo da caixinha sem quebra.** Sobra do ano, guardado da meta e renda extra viram linhas de largura inteira; rótulo e valor ficam em uma linha só no celular.
- **Guardar direto na meta.** Quando falta valor para a meta de economia, o **Plano do mês** mostra **Guardar R$ …** e lança a transferência do que falta, com o vínculo na caixinha e Desfazer.
- **Máscara no Lançar aqui.** O campo **Valor** do painel da categoria, inclusive Guardar, usa a máscara de centavos e lança um valor por vez; vários valores continuam no **Novo lançamento** no computador.

## 3.11.0 — 2026-12-09

### Adicionado
- **Guardado da meta na caixinha.** O valor confirmado como guardado (não a meta) entra na caixinha com o selo **Guardado**; editar ou apagar o lançamento acompanha, e o Desfazer devolve os dois. Só os guardados confirmados a partir desta versão entram; os antigos não são migrados.
- **Resgate em três origens.** O resgate consome sobra do ano → guardado da meta → dinheiro de fora; a prévia e o item mostram a parte do guardado, e o topo da caixinha ganha **Guardado da meta**.

### Corrigido
- **Aviso de versão nova sozinho.** O app confere o arquivo de versões no GitHub a cada 5 minutos, ao abrir e ao voltar para a aba, em vez de uma vez por hora: a bolha em **Ajustes** e a faixa na **Visão geral** aparecem sozinhas depois da publicação, sem precisar abrir **Ajustes**.
- **Guardar negativo.** A categoria de economia não aceita valor negativo; retirada só pelo **Resgatar**. Editar ou apagar um guardado que deixaria a caixinha negativa é recusado com a orientação de ajustar os resgates.
- **Categoria Guardar criada pela meta.** Ao criar a categoria de economia pela meta, o app passa a fixá-la na planilha, para o guardado confirmado entrar na caixinha; o Desfazer limpa a escolha antes de apagar.

## 3.10.1 — 2026-12-08

### Corrigido
- **Descrição no celular.** Ao tocar em Descrição, o teclado de dígitos sai de cena e o campo ocupa a folha com o teclado do sistema. O campo fica no topo, a folha acompanha a área visível e o teclado deixa de piscar; Enter ou o check conclui a descrição sem salvar, e Salvar continua gravando quando você manda.
- **Caixinha à mão no Início.** O cartão **Caixinha** aparece no mês atual mesmo sem movimento, com R$ 0,00 e o convite **Guardar**; nos meses passado e futuro, continua aparecendo só quando há movimento. O toque abre a folha, onde o primeiro valor é lançado.
- **Ajustar o guardado da meta.** O valor guardado na meta de economia ganha o link **Ajustar**, que abre a categoria Guardar com os lançamentos do mês para editar ou apagar a transferência; sem guardado, o link não aparece.
- **Lista da categoria.** A folha de uma categoria mostra todos os lançamentos do mês; antes, em tela menor, a lista encolhia e cortava os últimos registros. Agora a folha rola e a lista mantém a altura natural.

## 3.10.0 — 2026-12-08

### Adicionado
- **Cor do app por instalação.** Cinco paletas — Azul, Verde, Dourado, Laranja e Rosa — escolhidas na instalação e trocáveis em **Ajustes › Geral**. A mesma conta pode ter o Finanças pessoal e o da empresa com cores diferentes.
- **Ícone do atalho na cor escolhida (Android).** O favicon da instalação segue a cor e vira o ícone do atalho criado no Android; trocar a cor depois pede refazer o atalho. No iPhone o app fica colorido, mas o ícone do atalho não acompanha.

### Mudou
- **Aviso da troca de cor.** No modo celular, a troca avisa que o ícone do atalho só acompanha ao refazer o atalho; no PC, a cor muda sem aviso.
- **Escolha local, sem telemetria.** O instalador só leva a cor no endereço do app do próprio usuário; nenhuma chamada ao servidor recebe a escolha, e o app guarda a preferência na planilha.

## 3.9.1 — 2026-12-08

### Corrigido
- **Cartão do atalho depois de recarregar.** Se a página recarrega ou fecha enquanto o app faz a cópia de segurança, o cartão "Apague o atalho do app antigo e use este" aparece ao abrir de novo, até 10 minutos depois da cópia.
- **Aviso para não excluir o app antigo.** O cartão do atalho e a última tela do **Já uso o Finanças** avisam: não exclua nada em script.google.com, porque o Google apaga a planilha junto, sem volta.
- **Uma cópia só, com duas janelas.** A marca da cópia vai para a planilha antes de liberar a próxima janela, que assim não copia de novo.

### Mudou
- **Site.** O botão **Já uso o Finanças** fica só no fim da página; o topo volta a ter só **Começar a instalação**.

## 3.9.0 — 2026-12-08

### Adicionado
- **Cópia de segurança a cada versão.** Na primeira abertura de cada versão nova, antes de ler ou gravar qualquer coisa, o app confere as abas e copia a planilha para o seu Drive, com o nome "Finanças — cópia antes da X.Y.Z (dd/mm/aaaa)". É uma cópia por versão; apague as antigas quando quiser. Se a cópia falhar (Drive cheio, por exemplo), o app abre só para ver, mostra o motivo e oferece **Tentar de novo**. Planilha com dados e sem as abas do Finanças é recusada sem gravar nada, e planilha vazia é instalação nova, sem cópia.
- **Cartão do atalho.** Na primeira abertura de um endereço novo do app, em planilha que já tinha dados, aparece uma vez: "Apague o atalho do app antigo e use este".
- **Já uso o Finanças.** Quem instalou à mão, antes do instalador, atualiza pelo site, também no celular: toca em **Já uso o Finanças**, cola o link da planilha e o instalador cria um app novo ligado a ela, sem mexer nos dados. Se algo falhar, a planilha nunca vai para a lixeira, e uma nova tentativa reaproveita o que já foi criado.
- **Atualização protegida.** Para manter o endereço, o instalador acha o Finanças em qualquer arquivo do projeto e tira o código antigo repetido. Se um arquivo seu repete um nome do código novo, ele recusa sem mexer em nada. Também avisa quando o app não está com acesso "Somente eu".

### Mudou
- **Tolera o que o app antigo (2.x) deixa.** Categoria apagada que segue na economia (Guardar), na sobra, no resgate ou numa recorrência some da visão sem mexer na planilha, e resgate negativo ou saldo da caixinha já negativo não travam a caixinha nem o fechamento do mês: só não deixam o saldo piorar.

## 3.8.2 — 2026-12-07

### Adicionado
- **Página de recuperação.** Se o app não conseguir montar a página depois de uma atualização, em vez do erro seco do Google aparece uma página com a garantia de que os dados da planilha estão intactos, o botão **Corrigir pelo instalador** (que já leva o ID do projeto), o passo a passo e o detalhe do erro.
- **Instalador sem o app.** Quem não consegue abrir o app cola o ID do script (ou o endereço do editor do Apps Script) na tela inicial do instalador, em **Já tem o Finanças e ele não abre?**, e segue para a correção.

### Mudou
- **Ensaio automático antes de publicar.** Toda versão passa antes por um ensaio automático de instalação e atualização, que abre o app com o que o instalador grava; o ensaio reprova também a página de recuperação.

## 3.8.1 — 2026-12-07

### Corrigido
- **Atualização da 3.8.0 quebrava o app.** A lista de arquivos do `versao.json` não tinha o `FolhaCaixinha.html`, novo na 3.8.0: o instalador gravava o projeto sem ele e o app abria com "Nenhum arquivo HTML com o nome FolhaCaixinha foi encontrado". A lista passa a ter o arquivo, um teste cobra que todo arquivo de `src/` esteja nela, e a atualização à mão aceita até 40 arquivos.
- **Aviso de versão nova em até 1 h.** O resultado da consulta ao arquivo de versões fica guardado por 1 h, não mais por 24 h: quem está com o app aberto, ou já o abriu no dia, vê a versão nova até uma hora depois da publicação. Instalações anteriores à 3.8.1 seguem com 24 h até atualizar; **Ajustes › Atualizações › Verificar agora** mostra na hora.

## 3.8.0 — 2026-12-07

### Adicionado
- **Caixinha.** No fechamento, a sobra do mês pode ser guardada à parte, com saldo próprio, lançamentos e resgates. A caixinha fica fora do disponível, da sobra, da meta, das médias e dos totais do ano; **Levar** e **Caixinha** são destinos exclusivos.
- **Resgate da caixinha.** Resgatar leva o dinheiro ao mês escolhido como um lançamento **Resgate Caixinha**. O sistema divide sozinho: a parte que veio da sobra do mesmo ano não conta de novo; o dinheiro de fora ou de anos anteriores conta como renda extra. **Guardar** passa a ser só dinheiro de fora, e o saldo nunca fica negativo em nenhuma data.
- **Cartão da caixinha no Início.** Quando há movimento, o cartão mostra o saldo entre **O que falta pagar** e **Plano do mês**; o mês fechado mostra para onde a sobra foi.
- **Backup formato 4.** Inclui a caixinha; a importação aceita os formatos 1 a 4.

## 3.7.12 — 2026-12-01

### Corrigido
- **Aviso de versão nova com a aba aberta.** O app passa a conferir o arquivo de versões ao voltar para a aba e na verificação periódica, respeitando o intervalo de 24 h. Antes, a consulta só acontecia ao abrir o app: quem ficava com a aba aberta só via a versão nova em **Verificar agora**.

## 3.7.11 — 2026-12-01

### Mudou
- **"O que falta pagar" usa o espaço.** O cartão mostra quantos itens couberem sem passar da altura do herói; o que não couber continua em **Ver todos (n)**. Em telas menores, ficam três. No desktop, redimensionar a janela redistribui os itens.

## 3.7.10 — 2026-12-01

### Mudou
- **"O que falta pagar" mais curto.** O cartão do Início mostra até três itens e, quando há mais, **Ver todos (n)** abre a lista completa na folha — painel lateral no computador, folha de baixo no celular — com os três grupos e os mesmos botões. No desktop, o cartão não cresce mais do que o herói.

## 3.7.9 — 2026-11-30

### Mudou
- **Índice do CSS.** O topo de `Estilos.html` ganhou um índice comentado das seções. Nenhuma regra, seletor, valor ou ordem de cascata muda.

## 3.7.8 — 2026-11-30

### Mudou
- **Folhas, dados e partida em módulos.** Lançamento, categoria, recorrência, cartão, mês, importação e exportação ganharam arquivos próprios; `App.html` ficou com a casca, as ações, o teclado, o histórico e a partida. Nenhum fluxo, texto ou regra muda.

## 3.7.7 — 2026-11-30

### Mudou
- **Telas e primeiro acesso em módulos.** Início, Mês, Planilha, Ajustes, Diagnósticos, atualização e primeiro acesso ganharam arquivos próprios. Nenhuma tela, texto, classe, id ou `data-*` muda.

## 3.7.6 — 2026-11-30

### Mudou
- **Núcleo do front em módulo.** Ponte com o servidor, estado local, operações, fila, sincronização e cálculos do app saíram para `Nucleo.html`. Telas, folhas, ações e partida continuam em `App.html`; nenhuma tela, texto ou regra muda.

## 3.7.5 — 2026-11-30

### Mudou
- **Domínio e componentes em módulos.** As regras puras e a formatação saíram para `Dominio.html`; helpers de interface, ícones, peças de HTML e avisos foram para `Componentes.html`. Nenhuma tela, texto ou regra muda.

## 3.7.4 — 2026-11-30

### Mudou
- **Código do servidor em módulos.** Leitura e gravação das abas, operações, recorrências, cartões, importação e utilitários saíram do arquivo único e ganharam arquivos próprios. Nenhuma tela, operação ou dado muda de comportamento.

## 3.7.3 — 2026-11-29

### Corrigido
- **Instalador confere cada permissão.** Com a tela de consentimento granular do Google, uma permissão desmarcada (como a do Drive) deixava o instalador achar que estava tudo autorizado e a criação da planilha falhava no fim. Agora ele confere permissão por permissão, pede só o que falta e, ao tentar de novo, volta ao passo de autorizar.

## 3.7.2 — 2026-11-29

### Corrigido
- **Setas do mês iguais.** As duas setas do topo usam o mesmo círculo de superfície, no computador e no celular, e o chip Hoje saiu do topo: o seletor de mês já tem Hoje e marca o mês atual.

## 3.7.1 — 2026-11-29

### Corrigido
- **Topo do celular.** O nome acima do mês saiu (fica em Ajustes › Geral) e os meses longos não quebram mais a linha; em telas de 320 px o chip Hoje dá lugar às setas e o Salvo vira ícone. No celular o Salvo agora é só ícone em qualquer largura, com o estado no ícone e na cor.
- **Links do Plano do mês.** Com gasto sem plano, a frase fica numa linha e Planejar pela média e Ver todas as categorias dividem a linha de baixo.
- **Ícone de Gasolina.** Combustível deixou de cair no ícone de gás.

## 3.7.0 — 2026-11-29

### Novo
- **Início com o visual da referência.** Herói em gradiente com o disponível em destaque e "R$" menor; anel de composição em verde, azul e violeta com o percentual disponível no centro; legenda com Renda, Já saiu, Reservado e Disponível; dica que abre a composição.
- **Categorias com ícone e cor.** Cada categoria ganha um ícone pelo nome (mercado, luz, saúde, lazer, combustível, casa, telefone, educação, guardar), com a inicial como reserva; as barras dos planos e do "Onde foi" seguem a cor da categoria, com laranja só quando passa do plano.
- **Avisos em cartão próprio.** O Início separa os avisos em um cartão "Avisos", com "Ver todos" para a tela Mês.
- **Tema no topo e lateral renovada.** Botão de tema claro/escuro ao lado do avatar; lateral com ondas suaves e o rodapé (Salvo, versão e planilha) em moldura escura. O tema claro foi preservado.
- **Celular compacto.** No celular o herói mostra a legenda e a barra de composição no lugar do anel, e as ações ficam alinhadas; as telas internas (Extrato, Planilha, Mês e Ajustes) seguem o mesmo padrão, com o gráfico do ano consertado no celular e no computador.

### Corrigido
- **Barras do gráfico do ano na Planilha.** Fora da grade do Início, as barras ficavam com altura zero; agora aparecem em qualquer tela.

# Changelog

## 3.6.2 — 2026-11-28

### Adicionado
- **Máscara de centavos em todos os campos de valor.** Igual ao teclado do "+" no celular: os dígitos se acomodam da direita para a esquerda enquanto você digita — `15` vira **0,15**, `1563` vira **15,63**. Para digitar R$ 1.500,00, digite `150000`. O sinal de estorno é preservado ao editar. Ficam sem máscara o campo que aceita vários valores no fechamento (`217,93 176,15`) e o de valor do Novo lançamento no computador.

## 3.6.1 — 2026-11-27

### Corrigido
- **Parcelar no celular sem o teclado do sistema.** **Em quantas vezes** agora é uma lista de 2× a 48×, e o painel de parcelas toma o lugar do teclado de dígitos, inteiro e sem rolagem mínima. Em telas baixas, a descrição sai de cena enquanto o painel está aberto. O computador não mudou.

## 3.6.0 — 2026-11-26

### Novo
- **Instalador em passos.** A tela mostra **Passo n de 4** (Autorizar, Ligar a API, Escolher o nome, Instalar). No computador, os passos ficam numa coluna à esquerda; no celular, numa barra no topo, com o botão principal fixo embaixo. Depois de ligar a API, ao voltar à aba o instalador confere sozinho e avança.
- **Progresso de verdade.** Instalar e atualizar mostram cada etapa terminando (conferir o código, criar a planilha ou guardar a cópia, enviar o código, publicar). Se algo falha, a tela diz em que etapa parou, o que foi desfeito e oferece **Tentar de novo**, **Instalar à mão** e o detalhe técnico para copiar.
- **Levar para o celular.** Ao terminar a instalação no computador, um QR code abre o app no celular. No celular, a tela ensina a pôr o app na tela inicial do iPhone e do Android.
- **Voltar para a versão anterior.** Depois de atualizar, o instalador oferece voltar para a cópia guardada antes da atualização, com confirmação na própria tela, e depois **Atualizar de novo**.
- **O app percebe a atualização.** Uma faixa na Visão geral avisa quando há versão nova. Ao voltar ao app depois de atualizar, ele mostra **Atualizado para X** com **Recarregar**, e na primeira abertura mostra uma vez **O que mudou**.
- **Página Antes de começar.** Uma página explica, com desenhos, o que vai acontecer na instalação e o aviso do Google, antes de abrir o instalador.

### Mudou
- **Atualizações com uma ação só.** Em Ajustes › Atualizações, o botão principal é **Atualizar para X**. **Atualizar à mão** e **Verificar agora** ficam em **Outras formas**, e **Sobre e privacidade** fica recolhido. No celular, a atualização à mão avisa que precisa de computador e conta os arquivos copiados.

## 3.5.0 — 2026-11-26

### Novo
- **Fechar o mês de uma vez.** Na folha de fechamento, **Não aconteceu em todas** resolve de uma vez as pendências que sobraram. Com contas de débito automático na lista, o botão diz **Não aconteceu nas demais** e deixa as automáticas para o lote delas. O que foi adiado com **Depois** fica de fora. Um aviso com **Desfazer** devolve todas.

### Mudou
- **A folha explica o que é pendência.** Só as contas que faltam pagar e os planos sem nenhum lançamento entram na lista. Plano com gasto já fecha no que você gastou.

## 3.4.0 — 2026-11-26

### Novo
- **Liberar a sobra.** Quando uma conta vem mais barata ou você não vai gastar mais numa categoria, **Liberar** devolve ao disponível o que faltava do plano. O mês fecha no que você gastou, e o plano continua gravado. O aviso tem **Desfazer**, e **Voltar a reservar** desfaz pela categoria.
- **Liberar direto na composição.** Em **Ver composição**, cada linha de **Contas a pagar** e **Ainda nos planos** tem o botão **Liberar**, e **Liberar todos** libera os planos de uma vez. Tocar no nome abre a categoria.
- **Revisar sobras.** Nos últimos 7 dias do mês, se ainda houver plano reservado, o quadro do disponível mostra **Revisar sobras**, que abre a composição já em **Ainda nos planos**.

### Mudou
- **Um nome só.** **Quitar** e **Encerrar no mês** viraram **Liberar**. Na renda, continua **Não vem mais**.
- **Sem teclado ao abrir uma categoria no celular.** O painel da categoria abre sem pôr o cursor no valor, para o teclado não cobrir o resumo.
- **README mais direto.** A página do projeto mostra o que o app faz e como começar.

## 3.3.0 — 2026-11-26

### Mudou
- **Ajustes em índice.** No celular, Ajustes abre um índice com Geral, Categorias, Cartões, Seus dados, Atualizações e Diagnósticos. Cada item abre a sua seção, com **‹ Ajustes** para voltar. No computador, o índice fica à esquerda e a seção à direita, começando em Geral.
- **Categorias em lista de leitura.** Cada categoria é uma linha com a bolinha da cor, o nome, a quantidade de lançamentos e uma seta. Os selos **Economia** e **Sobra** aparecem onde se aplicam, e cada grupo mostra a contagem (**Fixos · 5**) e **+ Nova em Fixos** (ou no grupo da vez) no fim. Tocar numa categoria abre o painel com Nome, Grupo e **Apagar categoria**.
- **Ordenar com alça e setas.** O modo **Ordenar** mostra subir, descer e uma alça (≡) para arrastar dentro do grupo. Esc durante o arraste devolve a posição, e **Concluir** sai do modo.
- **Motivo de não apagar visível.** Quando não dá para apagar, o painel escreve o motivo abaixo do botão: a categoria tem lançamentos, é a de economia ou leva a sobra.
- **Extrato mais compacto no celular.** Os filtros **Tudo**, **Saídas**, **Rendas** e **Categoria** cabem numa linha só, e **Importar extrato** virou o botão com a seta para cima ao lado da busca.
- **Voltar do aparelho em Ajustes.** No celular, o voltar do navegador sai da seção e volta ao índice de Ajustes.

## 3.2.0 — 2026-11-25

### Novo
- **Cartão de crédito.** Em Ajustes, **Cartões de crédito** cadastra o cartão com dia de fechamento, dia de vencimento e limite (opcional). Cada compra entra na fatura do mês em que ela é paga, e a fatura aparece no Mês, com o total e os lançamentos. Cartão com lançamentos não se apaga: arquive-o, e a fatura continua no Mês.
- **Compra no cartão.** No **Novo lançamento** de um gasto, **Pago com** escolhe o cartão, e **Parcelar** divide a compra em parcelas nas faturas dos meses seguintes. A data real da compra não fica guardada: vale o mês em que a fatura é paga.
- **Diagnósticos.** Em Ajustes, mostra a versão, a revisão, a fila de envio, a última sincronização, as operações recusadas e os sinais da planilha. O texto copiado traz só contagens e datas, sem nomes, descrições ou valores.
- **Imprimir o mês.** A tela Mês sai na impressão em cores claras, sem menus nem botões.
- **Qualidade contínua.** Testes de acessibilidade com axe, zoom de 200%, navegação só com teclado e capturas de tela em 320, 390 e 1440 px rodam junto com os demais testes do projeto.
- **Limites medidos.** O custo do `sincronizar` foi medido por tamanho de planilha e está documentado em `docs/ARQUITETURA.md`. O tempo real depende do Google; em Diagnósticos, "Duração do último envio" mostra o do seu aparelho.

### Mudou
- **Novo lançamento no celular cabe inteiro na tela.** Hoje, Ontem, Outra data, Parcelar e Cartão ficam numa linha de opções, o teclado se ajusta à altura do aparelho e a tela de trás não rola enquanto a folha está aberta.
- **Foco visível no lançamento rápido.** No computador, o campo da barra do topo ganha o mesmo anel de foco dos outros controles quando você chega nele pelo teclado.

## 3.1.0 — 2026-11-25

### Novo
- **Contas e rendas que se repetem.** Na folha de cada categoria, o bloco **Todo mês** guarda o que se repete: descrição, valor, dia do vencimento, "Débito automático ou Pix Automático" (só em saídas), a partir de quando e até quando. O mês seguinte já nasce com o plano pronto, sem digitar. Se você grava um plano no mês, ele vale no lugar da recorrência, e **Apagar plano** volta ao valor que se repete.
- **Vencimentos em "O que falta pagar".** Cada conta mostra "vence dia 10", "vence hoje" ou "atrasada desde dia 5", sempre em texto, e a lista vem ordenada por dia. Conta com débito automático mostra "sai sozinha dia 10". **Confirmar** lança no dia do vencimento, uma conta por vez.
- **Não vem em {mês}.** Pula uma recorrência só naquele mês, com **Desfazer**. **Encerrar** põe fim a ela a partir do mês na tela.
- **Mudar o valor de uma recorrência.** O app pergunta: **Só em {mês}** ou **De {mês} em diante**. Em "de agora em diante", a conta antiga termina no mês anterior e começa uma nova.
- **Parcelar.** No **Novo lançamento** de um gasto, **Parcelar** divide a compra em 2 a 48 vezes, pelo total ou pelo valor de cada parcela. A primeira parcela cai, por padrão, no mês seguinte. A sobra de centavos vai para a primeira, e a soma das parcelas é sempre o total. O lançamento rápido entende "1200x10 geladeira" e abre o Novo já parcelado. Editar ou apagar uma parcela pergunta: **Só nesta** ou **Nesta e nas próximas**. Os meses futuros mostram o que já está lançado.
- **Duplicar e repetir.** Na folha **Editar**: **Duplicar**, **Repetir no próximo mês** e **Repetir todo mês**, que vira uma recorrência. Todas têm **Desfazer**.
- **Levar a sobra para o mês seguinte.** Ao fechar um mês com sobra, a caixa **Levar R$ X para {mês}** lança o valor como renda no dia 1 do mês seguinte, na categoria **Sobra do mês anterior**, que o app cria na primeira vez. O valor levado não conta como renda nos totais do ano, na meta de Guardar nem nas médias, para a mesma sobra não ser contada duas vezes.
- **Importar extrato.** Em **Ajustes** e no **Extrato**, traz lançamentos de um arquivo **CSV** ou **OFX** do banco, até 2 MB e 2.000 linhas. No CSV, você escolhe as colunas de data, descrição e valor. **Fatura de cartão** inverte o sinal. A prévia sugere a categoria pelo seu histórico e mostra a situação de cada linha: nova, já importada, repetida no arquivo, parece repetida ou inválida. Só entra o que você marca, e há um **Desfazer** para o conjunto. O arquivo é lido no navegador e não sai do seu aparelho.
- **Backup e CSVs.** Ajustes mostra "Último backup" (guardado só neste aparelho). O backup passa para a versão 3 completa, com recorrências, "não vem" e a categoria da sobra. Há dois CSVs: **CSV dos lançamentos** e **CSV da tabela de {ano}**. A prévia de importação mostra as recorrências do arquivo.

### Mudou
- **Mês futuro com lançamentos.** O herói diz quanto das saídas já está lançado (parcelas, por exemplo), e a composição fala em "Já lançado".
- **Apagar uma categoria que tem recorrências** pede confirmação e leva as recorrências junto.
- **O fechamento confirma as automáticas.** Quando há mais de uma conta de débito automático pendente, **Confirmar todas as automáticas (N)** lança todas de uma vez.

### Dados
- Nasce uma aba nova, `recorrencias`, **só quando você grava a primeira recorrência**. As outras abas não ganham colunas, e a `config` ganha as chaves `pular:AAAA-MM:<id>` e `categoriaSobra`. Quem volta para a 3.0 ou anterior perde de vista as recorrências, mas não perde nada: a aba e as chaves ficam guardadas. Um backup 3 importado numa versão anterior ignora o que ela não conhece.

## 3.0.0 — 2026-11-25

### Novo
- **Início por perguntas.** O Início responde, nesta ordem: quanto posso gastar, o que falta pagar (contas, meta de Guardar e rendas a receber, com Confirmar, Quitar e Recebi), como estou nos planos (ritmo, meta e categorias variáveis num só cartão) e onde foi o dinheiro (barras com valor e percentual). Os números repetidos saíram, e o gráfico do ano foi para a Planilha.
- **Fechar o mês.** Num mês que passou, "Fechar outubro" lista os planos que ficaram sem lançamento, um por um: foi pago, não aconteceu ou depois. O mês fechado guarda a sobra realizada, e mudar um lançamento dele pede confirmação.
- **Escolher o mês num toque.** Tocar no nome do mês abre a grade dos 12 meses, com o ano e "Hoje". O endereço do app acompanha o mês, e "Copiar link deste mês" leva direto a ele.
- **Ver com dados de exemplo.** No primeiro acesso, dá para explorar um controle fictício completo sem gravar nada. O passo opcional "Seu mês" já deixa a renda, a moradia, a meta e o que foi gasto antes de começar.
- **Planejar com retorno.** O plano mostra "salvo" ao gravar; "Copiar de" pergunta se é para copiar o plano ou o que foi lançado; "Preencher com as médias" e "Limpar o mês" mostram antes o que vai mudar.

### Mudou
- **A fonte vem com o app.** A DM Sans está embutida (licença em `docs/fontes`): o app não consulta mais o Google Fonts e abre mesmo com a rede lenta. Os tamanhos de texto acompanham a fonte padrão do navegador.
- **Cores das categorias.** Cada categoria ganha a cor pela posição na lista, sem repetir vizinhas e sem os tons de alerta: verde, âmbar e vermelho ficam só para situação.
- **Busca do Extrato com escopo.** Com texto na busca, dá para escolher entre o mês e o ano inteiro.
- **Backup mais completo.** O arquivo de backup leva também os meses fechados e a categoria de economia.
- **Aviso da 2.8.0 só para quem conheceu a regra antiga.** Quem instala agora não vê mais o aviso "As contas do mês mudaram na versão 2.8.0".

### Acessibilidade
- O mapa de calor da Planilha mostra ▲ e ▼ além da cor.
- "Onde foi" usa barras com nome, valor e percentual, sem depender de cor.

## 2.8.1 — 2026-11-25

### Corrigido
- **Avisos não cobrem mais a folha aberta.** Com uma folha aberta, os avisos aparecem no topo (celular) ou à esquerda do painel (computador), em vez de cobrir o botão Salvar ou o teclado numérico.
- **"Repetir até dezembro" avisa antes de substituir.** Se algum mês já tem um plano diferente, o botão pede um segundo toque e diz quais meses mudam; depois, há Desfazer.
- **Renda e gasto não se trocam por engano.** Uma categoria com lançamentos não muda entre renda e gasto, porque isso inverteria o sinal do histórico. Entre Fixos e Variáveis a troca continua livre, agora com Desfazer.
- **A categoria de economia fica protegida.** O app guarda o identificador dela na configuração: renomear não a perde, e ela não pode ser apagada nem virar renda.
- **A importação mostra o que fica de fora.** Antes de importar, o app diz quantas categorias e lançamentos vão entrar e o que será ignorado, com o motivo. "Substituir tudo" pede para digitar SUBSTITUIR e oferece baixar um backup antes. No fim, o aviso repete o que ficou de fora.

### Mudou
- **Desfazer dura mais e não se perde.** O aviso com Desfazer fica 10 segundos e pausa com o ponteiro ou o foco em cima. Um aviso novo não apaga o Desfazer anterior, e Ctrl+Z, no computador, desfaz a última ação.

### Acessibilidade
- Com uma folha aberta, o resto da tela fica inerte para leitores de tela e teclado.
- Problemas de sincronização (sem conexão, alterações guardadas no aparelho) e a volta ao normal são anunciados; o "Salvando…" de cada alteração, não.
- "Usar sugestão" e as barras do gráfico do ano em telas estreitas têm alvos de pelo menos 24 px, e o foco não fica escondido atrás da barra inferior do celular.
- O campo "Nome do controle" tem identificador e nome.
- O texto de Ajustes diz quais serviços o navegador consulta além do Google: a fonte, o ícone e o aviso de versão.

## 2.8.0 — 2026-11-25

### Mudou
- **O disponível não sobe mais quando você gasta.** Cada plano agora reserva o que ainda falta dele até o fim do mês, ou até você encerrar a categoria. Gastar dentro do plano não mexe no disponível; gastar sem plano, ou além dele, reduz na mesma medida. Antes, o primeiro lançamento abaixo do plano liberava o resto do plano e o disponível subia.
- **Receber parte da renda não derruba o disponível.** A renda do mês é o que já entrou mais o que ainda falta das rendas previstas, mostrado como "a receber". O vale do dia 20 não deixa mais o número negativo.
- **Meses fechados mostram a sobra realizada.** O herói, os números do mês, o gráfico "Sobra mês a mês" e o rodapé da Planilha usam só o que foi lançado nos meses que já passaram; planos que ficaram sem lançamento aparecem à parte. O mês atual e os próximos aparecem como previstos.
- **Um nome para cada número.** "Contas a pagar", "Falta guardar", "Ainda nos planos" e "Reservado" substituem "Planos sem lançamento", "Ainda na conta" e "A vencer este mês". O menu lateral diz **Mês**, o Extrato fala em **Saídas** e o Planejar mostra a **Sobra do plano**.

### Novo
- **Quitar, Encerrar no mês e Não vem mais.** No painel da categoria (e em **Contas a pagar**, para uma conta paga em parte), o que faltava do plano deixa de ser reservado, sem apagar o plano. **Reabrir no mês** desfaz.
- **Estorno.** O Novo lançamento ganhou o tipo **Estorno**, que grava a devolução como valor negativo; no computador também dá para digitar "-50".
- **Confirmação de valor fora do normal.** Um valor muito acima do habitual na categoria pede uma segunda confirmação antes de salvar.
- **Aviso único da mudança.** Quem já usava o app vê, uma vez, o disponível pela regra antiga e pela nova.

### Corrigido
- **O campo de valor grava o que você digitou.** A máscara de centavos saiu dos campos de plano, meta, edição e do painel da categoria: "1200" é R$ 1.200,00, e "217,93 176,15" no painel são dois lançamentos (antes viravam R$ 21.793.176,15). Só o teclado numérico do celular continua em centavos.
- **Editar um estorno não troca o sinal.** O campo aceita o "−" que o app mostra nos valores negativos.
- **"1200x10" não vira dez lançamentos.** Só o asterisco repete valores ("36*4").
- **Lançamento rápido no mês da tela.** Vendo outro mês, a barra do topo grava nesse mês, sem dia, e o aviso diz onde.
- **Sugestões só com o que foi lançado.** A média dos 3 meses não usa mais o mês corrente pela metade nem planos que nunca foram lançados.
- **"Confirmar" lança só o que falta** de uma conta já paga em parte.

### Técnico
- As regras de cálculo ficam numa seção pura do `App.html`, testada no Node (`testes/dominio.test.mjs`), com somas em centavos inteiros.
- Os encerramentos ficam na aba `config` (`encerrada:AAAA-MM:categoria`); versões anteriores preservam essas chaves. O backup passa ao formato 3, com os encerramentos.

## 2.7.1 — 2026-11-25

### Corrigido
- **O app volta a abrir depois de atualizar.** Na 2.7.0 ele ficava parado em "Abrindo sua planilha…". Ao servir a página, o Google tira os comentários do código e confundiu a barra dupla de três endereços com um comentário, cortando as linhas; o script inteiro deixou de rodar. Os endereços foram reescritos e um teste novo (`testes/htmlservice.test.mjs`) barra o problema antes de qualquer publicação. Se a sua instalação ficou travada na 2.7.0, abra o instalador com o ID do seu projeto (fica em **Configurações do projeto**, no editor): `https://script.google.com/macros/s/AKfycbwjAGEw8zZ_ju1NImYSjU539npZRQPM48cl-tgJLugXVe0gxE0lkx_gKmEi3DIL6wFzZA/exec?script=ID_DO_PROJETO`.

## 2.7.0 — 2026-11-24

### Novo
- **Instalação em um clique.** O instalador da bsdesenv (pasta `instalador/`, projeto separado) cria a planilha, o projeto e a publicação no seu Drive em uns 20 segundos, depois de conferir a autorização, a chave da API e os arquivos. Se a instalação falhar, a planilha criada vai para a lixeira. Instalar à mão continua possível.
- **Atualização em um clique.** Em **Ajustes › Atualizações**, **Atualizar agora** abre o instalador já apontando para o seu projeto, guarda uma cópia de segurança e troca o código no mesmo endereço. O link leva só os IDs do projeto e da implantação. Vale para quem instalou pelo instalador e para quem instalou à mão.
- **Aviso de versão nova.** Uma vez por dia, o navegador consulta o arquivo público de versões no GitHub e acende um ponto discreto em **Ajustes** quando há atualização. A consulta não envia dados seus e pode ser desligada.
- **Atualização à mão, guiada.** **Atualizar à mão…** copia cada arquivo da versão nova, conferido por SHA-256, para colar no editor e publicar no mesmo endereço. Os dados da planilha não mudam.

### Mantido
- **Permissão só desta planilha.** O app continua pedindo apenas `spreadsheets.currentonly`. O instalador, opcional, tem permissões próprias, não lê seus dados e ainda mostra o aviso de app não verificado do Google.

## 2.6.2 — 2026-11-22

### Mudou
- **Variáveis do mês no computador.** O cartão passa a mostrar no máximo 6 categorias, mantendo a altura alinhada aos cartões laterais; as demais ficam na tela do mês, pelo **Ver todas**.

## 2.6.1 — 2026-11-22

### Mudou
- **Tema azul de volta.** O acento principal volta ao índigo original, com superfícies frias e o mapa de calor nas cores anteriores.
- **Ícone azul.** O ícone do app e as capturas foram atualizados para a paleta azul.

## 2.6.0 — 2026-11-22

### Novo
- **Interface renovada para computador, tablet e celular.** Uma identidade visual mais clara, com tema claro/escuro coerente e distinção textual e visual entre valores gastos, planos sem lançamento e disponível.
- **Planejamento mais direto.** A explicação de como os planos entram nos cálculos pode ser expandida quando necessário, deixando os indicadores e as ações mais próximos.
- **Planilha anual acessível no celular.** A rolagem horizontal fica dentro de uma região nomeada, focável por teclado, com uma dica de navegação; a coluna de categorias e os meses continuam visíveis durante a comparação.

### Mudou
- **Painel adaptável.** Cartões e navegação se reorganizam para cada largura; em telas intermediárias, os indicadores laterais aproveitam duas colunas e o cabeçalho do computador fica mais compacto.
- **Números do mês em telas estreitas.** Em 320 px, Renda e Gastos dividem a primeira linha e Sobra ocupa a largura toda, sem truncar valores.
- **Capturas atualizadas.** As imagens do README e o ícone do projeto agora correspondem à interface e à paleta atuais.

### Acessibilidade
- **Mais contraste e nomes claros.** O texto secundário, os meses do gráfico anual e a região rolável da planilha foram ajustados para leitura visual, teclado e tecnologia assistiva.

### Mantido
- **Regras financeiras inalteradas.** Disponível, planos, rendas, lançamentos e sincronização seguem os mesmos cálculos e fluxos da versão anterior.

## 2.5.4 — 2026-11-21

### Corrigido
- **Renda lançada volta a mudar o disponível.** A 2.5.3 passou a usar o maior entre o plano e o recebido, e aí lançar uma renda abaixo do plano não mexia em nada. Agora a renda segue a mesma regra dos gastos, em todo o app: o plano vale só até o primeiro lançamento da categoria. A partir daí vale a soma dos lançamentos, e cada novo lançamento muda o disponível na hora. As sugestões continuam fora das contas até você usá-las.
- **Mesma regra em todos os lugares.** O cartão **Renda do mês** mostrava o plano mesmo depois de a renda ser lançada; agora mostra o mesmo valor do disponível (“recebida R$ … · prevista R$ …” quando ainda há renda planejada sem lançamento). O fechamento dos meses passados, os números do mês e o gráfico do ano também usam essa regra, igual à tabela da planilha.

## 2.5.3 — 2026-11-21

### Corrigido
- **Receber renda não derruba o disponível.** A regra “vale o lançado; sem lançamento, vale o plano” fazia a renda parcial **substituir** o plano: receber 200 numa categoria com plano de 400 tirava os 400 da conta e o disponível caía. Agora, nas rendas do mês atual, vale o **maior entre o plano e o que já entrou**: receber uma parte mantém o plano, e o que passar do plano soma. Nos meses fechados continua valendo o realizado.

## 2.5.2 — 2026-11-21

### Corrigido
- **Outros vs Outras Rendas.** O lançamento rápido e o campo de valor reconhecem categorias de renda mesmo quando o formulário está em Gasto; a lista de categorias do novo lançamento mostra todas e a escolha da categoria ajusta o tipo. Assim “200 outras rendas” entra em **Outras Rendas** (renda) e soma ao disponível, em vez de cair em **Outros** (gasto).

## 2.5.1 — 2026-11-21

### Corrigido
- **Cache de outro app.** O armazenamento local agora é separado por implantação. Categorias, tema e fila de outro app (como “Renda Extra” de um exemplo) não aparecem mais no seu controle. A fila antiga só é migrada quando pertence à mesma planilha.
- **Renda no disponível.** Com a categoria de renda correta (por exemplo, “Outras Rendas”), o lançamento soma ao **Disponível** em vez de diminuir. O teste de ponta a ponta cobre esse cenário.

## 2.5.0 — 2026-11-21

### Novo
- **Avisos com lançamentos.** Cada aviso ganhou **Ver lançamentos (N)**: um acordeão com data, descrição e valor de cada conta da categoria no mês. Tocar numa conta abre a edição. O texto voltou ao formato direto: “Gasolina passou R$ ... do plano. R$ ... gastos para R$ ... planejados.”
- **Como funciona.** Nova folha explica disponível, meta de economia, ritmo e avisos, com atalho para a composição do disponível. No celular, os textos longos de Meta e Ritmo saem dos cartões e ficam nela.
- **Prévia local.** `npm run preview` abre o app com a planilha fictícia em `localhost:4173`, sem publicar; `npm run preview:prints` gera prints de PC e celular em `testes/saida/preview/`.

### Mudou
- **Início sem espaços mortos.** Os cartões absorvem a altura da linha em vez de deixar ar; o ano cresce para preencher o cartão; o grid de 12 colunas começa em 1280 px, e entre 640–1279 o conteúdo usa a largura toda.
- **Composição do herói.** No PC, uma tabela compacta mostra Renda, Já saiu, Ainda na conta, Planos e Disponível. Em 1280–1599 o anel dá lugar à barra para não truncar os rótulos; a partir de 1600 o anel volta. No celular, continua a barra.
- **KPIs e ano.** Guardado ganhou barra de progresso, “faltam R$ ...”, percentual e sparkline de 6 meses. O gráfico do ano ganhou rodapé com média mensal, melhor e pior mês.
- **Variáveis do mês.** Lista completa no PC/tablet, média dos últimos 3 meses e Avisos dentro do cartão; no celular ficam as 4 primeiras categorias, 2 avisos e o link **Ver todas**.
- **Máscara de valores.** Todos os campos de valor (plano, meta, edição, painel da categoria e célula da planilha) funcionam como o teclado do celular: os dígitos entram nos centavos, sem vírgula. `129000` vira **1.290,00**.
- **Planejar.** Os campos de valor tinham 128 px de altura por causa de um `flex` no eixo errado; agora têm 44 px e as linhas ficaram compactas.

## 2.4.1 — 2026-11-19

### Mudou
- **No celular, o anel de composição vira uma barra.** O herói do Início mostra uma barra horizontal compacta com as mesmas três partes do anel — **Já saiu**, **Planos sem lançamento** e **Disponível** —, com a mesma legenda e porcentagens. No computador, o anel continua. A regra de cálculo não mudou.

## 2.4.0 — 2026-11-19

### Novo
- **Anel de composição no Início.** O herói ganhou um anel (donut) da renda do mês com três partes: **Já saiu** (roxo), **Planos sem lançamento** (âmbar, quando houver) e **Disponível** (verde). O centro mostra a **porcentagem livre**; a legenda traz o valor e a porcentagem de cada parte.
- **Linha-ponte e Ver composição.** O herói mostra **Renda recebida/prevista** e **Ainda na conta**, com uma frase curta sobre a regra e o link **Ver composição**, que abre a folha **De onde vem o disponível**.
- **Micrográficos nos KPIs.** Os quatro números do mês ganharam ícone e um gráfico de apoio: **Renda do mês** com sparkline dos últimos 6 meses; **Já saiu** com barras por dia do mês, destacando o dia de hoje; **Planos sem lançamento** com as 3 maiores categorias pendentes, ou "Nenhum plano pendente"; e **Guardado** com o anel de progresso da meta, ou "—" quando não há meta.

### Mudou
- **Herói mais enxuto.** O texto longo que explicava a conta saiu; ficou a frase curta "O plano só conta enquanto a categoria não tem lançamento" e o link **Ver composição**. O número principal continua sendo o **Disponível**, com a linha "No máximo ≈ R$ ... por dia".
- **Celular.** O anel vai para baixo da legenda, e os KPIs continuam em 2 colunas.
- **Regra de cálculo da v2.2.0 mantida.** O plano só entra enquanto a categoria não tem lançamento; depois do primeiro lançamento, só o realizado conta. `Disponível = renda − gastos`; o plano de uma categoria com lançamento só aparece no **Ritmo do plano**. Os valores não mudaram.

## 2.3.0 — 2026-11-19

### Novo
- **Lançamento rápido de gasto na barra do topo (computador).** A barra deixou de ser um botão e virou um campo de verdade: digite algo como `32,90 mercado padaria` e pressione `Enter`. O app grava na hora, com a data de hoje, mostra o aviso com **Desfazer** e limpa o campo. Se não reconhecer a categoria, abre o formulário completo já preenchido com o texto.
- **Variáveis do mês.** O cartão do Início ganhou o resumo **Gasto**, **Plano** e **Ainda previsto** (só das categorias variáveis); o gráfico **“Para onde foi”**, com as 5 maiores categorias variáveis do mês + **Outras**, legenda e percentuais; e os atalhos **Lançar** e **Ajustar planos** no rodapé, com a dica “Toque numa categoria para lançar ou ajustar o plano”.
- **Limpar meta.** O cartão **Meta de economia** ganhou o link que remove o plano de Guardar do mês, com aviso e **Desfazer**.
- **Ajustar meta.** O **Ritmo do plano** ganhou o atalho que foca o campo da Meta de economia.
- **Apagar plano no painel da categoria.** Ao tocar numa categoria, o painel agora tem o link **Apagar plano**, que remove o plano daquele mês com aviso e **Desfazer**.

### Mudou
- **Atalho `N`.** No computador, foca o campo de lançamento rápido; no celular, abre o formulário completo. O botão **Novo lançamento** e `Ctrl+K` continuam abrindo o formulário completo.
- **Meta de economia.** O cartão mostra o percentual da renda ao lado da meta (por exemplo, `Meta R$ 2.000,00 · 16,6% da renda`) e explica que, enquanto a meta não é lançada, ela entra como plano sem lançamento; depois, entra o realizado.
- **Ritmo do plano.** O cartão ganhou o botão **Ajustar plano** no topo, que leva para **Mês › Planejar**, a linha `Plano = X% da renda do mês` e a linha da meta de economia com valor e percentual da renda. O texto continua explicando que o plano é só ritmo e não desconta o disponível.
- **Regra de cálculo da v2.2.0 mantida.** O plano de uma categoria só entra enquanto ela não tem lançamento; depois do primeiro lançamento, só o realizado conta. `Disponível = renda − gastos`; o plano das categorias com lançamento aparece só no **Ritmo do plano**; a sugestão de média só vira plano quando você usa; a sobra do mês é a mesma do disponível; meses fechados usam a sobra realizada.

### Corrigido
- **A barra do topo não é mais um botão disfarçado de campo.** Antes, clicar nela abria o formulário completo e o ícone era uma lupa; agora é um campo real de lançamento rápido, com ícone de raio.

## 2.2.0 — 2026-11-19

### Mudou
- **Volta à regra da planilha:** o plano de uma categoria só entra enquanto ela não tem lançamento. Depois do primeiro lançamento, o plano deixa de contar e só o realizado conta.
- **Disponível = sobra.** O número principal volta a ser a sobra da planilha (renda − gastos). A reserva do "restante dos planos já iniciados" foi removida; o que conta é o lançado e o plano das categorias sem lançamento.
- **Planos sem lançamento.** O KPI e a linha do herói mostram só os planos das categorias sem nenhum gasto. É o "previsto" da planilha.
- **De onde vem o disponível.** A folha mostra planos sem lançamento, o plano usado no ritmo (que não desconta o disponível) e as categorias acima do plano.
- **Ritmo do plano.** O plano da barra é só referência de ritmo; o plano de uma categoria com lançamento não desconta o disponível.
- **Mês.** "Gastos do mês" inclui lançado + previsto; "Sobra do mês" é a mesma do Início.

## 2.1.3 — 2026-11-18

### Corrigido
- **A sugestão de média não entra mais nos totais.** O campo do plano começa vazio (placeholder `0,00`) e a média dos 3 meses aparece ao lado, como texto, com o botão **Usar sugestão**. Ela só vira plano quando você usa; até lá, não entra no gasto previsto, no disponível nem na sobra.
- **Preencher com as médias** agora mostra quantas categorias foram preenchidas e o total, e oferece **Desfazer**. O botão antigo se chamava "Usar as médias".
- **Copiar de** também mostra o total e oferece **Desfazer**.

## 2.1.2 — 2026-11-18

### Mudou
- **De onde vem o disponível.** O herói agora mostra a ponte completa: **Renda − Já saiu = Ainda na conta**, depois **− Planos sem lançamento = Sobra otimista**, depois **− Restante dos planos já iniciados = Disponível**. O link **De onde vem esse valor?** abre a conta e a lista de cada categoria.
- **Ainda planejado.** O KPI "Ainda reservado" virou "Ainda planejado" e o detalhe separa planos sem lançamento, restante dos planos já iniciados e categorias acima do plano.
- **Sobra otimista.** A tela Mês e o gráfico usam a sobra do mês atual sem descontar o restante dos planos já iniciados, com aviso explícito. A sobra realizada dos meses fechados não muda.
- **Ajustar planos.** A folha "De onde vem o disponível" tem um botão que leva direto para **Mês › Planejar**.

## 2.1.1 — 2026-11-18

### Mudou
- **Card do Início mais simples.** O herói agora mostra a conta em quatro linhas: **Renda** − **Já saiu** − **Ainda reservado** = **Disponível**. A "sobra projetada" saiu do herói e dos KPIs do mês; ela continua no gráfico "Sobra mês a mês" e na tela Mês.
- **Ritmo do plano em cartão próprio.** A barra de gasto × plano saiu do herói e virou o cartão **Ritmo do plano**, com a explicação de que ela compara o consumo com o plano e não é a conta do disponível.
- **KPIs do mês:** Renda do mês, Já saiu, Ainda reservado e Guardado. O cartão "Gasto até hoje" virou "Já saiu" para incluir as transferências de Guardar quando existirem.
- **Cobertura do plano** agora começa com "Sem plano: R$ ...", deixando claro o valor que está fora da barra e não é reservado.

## 2.1.0 — 2026-11-18

"Guardar primeiro": o app reserva a meta de economia e os planos do mês antes de mostrar quanto há para gastar.

### Novo
- **Categoria Guardar.** Um fixo especial (id `guardar`) que é a primeira reserva do mês: o plano é a meta de economia e o lançamento é a transferência feita. Ela não entra na barra de gastos, nos avisos de "passou do plano" nem em "Sem plano", mas entra no total de saídas, na sobra e no disponível. Os quatro modelos de primeiro acesso já vêm com ela.
- **Meta de economia.** Cartão no Início com o guardado, a meta e o que falta. O campo grava a meta do mês e o botão **Confirmar** registra a transferência. Se a categoria ainda não existe, o app sugere **80% da sobra média realizada dos últimos 3 meses fechados** (em múltiplos de 10) e oferece criá-la. A sugestão não é automática: só vira meta quando você toca no botão ou grava o valor.
- **Cobertura do plano.** Cartão que mostra quanto está em categorias sem plano — valor que fica fora da barra e não é reservado no disponível — e oferece planejar pela média dos últimos 3 meses.
- **Backup do tema.** O JSON agora inclui o tema escolhido. A importação em **substituir tudo** aplica o tema do arquivo (se for válido); em **juntar**, mantém o tema atual.

### Mudou
- **Guardar primeiro, disponível conservador.** "Livre para gastar" virou **Disponível para gastar até ...**: a conta usa a renda já recebida (ou a prevista, se nada entrou) e desconta o que já foi gasto e o que ainda falta lançar dos planos, inclusive as categorias variáveis e a meta de Guardar. O texto do herói lembra a meta e o valor por dia.
- **Sobra projetada e sobra realizada.** No mês atual, a sobra é **projetada**: usa o lançado e, sem lançamento, o plano. Nos meses passados, o app usa a **sobra realizada** (renda recebida − gastos lançados) quando há dados reais e rotula "realizada"; sem eles, mostra "com previsto". O cartão do ano segue a mesma regra e marca os meses projetados com contorno.
- **Renda recebida e renda prevista.** O KPI de renda mostra "recebida R$ X de R$ Y" quando há renda recebida; sem lançamento, "prevista". O disponível usa a renda recebida; se nada entrou, usa a prevista.
- **Barra de atenção.** A barra do plano, que compara só as categorias de consumo com plano, fica em atenção quando o gasto passa mais de 12 pontos do ritmo do mês, antes de estourar o plano.
- **Aviso ao apagar plano.** Limpar o plano de uma categoria (ou usar **Limpar plano**) avisa: "Plano removido. Isso não cancela a despesa; só deixa de reservá-la." com **Desfazer**.
- **Telas.** "Previsto a lançar" saiu do Início; "Sobra do mês" virou "Sobra projetada"; a nota do herói não diz mais que o mês "fecha com sobra". O cartão "A vencer" não mostra Guardar, e a Planilha passou de "Total de gastos" para "Total de saídas" (inclui Guardar). A tela Mês mostra Guardar como compromisso fixo e o disponível já desconta a meta.

### Corrigido
- Lançamento com dia que não existe no mês (como 31/02) passou a ser recusado no servidor, que valida o dia contra o número de dias do mês.

## 2.0.3 — 2026-11-18

### Corrigido
- A barra "Plano" do início comparava todo o gasto do mês com a soma só das categorias que têm plano, e mostrava, por exemplo, 181% usado quando o uso real era 82%. Agora a barra compara só as categorias com plano; o gasto em categorias sem plano aparece à parte, como "Sem plano".

## 2.0.2 — 2026-11-18

### Corrigido
- **A sobra não reagia ao que você lançava ou apagava.** No mês atual, cada categoria entrava na conta pelo maior valor entre o lançado e o plano, e categoria sem plano ganhava a média dos 3 meses anteriores, que não dava para apagar. Agora vale a regra da versão 1 em todos os meses: o lançado; sem lançamento, o plano que você gravou. Apagar um lançamento ou um plano muda a sobra na hora.
- A média dos 3 meses virou só sugestão (no campo do plano e no botão "Usar as médias"). O botão "Confirmar" não lança mais média como se fosse gasto.
- Início: "Projeção de gastos" e "Fechamento previsto" viraram **Previsto a lançar** e **Sobra do mês**, e o texto diz quanto da sobra vem de planos ainda sem lançamento.

## 2.0.1 — 2026-11-18

### Corrigido
- Celular: na tela de lançar, as categorias ficavam espremidas e cortadas entre o valor e o teclado quando a barra do navegador ocupava parte da tela; em celulares pequenos, o botão Salvar chegava a sair da tela. Agora valor, categorias, teclado e Salvar ficam sempre inteiros: Gasto/Renda subiu para o topo, os dois botões de salvar ficam lado a lado e as teclas se ajustam à altura disponível. Em telas baixas (ou com "Outra data" aberta), as categorias ficam numa linha que rola para o lado.

## 2.0.0 — 2026-11-18

Reescrita completa da interface e da sincronização. Os dados continuam nas mesmas abas, com o mesmo formato: quem usa a versão 1 só troca o código (veja [docs/ATUALIZAR.md](docs/ATUALIZAR.md)).

### Novo
- Interface para celular e computador: navegação embaixo no celular e menu lateral no computador.
- Lançamento rápido: teclado de valor como o do banco, categorias mais usadas primeiro, data em "hoje", sugestões de descrição. No computador, aceita frases como "32,90 mercado padaria".
- Início com "livre para gastar até o fim do mês", ritmo, projeção do fechamento, contas a vencer e avisos.
- Tela **Mês** para acompanhar e planejar cada categoria (copiar do mês anterior, usar médias).
- **Planilha** do ano com mapa de calor, projeção do mês corrente, painel de lançamento na célula e navegação pelas setas.
- Primeiro acesso guiado, com modelos de categorias (Essencial, Família, Autônomo, Do zero).
- "Desfazer" em lançar, editar, apagar e em outras ações.
- Backup completo em JSON, importação (juntar ou substituir) e exportação em CSV.
- Modo escuro (automático, claro ou escuro). Botão Voltar do celular fecha painéis. Atalhos `N`, `Ctrl+K` e `/`.

### Corrigido em relação à versão 1
- Celular e computador abertos ao mesmo tempo apagavam o trabalho um do outro. Agora o servidor aplica operações sobre o estado atual da planilha.
- Edição que falhava ao gravar se perdia ao reabrir o app. Agora fica numa fila no aparelho e é reenviada.
- Um arquivo com `anos: {}` apagava todo o histórico. Agora a importação exige confirmação e valida item por item.
- "1.500" era lido como R$ 1,50, e "100-20" virava só 100.
- "Restaurar dados" travava o app.
- As fontes declaradas não eram aplicadas (nome da família errado).
- Textos secundários reprovavam o contraste mínimo (WCAG AA).
- O foco do teclado se perdia depois de editar um campo, e a busca recriava o campo a cada tecla.
- No celular: a coluna de valores do extrato e partes dos ajustes ficavam fora da tela.

### Segurança
- Permissão restrita à planilha onde o script está instalado (`@OnlyCurrentDoc`).
- Removido `XFrameOptionsMode.ALLOWALL`.
- Texto que viraria fórmula é gravado como texto. Ids validados.
