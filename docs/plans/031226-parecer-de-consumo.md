# Parecer de consumo: 03/12/2026

Status: proposto. Segundo parecer do projeto. Janela pós-kit: `--dias 7` (26/11 a 03/12), porque o kit entrou em 25/11 às 17:20 e `--dias 8` ainda carrega a sessão `ffb824ed` de 25/11 (US$ 111 dos US$ 165).

## Números

- CUSTO POR ENTREGA: US$ 3.36 (US$ 53.77 no Claude Code / 16 commits feat, fix ou refactor). Sem referência de antes do kit: a linha `RETRABALHO antes do kit` não sai (`.claude/consumo-kit` ausente, e o histórico anterior a 25/11 não tem entrega com prefixo).
- Janela: 7 dias, 1303 chamadas de Claude Code, US$ 53.77. Composição: leitura de cache 23.7%, gravação 38.1%, saída 38.1%. Opus (principal) US$ 40.58 (75%), Sonnet (`pleno`) US$ 11.65 (22%), Haiku US$ 1.54 (3%).
- `DELTA`: não há `.claude/consumo-baseline.json`, então não sai.
- Tabela de preço: estava ausente (`.claude/precos.json`), todo custo saía US$ 0.00. Gravada hoje pela página do provedor: Opus 5.5 (4/20/0.20), Sonnet 5.5 (2/10/0.10), Haiku 5.5 (0.10/0.50/0.01, e 0.50/2.50/0.05 acima de 100k de prompt). Os três modelos em uso têm preço.
- Cache: taxa de acerto da principal 95.8% (piso 90%), subagentes 92.9%. TTL de 1 h em 100% dos tokens da principal e 0% dos subagentes, igual à linha `TTL recomendado` (principal 1 h, subagentes 5 min).
- Contexto: média 78k, p90 142k, pico 166k, 0% acima de 200k. Preâmbulo da principal 39.5k.
- Delegação 63.3% (meta 50%). LOTE 80.6% das respostas com 1 ferramenta (meta abaixo de 60%, violada).
- Qualidade: ERROS 72 (negação do ambiente 47, falha real 25). RETRABALHO 37.5% (6/16); por executor: `mecanico` 0% (0/2), `pleno` 50% (3/6), misto 0% (0/1), sem tarefa 100% (1/1); entregas com tarefa citada 90%.
- Alerta de qualidade: nenhum que o medidor consiga provar. O retrabalho de 37.5% é alto, mas sem série de antes não diz se piorou. O n por executor (2 e 6) é pequeno demais para vetar ou autorizar descer trabalho ao `mecanico`.

## O ciclo anterior

Medida pós-kit (`--dias 7`) contra a do parecer de 25/11 (14 dias, pré-kit).

| Correção do ciclo | Chegou | Efeito | Conclusão |
|---|---|---|---|
| `general-purpose` negado (`settings.json`, `permissions.deny`) | sim | 490 chamadas, US$ 28.62 → 0 chamadas na janela | manter |
| `effortLevel: high` (`settings.json`) | sim | `max` 719 chamadas, US$ 23.81 → 26 chamadas, US$ 6.97; ainda há 154 chamadas em `xhigh` ligadas à mão | manter |
| `CLAUDE_CODE_AUTO_COMPACT_WINDOW` 200000 | sim | chamadas acima de 200k: 36% → 0%; pico 966k → 166k | manter |
| `aviso-contexto` (pausa, `TTL_MINUTOS = 60`) | sim | regravação por pausa US$ 20.99 (10.2%) → US$ 2.43 (4.5%) | manter |
| `aviso-leitura` (`LIMITE = 8000`) | sim | `resultado:Read` 33.4% → 17.1% do contexto; `resultado:Bash` 27.4% → 42.1% | manter para Read; Bash vira melhoria 2 |
| `aviso-lote` (`SEQUENCIA = 3`) | sim | LOTE 82.4% → 80.6%, quase nada | ajustar: melhoria 1 |
| Delegação | sim | 45.1% → 63.3% | manter |
| Kit de 02/12 (`6dcb810`, medição honesta, `trava-escrita`) | parcial | `medir-consumo.py` e `statusline.py` iguais ao kit; `precos.json` não foi criado pela atualização; `settings.json` do projeto sem 4 allows do kit (`medir-consumo.py`, `medir-mcp.py`, `aviso-lote.test.py`, `verificar-template.sh`) e sem o `aviso-delegacao` no matcher do `chrome-devtools-mcp` | achado: atualização incompleta, rodar a atualização do ambiente |

