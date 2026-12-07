# Resgate da caixinha: sobra do ano, renda extra e alocação automática

> Plano de 07/12/2026, complemento de `071226-caixinha.md`.
> Status: ajustado em 07/12/2026 (ordem da sobra, saldo corrido, resgate como lançamento único, pontos de cálculo conferidos no código); Confirmação completa em 07/12/2026. Executado em 07/12/2026 no branch `caixinha` (T-035 a T-040, feature implementada).

## O que o usuário fixou

1. **Quem usa não escolhe origem.** O sistema tem de saber, sozinho, quanto do resgate vem das sobras de meses anteriores e quanto é dinheiro de fora.
2. **A caixinha é permanente, não pertence a um ano.** Quando o ano vira, o saldo inteiro passa a ser renda extra, porque o ano novo ainda não tem soma de sobras para abater. As sobras de cada ano só abatem resgates daquele ano.
3. **Manual é só dinheiro de fora.** A única forma de entrar sobra é o fechamento de mês na caixinha.
4. **Nova linha: Resgate Caixinha.** É a categoria/lancamento do resgate no mês.
5. **A soma das sobras é um total na tela, mas nos bastidores cada sobra e cada resgate precisam ser separados.** O total sozinho não permite saber o que conta no ano.

## Modelo em uma frase

A caixinha é um estoque permanente; o ano é uma camada. O que foi guardado de sobra no ano corrente abate resgate do mesmo ano (transferência, não conta de novo); o resto do saldo é **renda extra** e conta quando resgatado. Num resgate para um ano novo, a camada de sobra começa vazia e o saldo inteiro é extra. Vale o ano do mês de destino do resgate, não a data de hoje.

## O que é controlado

Cada movimento tem uma origem. Nenhuma é gravada: sai da aba onde o movimento mora e do id.

| Origem | Onde mora e como entra | Vale para o abatimento? |
|---|---|---|
| sobra | aba `caixinha`, id `cAAAAMM`; fechamento de um mês na caixinha, com `ano`/`mes` do mês de origem | sim, só para resgate do mesmo ano com mês de destino posterior ao da sobra |
| fora | aba `caixinha`, qualquer outro id; **Guardar** manual, dinheiro que nunca passou pelo orçamento | não; é sempre extra |
| resgate | aba `lancamentos`, categoria **Resgate Caixinha**; **Resgatar** grava um lançamento positivo no mês de destino | consome o abatimento e/ou gera extra |

- O saldo total é a soma das entradas menos os resgates.
- **Saldo corrido:** em ordem (ano, mês, dia; a sobra do mês fica no último dia dele), o saldo nunca fica negativo. Sem isso, um resgate datado antes de a sobra existir contaria a mesma sobra duas vezes: no mês dela e como renda extra no mês do resgate.
- `sobraDisponivel(ano, mes)` = sobras desse ano com mês anterior ao mês do resgate, menos a parte de sobra já usada por resgates anteriores daquele ano. Nunca negativa.
- `extra = saldoTotal − sobraDisponivel`. Inclui o saldo de anos anteriores, as entradas manuais de fora e o que passou do abatimento.
- O topo da folha usa `sobraDisponivel(hoje.ano, hoje.mes)`; a prévia do resgate usa o ano/mês da data escolhida.
- A tela mostra **um total** e **duas linhas**: “Sobra de {ano} disponível” e “Renda extra”. Nos bastidores, cada sobra tem ano/mês e cada resgate é alocado; é isso que permite separar o que conta.

## Alocação automática (sem escolha do usuário)

```text
alocarResgates(caixinha, resgates):
  sobras = entradas da caixinha com id cAAAAMM, por (ano, mes)
  resgates = lançamentos da categoria Resgate Caixinha, em ordem (ano, mes, dia, id)
  usadaPorAno = {}            // por ano
  para cada resgate:
    sobrasAte = soma das sobras do MESMO ano com mes < mes do resgate
    disponivel = max(0, sobrasAte - (usadaPorAno[ano] || 0))
    parteSobra = min(valorDoResgate, disponivel)
    parteExtra = valorDoResgate - parteSobra
    usadaPorAno[ano] = (usadaPorAno[ano] || 0) + parteSobra
    guarda { parteSobra, parteExtra } para o resgate
```

