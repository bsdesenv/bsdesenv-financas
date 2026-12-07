# Caixinha: a sobra do mês guardada à parte

> Plano de 07/12/2026. Feature: `spec/features/caixinha.md`.
> Status: aprovado em 07/12/2026 (“execute”) e implementado no branch `caixinha`; sem merge na `main` até a revisão do usuário.

## Problema

Hoje o fechamento de um mês com sobra positiva só oferece **Levar R$ X para {mês}**: a sobra vira renda do mês seguinte e aumenta o disponível. Quem quer reservar a sobra sem que ela volte ao orçamento não tem para onde mandá-la.

A confusão que abriu a conversa é a mesma: a **meta** é o plano mensal da categoria Guardar, não uma caixinha. Não existe hoje um saldo separado onde a pessoa possa deixar o dinheiro de fora dos cálculos.

## O que muda

- Nova **Caixinha**, uma por planilha: saldo à parte, formado por movimentos próprios.
- No fechamento de um mês com sobra positiva, a pessoa escolhe **Levar para {mês}**, **Guardar na caixinha** ou **Deixar a sobra em {mês}**. Os destinos são exclusivos.
- **Guardar na caixinha** cria ou atualiza um movimento `cAAAAMM` com a sobra realizada; ele não entra em `lancamentos`.
- A caixinha tem folha própria: saldo, lista, lançar, editar e apagar movimentos.
- O Início mostra um cartão com o saldo quando há movimentos.
- A caixinha não entra em renda, disponível, sobra, meta, médias, totais do ano, Planilha nem Extrato.
- O backup passa ao formato 4 e inclui a caixinha; a importação aceita os formatos 1 a 4.

## Fora de escopo

- Várias caixinhas, nome próprio, meta ou rendimento.
- Dividir a mesma sobra entre levar e caixinha.
- Resgate que volta automaticamente ao disponível ou à renda do mês.
- CSV próprio da caixinha, integração bancária ou investimento.
- Mudar o cálculo de **Levar a sobra** fora do novo seletor de destino.
- Notificações, lembretes ou gráficos da caixinha.

## Dados

Nova aba opcional `caixinha` (R-004), criada só na primeira gravação:

`['id','ano','mes','dia','descricao','valor']`

- O valor é assinado: positivo guarda, negativo resgata.
- O id do fechamento é `cAAAAMM`; o manual é `c` + sufixo aleatório.
- O movimento de fechamento usa a descrição "Sobra de {mês}" e a data do último dia do mês fechado.
- `S.dados.caixinha` é um array separado; não entra em `anos`.
- Operações: `{ t: 'caixinha', e: { ... } }` e `{ t: 'caixinha-', id }`.
- Backup: `versao: 4`, campo `caixinha`; a importação de 1 a 4 aceita o campo ausente como lista vazia.

## Regra nova

R-011 — Caixinha fora dos cálculos:

- Nenhum total mensal ou anual, disponível, sobra, meta ou média lê a caixinha.
- **Levar** e **Caixinha** são exclusivos; fechar de novo atualiza o destino escolhido e remove o outro.
- O movimento de fechamento é um registro de destino, não despesa nem renda.
- O saldo da caixinha não pode ficar negativo.
- **Por quê:** dinheiro guardado à parte que voltasse ao orçamento seria contado duas vezes, e a pessoa decidiria pelo número errado.
- **Como fazer:** array separado, operações próprias e teste de regressão em `testes/dominio.test.mjs` e no e2e.

## Pesquisa de layout (07/12/2026)

Padrões observados em apps de finanças pessoais:

- **Nubank:** Caixinhas ficam num atalho da tela inicial (barra de opções) ou na aba Planejamento; cada uma tem tela própria. O dinheiro é separado da conta e tem nome/meta.
- **Monzo:** Pots ficam numa seção própria da Home, logo abaixo das contas e da atividade; ao mover as poupanças para uma aba separada ("Grow"), usuários reclamaram de mais cliques e de "esquecer" o dinheiro. A conclusão é manter o pote visível na Home, com ordem personalizável.
- **Starling:** Spaces ficam numa seção "Spaces" no canto inferior direito da Home, separada do saldo, com lista e ações de guardar/retirar.
- **Zopa/Danny Lawrence:** o painel de poupança tem o herói da conta e, logo abaixo, uma lista compacta de potes; adicionar e retirar ficam a 1–2 toques.
- **UXDA:** a Home deve responder "onde estou" com hierarquia clara; poupança é progresso, não deve competir com o saldo principal.
- **YNAB:** categoria (o que o dinheiro é) e conta (onde o dinheiro está) são dimensões separadas; misturar as duas confunde.
- **Inter, PicPay e Mercado Pago:** "Meu Porquinho"/"Cofrinhos" ficam em atalho ou menu da Home ("Invest", "Pro dia a dia", "Carteira", "Cofrinhos") e têm tela própria; são separados do saldo.

**Decisão:** a caixinha fica **visível na Home**, a um toque, mas **fora do herói e do bloco da meta**, com o rótulo explícito de dinheiro à parte. Não vira aba nova: Monzo mostra o custo de esconder poupança atrás de uma aba. O segundo ponto de entrada é o fechamento, onde a sobra é destinada. O mês fechado mostra para onde a sobra foi.

## UI

### Início

Cartão **Caixinha** na grade principal, só quando há pelo menos um movimento:

- **Mês atual:** depois de **O que falta pagar** e antes de **Plano do mês**.
- **Mês passado e futuro:** logo depois do herói.

Conteúdo: ícone próprio, título **Caixinha**, saldo, subtítulo "Dinheiro à parte, fora dos cálculos do mês" e botão **Abrir**. O cartão ocupa a largura da grade no celular e uma linha compacta no computador. Ele não entra no herói, no anel, no disponível nem no bloco da meta.

Por que nessa posição: a leitura segue o número principal → o que precisa de atenção → o dinheiro já separado → os detalhes do plano do mês. Fica perto do topo, a um toque, como Monzo, Starling e Zopa, sem colar na meta de Guardar — que é a confusão que originou a feature.

### Fechamento

O checkbox atual vira três opções exclusivas:

1. **Levar R$ X para {mês}** — padrão quando não há destino; "Tirar de {mês} a sobra levada (R$ X)" quando a sobra zerou.
2. **Guardar R$ X na caixinha** — padrão quando já existe movimento do mês; mostra o saldo resultante ("Caixinha: R$ 1.000,00 → R$ 4.661,62").
3. **Deixar a sobra em {mês}** — sem destino; padrão quando o mês já está fechado sem destino.

Texto de apoio: "A caixinha fica fora dos cálculos: não vira renda, não entra no disponível, na meta nem nas médias."

Ao fechar, grava a marca `fechado:` e o destino escolhido. **Desfazer** restaura o estado anterior dos dois lados: marca, lançamento de transporte e movimento da caixinha.

### Mês fechado

No herói de um mês passado, abaixo da sobra realizada, uma linha mostra o destino:

- **Na caixinha: R$ X** com link para abrir a folha;
- **Levada para {mês}**;
- **Deixada em {mês}**.

É a resposta para "para onde foi a sobra" no lugar onde a pessoa olha o mês.

### Folha da caixinha

- Título **Caixinha**; saldo no topo; botões **Guardar** e **Resgatar**.
- Lista de movimentos com data, descrição e valor assinado; tocar num movimento abre o formulário para editar ou apagar.
- Estado vazio: "Nada guardado na caixinha ainda."
- O movimento de fechamento aparece como "Sobra de {mês}" e pode ser ajustado; fechar o mês de novo regrava o valor.
- Ajuda: "Caixinha é dinheiro à parte. Não entra no disponível, na sobra, na meta nem nas médias."

Acesso pelo cartão do Início. Depois de guardar no fechamento, o aviso oferece **Desfazer**; a folha é aberta pelo cartão.

### Onde não entra

Nada de aba nova, item em Ajustes, linha no Extrato ou coluna na Planilha. A caixinha tem a própria folha e o próprio extrato; os números do mês continuam sem vê-la.

## Referências