Nenhuma correção piorou a qualidade pelos indicadores disponíveis.

## Experimento em curso

Nenhum.

## Melhorias propostas

Todas são do medidor (`pecas/claude/medir-consumo.py` do kit). Motivo: com a janela pós-kit, as alavancas de configuração já fizeram o efeito (ciclo acima), e o que sobra não tem número que separe o evitável do necessário. A skill proíbe mudar sem esse número.

Decisão do usuário em 03/12: 1 e 3 aprovadas como proposta ao kit, com o trabalho feito no kit e não no projeto. A 2 foi recusada (ver Recusadas).

### 1. Medidor: LOTE evitável (leituras puras seguidas) — aprovada, proposta ao kit

- Evidência: `LOTE 80.6% ... meta abaixo de 60% VIOLADA (1:974 2:160 3:38 4+:37) | pleno 90.8% (n=426) | principal 82.1% (n=390)`. Pré-kit 82.4%: o `aviso-lote` não mexeu na taxa. A taxa não separa lote evitável de encadeamento que depende do resultado anterior; sem isso, baixar `SEQUENCIA` é chute.
- Mudança: em `.claude/medir-consumo.py`, onde sai a linha `LOTE` (`.claude/medir-consumo.py:942`, hoje só a fração de respostas com 1 ferramenta), somar uma linha `LOTE evitavel`: pares de respostas seguidas de 1 ferramenta de leitura pura (Read, Grep, Glob, Bash com `sed -n`, `cat`, `ls`, `grep`, `head`) do mesmo agente, por agente. Atualizar o teste `claude/medir-consumo.test.py`. Depois, com o número, decidir `SEQUENCIA` (`.claude/hooks/aviso-lote.py:25`, hoje 3).
- Economia: 53.77 × 0.747 (974 de 1303 chamadas são respostas de 1 ferramenta) × 0.10 (parte que viraria lote) × 0.6 (fração do custo médio que a chamada poupada evita: leitura, incremento e saída) = ~US$ 2.4 por semana, teto até a medida confirmar.
- Risco: nenhum na qualidade; só leitura do transcript.
- Indicador: o teste do medidor passa; o parecer seguinte lê `LOTE evitavel`. Reverter se o medidor passar a falhar em transcript sem a ferramenta.

### 2. Medidor: tamanho do resultado de Bash e Read

- Evidência: `O QUE OCUPA O CONTEXTO`: `resultado:Bash 21M 42.1%`, `resultado:Read 8M 17.1%`; `Bash por cabeca: sed 17.1% | grep 12.2% | cat 7.1%`; `resultado:Bash por agente: pleno 16.6% | principal 16.3%`. Há `LIMITE = 8000` (`.claude/hooks/aviso-leitura.py:18`) e `BASH_MAX_OUTPUT_LENGTH` 15000 (`.claude/settings.json`, `env`), mas nenhum número diz quanto dos resultados passa deles.
- Mudança: em `.claude/medir-consumo.py`, no ponto em que `resultado:{nm}` é somado (`.claude/medir-consumo.py:605`), guardar o tamanho em caracteres de cada resultado e imprimir `RESULTADO tamanho` por ferramenta: mediana, p90 e % acima do `LIMITE` do `aviso-leitura`. Teste em `claude/medir-consumo.test.py`. Depois, com a % acima do limite, decidir se `LIMITE` ou `BASH_MAX_OUTPUT_LENGTH` baixam.
- Economia: 53.77 × 0.237 (leitura de cache) × 0.421 (parte do contexto que é resultado de Bash) × 0.20 (corte hipotético) = ~US$ 1.1 por semana, só pela leitura de cache; a gravação incremental soma mais.
- Risco: nenhum na qualidade; baixar o teto de saída do Bash seria a mudança seguinte, e ela esconderia o meio de saída de teste, por isso fica para depois do número.
- Indicador: o teste do medidor passa. Na mudança seguinte, `ERROS` com saída diferente de zero acima de 25 por semana manda reverter.

### 3. Medidor: negação do ambiente por trava de origem — aprovada, proposta ao kit