Regras da alocação:

- **Sobra primeiro**: o resgate consome o abatimento disponível; o que passar é renda extra.
- **Mesmo ano**: sobra de 2026 não abate resgate de 2027. No ano novo, o abatimento começa em zero.
- **Antes do mês do resgate**: sobra de dezembro não abate resgate de junho, e a sobra do próprio mês também não. O fechamento guarda a `sobraRealizada` (`FolhaMes.html:116`), que já inclui o resgate daquele mês; com `<=`, fechar o mês mudaria o resultado dele mesmo e o resgate abateria a si próprio. Consequência: a sobra de dezembro nunca abate nada e volta como renda extra no ano seguinte, como o usuário fixou.
- **Ordem cronológica**: se um resgate novo for inserido num mês anterior, a alocação do ano é recalculada; resgates seguintes podem virar mais “extra” ou mais “sobra”. O lançamento não muda de valor; muda a parte que conta no ano. Um mês fechado pode ter o resultado mudado assim sem segundo toque: a marca `fechado:` e o valor guardado no fechamento usam a `sobraRealizada`, que leva o total do resgate e não muda com a divisão. Por isso a divisão não realimenta o fechamento nem entra em laço.
- **Sem escolha na tela**: o formulário só mostra a divisão calculada (“R$ 3.000: R$ 2.700 da sobra de 2026, R$ 300 renda extra”). O valor máximo é o menor saldo corrido da data escolhida em diante.

## Efeitos nos cálculos

- O **lançamento do resgate** é único, na categoria de renda **Resgate Caixinha**, com o valor total. Ele entra em `recebida`, no `disponivel` e na `sobraRealizada` do mês.
- O **resultado do mês/ano** desconta só a `parteSobra`:
  `resultado = recebida − jaSaiu − transporte − resgateSobra`
- A `parteExtra` é renda normal: conta no resultado, no ano, na meta e nas médias.
- O gráfico “Sobra mês a mês” e o CSV usam `resultado` nos meses passados. Todo ponto que hoje desconta `transporte` passa a descontar também `resgateSobra`:
  - `TelaInicio.html:147`: `sugestaoMeta()` usa `rendaReal − transporte − gastoConsumoReal`, não `resultado`;
  - `TelaInicio.html:425` e `TelaPlanilhaAjustes.html:52`: mês atual e futuro usam `disponivel − transporte`;
  - `TelaPlanilhaAjustes.html:51` e `FolhaDados.html:400`: linha **Renda** = `recebida − transporte`; descontando `resgateSobra`, Renda − Saídas continua igual à Sobra.
- Todo ponto que hoje trata a categoria Sobra (`ehSobra`) trata também a Resgate Caixinha, por um auxiliar único (`ehTecnica`):
  - `Nucleo.html:327`: `media3()` é a média do lançado por categoria, não do `resultado`; devolve 0, senão sugere plano para o resgate;
  - `FolhaCategoria.html:609`, `TelaPlanilhaAjustes.html:107` e `:110`: grupo fixo em renda, não apaga, selo;
  - `FolhaDados.html:200`: fora da lista de categorias;
  - `Operacoes.gs:85`, `:101` e `Cadastros.gs:327`: servidor e importação protegem a categoria.
- A categoria técnica não aceita plano; com plano, entraria em “A receber”.
- A nova linha **Resgate Caixinha** mostra o total resgatado; o resultado desconta a parte de sobra. A folha da caixinha e o detalhe no Extrato mostram a divisão.
- O saldo da caixinha não entra em nenhum total; o que entra é o lançamento do resgate no mês, com a divisão acima.

## Exemplo com números

| Quando | Evento | Caixinha | Sobra do ano disponível | Renda extra | Efeito no ano |
|---|---|---:|---:|---:|---|
| out/2026 | fechar outubro, sobra 4.700, guardar na caixinha | 4.700 | 4.700 | 0 | sobra já contada em outubro |
| nov/2026 | resgate 2.000 para novembro | 2.700 | 2.700 | 0 | novembro desconta 2.000 do resultado |
| dez/2026 | Guardar manual (dinheiro de fora) 1.000 | 3.700 | 2.700 | 1.000 | ainda não conta |
| dez/2026 | resgate 3.000 para dezembro | 700 | 0 | 700 | dezembro desconta 2.700 e conta 300 |
| jan/2027 | resgate 700 para janeiro | 0 | 0 | 0 | 2027 conta 700 como renda extra |

