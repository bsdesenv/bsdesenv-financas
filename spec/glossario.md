# Glossário

> Termos do domínio. Quando um termo aqui muda de sentido, é mudança de produto: atualizar `produto.md` e registrar em `estado.md`.

Entra aqui o termo que um recém-chegado entenderia errado, e principalmente **os pares que se parecem e não são a mesma coisa**.

| Termo | Significa |
|---|---|
| **disponível** | Renda do mês − o que já saiu − o que ainda está reservado (contas a pagar + planos restantes). Gastar dentro de um plano não muda o disponível. |
| **liberar** | Encerrar uma despesa no mês (marca `encerrada:AAAA-MM:<id>`): o que faltava do plano deixa de ser reservado e volta ao **disponível**; o plano continua gravado e o mês fecha no que foi gasto. Na renda, a mesma marca se chama **Não vem mais**. |
| **renda** | Entrada de dinheiro do mês. Pode ser prevista e recebida parcialmente; receber parte de uma renda prevista não altera o disponível. |
| **cópia da planilha** | Cópia da planilha inteira que o app faz sozinho na primeira abertura de cada versão, antes de ler (`copia:X.Y.Z` na `config`; R-013). Não é a **cópia antes de atualizar**, que é uma versão do código do projeto, feita pelo instalador. |
| **só leitura** | Modo em que o app abre quando a cópia da planilha falha: lê sem criar aba, não grava e oferece **Tentar de novo**. |
| **cópia antes de atualizar** | Versão do projeto Apps Script que o instalador cria antes de trocar o código, com descrição "Cópia antes de atualizar para X". É o único alvo aceito por "Voltar para a versão anterior". Não é backup dos dados: os dados ficam na planilha e não mudam. |
| **caminho A** | Atualização de quem instalou à mão antes da 2.7, pelo botão **Já uso o Finanças** (`?atualizar=1`): o instalador cria um projeto novo ligado à mesma planilha e publica um endereço novo. Funciona no celular. A planilha nunca vai para a lixeira (R-014). |
| **caminho B** | Atualização no lugar: o instalador troca o código do projeto que já existe e mantém o endereço. É o "Atualizar agora" do app e, para quem instalou à mão, o "Manter o endereço atual (no computador)". |
| **fixo** | Categoria de despesa que se repete todo mês (ex.: aluguel, internet). Um dos valores de `GRUPOS`. |
| **variável** | Categoria de despesa que varia de mês a mês (ex.: mercado, lazer). Um dos valores de `GRUPOS`. |
| **economia** | Categoria de despesa negativa/sobra guardada no mês. Fechamento do mês guarda a sobra realizada aqui. |
| **meta** | Plano mensal da categoria Guardar; o que falta dela fica reservado no disponível. Não é saldo nem caixinha. |
| **caixinha** | Saldo à parte e permanente, formado por entradas positivas: a sobra do fechamento, o guardado confirmado da meta (a partir da 3.11.0) e o dinheiro de fora. No fechamento, é um destino alternativo a transportar a sobra. O saldo não entra em renda, disponível, sobra, meta, médias nem totais do ano; o que volta ao orçamento é o resgate. |
| **sobra do ano** | Parte do saldo da caixinha vinda de fechamentos do ano do resgate, em meses anteriores a ele, ainda não usada por outro resgate. Abate o resgate: é transferência, não renda nova. |
| **guardado da meta** | Entrada `g<idDoLançamento>` na caixinha, criada pelo lançamento novo e positivo da categoria de economia. Acompanha edição e deleção do lançamento; só os vínculos a partir da 3.11.0 entram, sem migração dos antigos. Não é a mesma coisa que a meta (plano) nem que o dinheiro de fora. |
| **renda extra** | Parte do resgate que a sobra do ano e o guardado da meta não cobrem: dinheiro de fora ou de anos anteriores. Conta no resultado e na sugestão de meta. |
| **resgate caixinha** | Lançamento de renda na categoria técnica Resgate Caixinha (`categoriaResgate`), no mês de destino, criado pela folha da caixinha. O sistema o divide em sobra do ano, guardado da meta e renda extra. |
| **plano / orçamento** | Valor planejado para uma categoria em um mês, guardado na aba `orcamento`. "Plano" é o nome na UI; "orçamento" é o nome da aba. |
| **ritmo** | Fração do mês já decorrida (dia ÷ dias do mês), a marca vertical nas barras de consumo. Não é percentual do plano. |
| **acima do ritmo** | Estado de uma categoria variável — ou do conjunto variável no Plano do mês — quando, a partir de 25% do mês, a projeção do gasto até o fim (gasto ÷ ritmo) passa do plano. Antes dos 25%, e nas categorias fixas, na renda e em Guardar, não existe. Não é o mesmo que **acima do plano**, que é o gasto já acima do plano. |
| **lançamento** | Uma entrada na aba `lancamentos`: despesa, receita ou transferência, com data e categoria. |
| **categoria** | Uma entrada na aba `categorias`, com nome, grupo (`fixo`, `variavel`, `renda`) e ordem. |
| **cor do app** | Preferência da instalação: azul, verde, dourado, laranja ou rosa, guardada em `config` (chave `cor`) e aplicada ao app e ao favicon. No Android o ícone do atalho acompanha; no iPhone, não. Não é a cor de categoria, que é dado. |
| **revisão** | Número inteiro incrementado a cada sincronização; o app usa `estado()` para saber se precisa recarregar. |
| **importar** | Operação que traz dados de outra planilha/cópia de segurança para dentro do app atual. |
| **fechamento** | Ação de fechar um mês passado: as pendências aparecem uma a uma e a sobra realizada é guardada. |
| **recorrência** | Conta ou renda que se repete todo mês, guardada na aba `recorrencias`: valor, dia, débito automático, início e fim. Não é o mesmo que o plano: sem plano gravado, o plano do mês é a soma delas. Na tela chama-se **Todo mês**. |
| **Todo mês** | O bloco da folha da categoria que lista e edita as recorrências dela. |
| **Não vem em {mês}** | Marca `pular:AAAA-MM:<id>` que tira uma recorrência de um único mês, sem apagá-la. Não é o mesmo que **Encerrar**, que dá fim à recorrência a partir de um mês. |
| **parcela** | Lançamento de uma compra dividida em 2 a 48 vezes, com id `p{grupo}-{kk}` e descrição "base (k/n)". A soma é o total da compra. Cai no mês em que será paga, não no da compra. |
| **transporte de sobra** | Lançamento de renda `sAAAAMM`, dia 1, que leva a sobra realizada de um mês ao seguinte, na categoria "Sobra do mês anterior" (`categoriaSobra`). Entra no disponível, mas não nos totais de renda do ano, na meta nem nas médias. Não é o mesmo que guardar na caixinha: o transporte entra no disponível do mês seguinte; a caixinha não. |
| **importar extrato** | Traz lançamentos de um CSV ou OFX do banco, lido no navegador, com prévia e Desfazer. Não é o mesmo que **importar** (backup JSON). |
| **fatura de cartão** | Opção do importar extrato que inverte o sinal: no cartão as compras vêm positivas. |
| **instalador** | Projeto Apps Script separado (`instalador/`) que cria a planilha, copia o código e publica o web app no Drive do usuário. |
| **cartão de crédito** | Cadastro em Ajustes (nome, fechamento, vencimento, limite opcional), guardado na aba `cartoes`. A compra com "Pago com" é um lançamento comum da categoria. |
| **fatura** | Agrupamento das compras de um cartão no mês de pagamento, mostrado no Mês. Mostra o total e nunca soma em dobro. Não é a **fatura de cartão** do importar extrato. |
| **fechamento do cartão** | Dia do mês em que o cartão fecha a fatura. Compra até esse dia (inclusive) entra na fatura que fecha naquele mês. Não é o **fechamento** do mês. |
| **vencimento do cartão** | Dia do mês em que a fatura é paga. Se cai depois do fechamento, é paga no mês do fechamento; senão, no seguinte. |
| **mês de pagamento da fatura** | Mês em que a compra no cartão conta, em regime de caixa. A data real da compra não é guardada. |
| **Diagnósticos** | Folha em Ajustes com versão, revisão, fila, última sincronização, operações recusadas e sinais da planilha. Só contagens e datas. |