- Evidência: `ERROS 72, ~6M de contexto desperdicado | negacao do ambiente 47 | Bash, negacao do ambiente: grep 8, sed 7, ls 6, rm 3`. `ls`, `grep`, `cat`, `head` e `sed -n` estão no `allow` (`.claude/settings.json`, linhas 112 a 120), então a negação vem de outra trava (`safety-net`, `trava-escrita`, `trava-pleno` ou caminho do `deny`), e o medidor só diz "negação do ambiente".
- Mudança: em `.claude/medir-consumo.py`, `classe_erro` (`.claude/medir-consumo.py:439`, hoje devolve as 3 classes de `CLASSES_ERRO`, linha 161): subclassificar a negação do ambiente pelo nome da trava que aparece no texto do resultado, e somar a linha `negacao por trava`. Teste em `claude/medir-consumo.test.py`.
- Economia: custo da janela ligado a contexto = 53.77 × (0.237 + 0.381) = 33.2; 6M de 102M de contexto lido = 5.9%; 33.2 × 0.059 × 0.5 (metade evitável) = ~US$ 1.0 por semana.
- Risco: nenhum na qualidade. Se o texto do resultado não trouxer o nome da trava, a subclasse sai `desconhecida`, e a melhoria não entrega nada.
- Indicador: o teste do medidor passa e `desconhecida` fica abaixo de 20% das negações. Reverter se ficar acima.

## Recusadas

- Melhoria 2 (tamanho do resultado de Bash e Read), recusada pelo usuário em 03/12: a métrica já existe. O medidor do kit mostra isso em `O QUE OCUPA O CONTEXTO`, nas sublinhas `resultado:Bash por agente` e `resultado:Read por agente`. O `.claude/medir-consumo.py` do projeto é idêntico ao do prumo 1.4.0 (conferido com `cmp`), então não há cópia desatualizada a apontar.
- `--desde AAAA-MM-DD` e aviso de marco ausente (melhoria 1 do parecer de 25/11, que ficou sem decisão): `--dias 7` já deu a janela pós-kit (começa em 26/11), então `--desde` não acrescenta. Só o aviso de marco ausente ainda faria falta, mas a medida do `RETRABALHO antes do kit` morre antes, porque o histórico anterior a 25/11 não tem entrega com prefixo: um aviso não cria série.
- Baixar `max` e `xhigh` na principal: 26 chamadas em `max` custam US$ 6.97 (13% da janela, 268 mUS$ por chamada), mas a escolha é do usuário por tarefa, o rodapé já a mostra em vermelho, e com n=26 não há qualidade medível. Esforço só entra como experimento de 100 chamadas.
- Baixar `SEQUENCIA` do `aviso-lote` de 3 para 2: sem o número da melhoria 1, é ruído extra no contexto de cada resposta sem prova de que as respostas seguidas eram independentes.
- Descer trabalho do `pleno` ao `mecanico`: o `pleno` leva 89% do gasto dos subagentes (US$ 11.65 de US$ 13.10), mas o estudo de amostra de prompts já foi feito no kit (plano 011226-5, executado no 021226), e o retrabalho por executor (`pleno` 50% com n=6, `mecanico` 0% com n=2) não autoriza mudança.
- Limitar o contexto do `mecanico` a 100k (Haiku 5.5 cobra 5 vezes acima disso): o Haiku inteiro custa US$ 1.54 por semana, teto sem retorno.
- Mudar MCP ou `CLAUDE.md` para baixar o preâmbulo: `.mcp.json` está vazio e o `CLAUDE.md` tem 4.5 KB. Os 39.5k vêm de skills e servidores da conta do usuário, fora do kit.
- TTL: a recomendação (principal 1 h, subagentes 5 min) já é o que está em uso.

## Linha de base

Não regravar. Nenhuma correção aprovada chegou pela atualização desde o parecer anterior (o primeiro ficou `proposto`). Antes de uma regravação valer, é preciso rodar a atualização do ambiente (settings e `precos.json` incompletos), aprovar as correções acima e juntar 100 chamadas depois. Passo do projeto, não do kit: gravar um commit de referência em `.claude/consumo-kit` (`8ad221b`, de 25/11, é o da spec).

Atualização de 03/12: as 3 allows que faltavam entraram no `settings.json` (a do `verificar-template.sh` ficou fora, porque o script não existe no projeto). O `.claude/consumo-kit` não foi gravado. O `8ad221b` é a instalação do spec-kit, em 25/11. O prumo entrou em 03/12 e ainda não foi commitado. Além disso, os 30 dias antes do `8ad221b` têm 0 commits `feat`, `fix` ou `refactor`, então a linha `RETRABALHO antes do kit` sairia vazia com esse marco.