No último passo, a sobra de 2026 não abate 2027: o ano virou e o saldo remanescente é todo extra. Se o resgate de 700 fosse para fevereiro de 2027, com janeiro fechado antes com sobra de 500 na caixinha (saldo 1.200), usaria 500 da sobra de 2027 e 200 de renda extra. A sobra de janeiro não abate resgate de janeiro; a de 2026 continua fora do abatimento.

## Dados e operações

- A aba `caixinha` não muda (`id | ano | mes | dia | descricao | valor`) e passa a guardar só entradas positivas:
  - fechamento: id `cAAAAMM` (`idCaixinha`), `ano`/`mes` do mês de origem;
  - Guardar manual: id de `novoIdCaixinha()` (13 caracteres, nunca casa com `cAAAAMM`).
- O resgate é **um lançamento só**, positivo, na categoria **Resgate Caixinha**, no mês de destino, com id comum (`novoId()`). Sem par, sem sufixo, sem movimento negativo na caixinha.
- Saldo da caixinha = entradas da aba `caixinha` − lançamentos da categoria Resgate Caixinha, de todos os anos (a aba `lancamentos` já carrega inteira). A lista da folha junta os dois, em ordem de data.
- A caixinha é onde se cria, edita e apaga o resgate; o Extrato abre somente leitura com **Abrir caixinha**. A escolha de categoria do lançamento não lista a Resgate Caixinha.
- Nenhuma operação nova:
  - `lanc`/`lanc-` na categoria Resgate Caixinha (a nova ou, numa edição, a antiga): o servidor valida o saldo corrido e recusa se ficar negativo;
  - `caixinha`: só valor positivo; o servidor recusa negativo;
  - `caixinha-`: o servidor valida o saldo corrido;
  - `orc` e `rec` na categoria Resgate Caixinha: recusados, porque plano ou recorrência poria o resgate em “A receber”.
- `alocarResgates(caixinha, resgates)` é função pura do domínio e devolve `{ id → { parteSobra, parteExtra } }`. O `Nucleo` soma a `parteSobra` por mês de destino e passa `p.resgateSobra` para `contasDoMes`; o resultado desconta essa soma.
- A categoria **Resgate Caixinha** nasce no primeiro resgate, como a da sobra (`FolhaMes.html:30`): o mesmo lote leva `cat` + `cfg categoriaResgate` + `lanc`, e o Desfazer tira os três. É de renda e protegida: não apaga, não muda de grupo, tem selo próprio.
- Backup formato 4 (o da 3.8.0, ainda sem Release) leva `config.categoriaResgate`; a importação recusa entrada negativa na caixinha e saldo corrido negativo. Sem regra de dados antigos: nenhuma planilha real tem caixinha.

## Regra

R-011 passa a ter estas camadas:

1. O **saldo** da caixinha não entra em nenhum total, disponível, sobra, meta ou média.
2. O **resgate** é um lançamento no mês de destino; entra no disponível e na sobra realizada.
3. A parte do resgate coberta por sobras do **mesmo ano, de meses anteriores ao do resgate**, é transferência e fica fora do resultado do ano, da meta e das médias.
4. A parte não coberta é **renda extra** e conta no resultado do ano, na meta e nas médias.
5. Resgate para um ano novo começa sem abatimento: o saldo vindo de anos anteriores é extra. Vale o ano do mês de destino.
6. O resgate é um lançamento só, na categoria Resgate Caixinha; edita-se pela caixinha; o Extrato é somente leitura.
7. O saldo corrido da caixinha nunca fica negativo, em nenhuma data; o abatimento é recalculado quando uma sobra ou um resgate muda.

**Por quê:** a mesma sobra não pode contar duas vezes no mesmo ano; dinheiro de fora, ou de anos anteriores, é renda nova quando volta ao orçamento; e ninguém deve precisar decidir isso na tela.