- Nubank, Caixinhas: `https://nubank.com.br/nu/caixinhas`; acesso pelo app: `https://www.techtudo.com.br/dicas-e-tutoriais/2023/09/onde-fica-a-caixinha-do-nubank-como-acessar-e-usar-funcao-no-app-edapps.ghtml`.
- Monzo, Home e Pots: `https://monzo.com/ie/help/using-monzo/help-home-screen`; mudança para a aba Grow e reação: `https://community.monzo.com/t/savings-accounts-hidden-under-grow-tab-is-poor-ux-design/196337`.
- Starling, Spaces: `https://www.starlingbank.com/features/spaces/`; criação: `https://help.starlingbank.com/personal/topics/using-the-app/how-do-i-create-a-space/`.
- Zopa, painel de poupança: `https://danny-lawrence.com/dashboard-electric`.
- UXDA, home de banco: `https://www.theuxda.com/blog/banking-app-home-screen-ux-design`.
- YNAB, categorias versus contas: `https://support.ynab.com/en_us/category-balances-versus-account-balances-an-overview-ryvnKB_Ac.md`.
- Inter, Meu Porquinho: `https://blog.inter.co/meu-porquinho-do-inter-vale-a-pena/`.
- PicPay, Cofrinhos: `https://meajuda.picpay.com/hc/pt-br/articles/45086956651027-Como-criar-um-Cofrinho-no-PicPay`.
- Mercado Pago, Cofrinhos: `https://www.mercadopago.com.br/blog/criar-cofrinho-mercado-pago-passo-a-passo`.

## Reuso

- `abrirFolha`, `topoFolha`, `fecharFolha` e `aviso` com Desfazer.
- `planoSobra` e `levarSobra` como molde para `planoCaixinha` e `guardarNaCaixinha`.
- `linhasOpcionais_` e `escrever_` para a aba opcional.
- `registrarLote` e `aplicarOp` para as operações.
- `input.valor` e `mascaraValor` para o campo de valor.
- `previaImportacao` e `importar_` para o backup.

## Testes

- **Domínio:** saldo da caixinha, id e data do fechamento, e prova de que `contasDoMes`/totais não mudam com a caixinha.
- **Servidor:** leitura e gravação da aba opcional, validação dos movimentos, saldo não negativo, importação dos formatos 1 a 4.
- **HtmlService:** novo arquivo incluído e regra de comentários/URLs.
- **E2E:** fechar novembro na caixinha, ver o cartão no Início, lançar, editar e apagar, conferir que dezembro não recebeu a sobra, backup/import, 390 px e teclado.
- **Comandos:** `npm test`, `npm run test:e2e`, `sh spec/_fontes/verificar-entrega.sh`.

## Spec e docs

- `spec/produto.md`: módulo Caixinha; entidade `caixinha`; fechamento com destino.
- `spec/glossario.md`: `caixinha` e `meta` como par que se confunde.
- `spec/regras.md`: R-011.
- `spec/estado.md`: decisão e versão 3.8.0.
- `docs/USAR.md`: seção Caixinha e fechamento.
- `docs/ARQUITETURA.md`: aba, operações, importação e testes.
- `spec/features/caixinha.md` e a linha no índice de planos.

## Release

Versão 3.8.0:

1. `package.json` e `VERSAO_APP` (`src/Codigo.gs`) iguais.
2. Seção `## 3.8.0 — AAAA-MM-DD` no `CHANGELOG.md`.
3. `npm run versao` para regerar o `versao.json`.
4. `npm test`, `npm run test:e2e` e o portão de entrega verdes.
5. Commit e push na `main`; a tag e o Release saem do workflow.

## Rollback

Reverter o commit de release. A aba `caixinha` fica na planilha, inerte, e nenhum dado é apagado. O fechamento volta ao checkbox **Levar** e a caixinha deixa de ser lida e escrita. O transporte de sobra existente continua válido.

## Remoção definitiva (se o recurso for retirado)

1. Parar de ler e escrever a aba `caixinha`; não apagá-la.
2. Remover as operações `caixinha` e `caixinha-` e o cartão do Início.
3. Remover o novo módulo do `Index.html` e registrá-lo em `docs/mortos/`.
4. Manter o aviso na doc de que a aba pode ser apagada à mão pelo usuário.