## UI

### Folha da caixinha

- Topo: **Saldo** total; **Sobra de {ano} disponível**; **Renda extra**.
- Lista:
  - fechamento: “Sobra de {mês}”, selo **Sobra**;
  - manual: “Dinheiro de fora”, selo **Renda extra**;
  - resgate: “Resgate para {mês}”, selo com a divisão “R$ X da sobra · R$ Y renda extra”.
- **Guardar**: só dinheiro de fora; texto “Conta como renda extra quando você resgatar.”
- **Resgatar**:
  - valor, data, descrição;
  - a data define o mês de destino e a prévia da divisão;
  - sem escolha de origem;
  - valor máximo = menor saldo corrido da data em diante;
  - mês fechado pede o segundo toque; mês fechado com destino Caixinha recusa (é guardar menos: feche de novo com valor menor);
  - o aviso de sucesso oferece Desfazer.
- Editar um resgate altera valor/data/descrição do lançamento; a divisão é recalculada. Apagar remove o lançamento. Apagar uma entrada só é permitido se o saldo corrido continuar não negativo; a alocação dos resgates se ajusta sozinha.

### Extrato

- O resgate aparece como **Resgate Caixinha** (renda).
- Tocar abre somente leitura: valor, mês, “R$ X da sobra de {ano} · R$ Y renda extra” e **Abrir caixinha**. Sem editar/apagar ali.
- Não entra em “A receber”: a categoria técnica não tem plano.

### Números

- O mês de destino: renda recebida, disponível e sobra realizada incluem o total do resgate; a linha **Renda** da tabela do ano e do CSV desconta a parte de sobra, como já desconta o transporte.
- O resultado do mês/ano desconta só a parte de sobra.
- No ano novo, o resgate é todo extra até existir sobra fechada daquele ano em mês anterior ao do resgate.
- A linha **Resgate Caixinha** na Planilha/Mês mostra o total; o resultado do ano desconta a parte de sobra.

## Casos de borda

- **Resgate maior que o saldo corrido:** recusa no formulário e no servidor.
- **Resgate datado antes de uma sobra existir:** essa sobra não abate nem dá saldo; se o saldo corrido na data não cobre, recusa.
- **Resgate em mês fechado:** segundo toque; `atualizarFechamento` regrava só a marca `fechado:`; o movimento da caixinha e o Levar daquele fechamento não mudam sozinhos. Se o destino daquele fechamento foi Caixinha, recusa: fechar de novo devolveria o resgate à caixinha. Desfazer restaura o resgate e a marca.
- **Fechar de novo com sobra menor:** o abatimento cai; resgates podem virar mais extra; o resultado do ano é recalculado; a soma de sobras nunca fica negativa.
- **Apagar uma sobra usada:** o abatimento cai e os resgates se reclassificam; se o saldo corrido ficar negativo, recusa.
- **Apagar uma entrada de fora usada:** o saldo cai; se o saldo corrido ficar negativo, recusa.
- **Resgate em ano anterior:** usa a sobra daquele ano até o mês; o resultado daquele ano muda; o saldo permanente e o extra do ano corrente caem.
- **Resgate em ano futuro:** a sobra disponível é a registrada até o mês (normalmente zero); se sobras forem fechadas depois, a alocação é recalculada e a divisão pode mudar.
- **Importação:** entrada negativa na caixinha ou saldo corrido negativo: recusa com motivo.
- **Outro aparelho:** o resgate é um `lanc` comum; a fila e o realinhamento que já existem bastam. Dois aparelhos resgatando ao mesmo tempo: o servidor valida o saldo corrido na ordem de chegada e recusa a operação que estourar.

## Alternativas descartadas

- **Usuário escolhe sobra/fora:** ele não quer decidir; a tela ficaria pedindo uma informação que o sistema já tem.
- **FIFO puro entre sobras e fora:** a sobra de anos anteriores entraria no abatimento, contrariando a virada do ano.
- **Contar dinheiro de fora na entrada:** anteciparia renda que ainda está fora do orçamento.
- **Uma categoria para cada tipo:** o usuário pediu uma linha só, **Resgate Caixinha**; a divisão fica nos bastidores.
- **Editar o resgate pelo Extrato:** a edição genérica não mostra a divisão nem o saldo; a caixinha fica como o único lugar de edição.
- **Par `c…`/`r…` (movimento negativo na caixinha + lançamento):** a mesma informação em duas abas, gravação nos dois lados, par órfão e validação de pares na importação; o lançamento sozinho já diz valor, data e mês.
- **Coluna `origem`:** repetiria o que a aba e o id já dizem; duas fontes poderiam divergir.

## Testes

- **Domínio:** `alocarResgates` com os exemplos da tabela, inclusive a virada de ano, o resgate antes da sobra do mês, a sobra de dezembro não abatendo junho, a sobra do mês não abatendo o resgate do mesmo mês, vários resgates, a reclassificação após apagar sobra e o saldo corrido negativo recusado.
- **Cálculos:** `contasDoMes` com `p.resgateSobra`; `resultado` desconta só a sobra; `disponivel`/`sobraRealizada` com o total; `sugestaoMeta` desconta a sobra do resgate; `media3` da Resgate Caixinha é 0; linha Renda e gráfico do mês atual descontam a sobra.
- **Servidor:** `lanc`/`lanc-` na categoria Resgate Caixinha com saldo corrido (criar, mudar valor, data ou categoria, apagar); `caixinha` negativo recusado; `caixinha-` com saldo corrido; `orc`/`rec` recusados na categoria; `cfg categoriaResgate` só aceita categoria de renda; proteção da categoria; importação/backup.
- **E2E:** fechar outubro na caixinha, Guardar de fora, resgatar com divisão automática, conferir o mês e o ano, virar o ano e ver tudo extra, a linha Resgate Caixinha, o Extrato somente leitura, editar/apagar, mês fechado, 390 px.
- **Regressão:** fechamento Levar/Caixinha/Deixar, transporte de sobra, meta de Guardar, caixinha fora do índice do ano, backup 1–4.

## Spec e docs

- `spec/regras.md`: R-011 com as sete camadas e o “Como fazer em vez disso” novo (`alocarResgates`, `ehTecnica`, saldo corrido).
- `spec/glossario.md`: **sobra do ano**, **renda extra**, **resgate caixinha**.
- `spec/produto.md`: caixinha só com entradas positivas, origem pelo id, resgate como lançamento na categoria Resgate Caixinha, `config.categoriaResgate`, regra de `resultado`.
- `spec/features/caixinha.md`: nova US/AC/grafo.
- `docs/USAR.md`: Guardar só de fora, Resgatar com divisão automática, virada do ano.
- `docs/ARQUITETURA.md`: `alocarResgates`, `sobraDisponivel`, categoria técnica (`ehTecnica`), saldo corrido, importação.
- `CHANGELOG.md`: 3.8.0.

## Rollback

Sem Release da 3.8.0, rollback é não fazer merge. Depois do Release, reverter não é inerte: o leitor antigo soma o lançamento do resgate inteiro como renda, sem abater a sobra, e o ano conta a sobra duas vezes; o saldo da caixinha deixa de descontar os resgates. Antes de reverter, apagar os resgates pela caixinha ou aceitar a diferença. A R-011 volta ao texto anterior.

## Confirmação

Tudo aprovado em 07/12/2026: 1 e 5 com “sim”; 2, 3 e 4 são as respostas 1, 3 e 4 do usuário (seção “O que o usuário fixou”).

1. **Aprovado.** A alocação é **sobra do mesmo ano, de meses anteriores ao do resgate, primeiro**, depois renda extra; resgate para um ano novo começa sem sobra disponível e o saldo todo é extra.
2. **Aprovado.** A tela mostra a divisão calculada, mas **não pergunta** a origem.
3. **Aprovado.** **Guardar** manual é só dinheiro de fora; sobra só pelo fechamento.
4. **Aprovado.** A nova linha é **Resgate Caixinha**, categoria de renda protegida.
5. **Aprovado.** Mantém 3.8.0.

Incorporado em 07/12/2026: saldo corrido em toda data, resgate como lançamento único (sem par e sem coluna `origem`) e nenhuma regra de dados antigos.
