# Feature: Descrição no celular

> status: implementada
> Nota: plano em `docs/plans/081226-descricao-no-celular.md`, aprovado em 08/12/2026.

## Contexto

No **Novo lançamento** do celular, tocar em **Descrição** abre o teclado do sistema por cima do teclado de dígitos do app. Em telas baixas o campo fica sob o teclado e a folha rola; no Redmi Note 9S o teclado chega a piscar, e no Poco F7 os dois teclados e a rolagem tornam o lançamento confuso. Além disso, `Enter` no campo salva o lançamento, embora no celular a tecla de ação do teclado signifique "terminei de digitar".

## Fora de escopo

- A tela do computador, que continua com o campo de uma linha e `Enter` para salvar.
- O valor, a data, as categorias, o parcelamento, o cartão, o cálculo, o servidor e o formato dos dados.
- Sugestões de descrição diferentes das que já existem.
- Salvar automaticamente pelo teclado do sistema.

---

## Histórias

### US-026 — Escrever a descrição sem brigar com dois teclados

Como quem lança pelo celular, quero tocar na descrição e digitar com o teclado do sistema no lugar do teclado de dígitos, para concluir a descrição sem o campo sumir nem o lançamento ser salvo sem eu mandar.

#### AC-087 — O modo de escrita tira o teclado de dígitos

- **Dado** o Novo lançamento aberto no celular
- **Quando** toco no campo **Descrição**
- **Então** a folha entra no modo de escrita, o teclado de dígitos e as categorias somem
- **E** o campo de descrição continua focado e o valor aparece compacto, com categoria e data

#### AC-088 — O campo e as ações continuam visíveis com o teclado do sistema

- **Dado** o modo de escrita aberto no celular
- **Quando** a área visível encolhe para a altura de um teclado do sistema (540 px)
- **Então** o campo, o botão de concluir a descrição e o botão **Salvar** ficam dentro da tela
- **E** a folha não ganha rolagem própria

#### AC-089 — Concluir não salva

- **Dado** o modo de escrita com uma descrição digitada
- **Quando** pressiono a tecla de ação do teclado (`Enter`) ou toco no botão de concluir
- **Então** o modo de escrita fecha, o valor e a descrição permanecem e o teclado de dígitos volta
- **E** nada é gravado até tocar em **Salvar**

#### AC-090 — O computador não muda

- **Dado** o Novo lançamento no computador
- **Quando** foco a descrição
- **Então** o campo continua de uma linha, sem o modo de escrita
- **E** `Enter` continua salvando o lançamento

---

## Notas técnicas

- Só o front muda: `abrirNovo()` em `src/FolhaLancamento.html`, regras em `src/Estilos.html`.
- No celular, `#nv-desc` é um `textarea` (uma linha no modo normal, expandido em `descrevendo`); no computador continua `input`.
- A folha ganha a classe `descrevendo` no clique do campo e, como reserva, no foco (num `setTimeout` de 0). A classe esconde `.nv-teclado-area`, `.nv-cats-area` e `.nv-opcoes`, compacta o valor e expande o corpo.
- Enquanto `descrevendo`, as variáveis `--vvh` e `--kb` vêm de `window.visualViewport`; sem a API, valem `innerHeight` e zero. O ajuste não chama `blur()`.
- `Enter` no `#nv-desc` do celular conclui (`enterkeyhint="done"`); no computador o `keydown` da folha continua chamando `salvar()`.
- O botão de concluir tem ícone de check e nome acessível "Concluir descrição".
- O véu ignora um clique até 400 ms depois de um toque na folha: a mudança de altura do modo de escrita não pode fechar a folha no meio do gesto.

**Contrato da tela (`ContratoDescricaoToque`)**

- Folha do Novo no celular: `class="folha ... nv-toque"` e, no modo de escrita, também `descrevendo`.
- `#nv-desc` é `TEXTAREA` no celular e `INPUT` no computador.
- Em `descrevendo`, `.nv-teclado-area`, `.nv-cats-area` e `.nv-opcoes` não são exibidos; `#nv-desc`, `[data-f="desc-pronto"]` e `#nv-salvar` estão visíveis.
- `Enter` ou `[data-f="desc-pronto"]` remove `descrevendo`; o valor de `#nv-desc` não muda e nenhuma operação é registrada.
- A folha em `descrevendo` usa `--vvh`/`--kb`; sem `visualViewport`, `--vvh` é `innerHeight` e `--kb` é zero.
- `src/Folhas.html` guarda o instante do último `pointerdown` na folha; o véu ignora o clique por 400 ms.

---

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-039 | No celular, `Enter` na descrição conclui a escrita em vez de salvar; o botão Salvar continua a única ação de gravação | confirmada | Decisão do plano de 08/12/2026 |
| ASM-040 | Esconder categorias e datas durante a escrita não perde nada: os valores continuam no estado e voltam ao concluir | confirmada | Decisão do plano de 08/12/2026 |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|

---

## Grafo de execução

```plano
limite: 2
justificativa: 4 tarefas; o código da folha tem um dono só, o teste corre ao lado e a documentação e o release fecham
devs: 1

### T-049 — Modo de escrita da descrição no celular [concluida]
- refs: AC-087, AC-088, AC-089, AC-090
- depende: -
- escreve: src/FolhaLancamento.html, src/Estilos.html, src/Folhas.html
- possui: ContratoDescricaoToque
- le: -
- contexto: docs/plans/081226-descricao-no-celular.md, spec/features/descricao-no-celular.md, src/FolhaLancamento.html, src/Estilos.html
- prova: em 390×844, tocar em #nv-desc liga `descrevendo`, esconde o teclado de dígitos e mantém o foco; com a altura em 540 px, campo, check e Salvar ficam dentro da tela e a folha não rola
- verifica: CHROME_PATH=/usr/bin/google-chrome E2E_SO="categorias, teclado e Salvar" node testes/e2e.mjs
- executor: pleno
- decidir: a preparação do layout antes do foco, o cálculo de --vvh/--kb e a saída do modo sem perder o valor

### T-050 — Casos e2e do modo de escrita [concluida]
- refs: AC-087, AC-088, AC-089, AC-090
- depende: T-049
- escreve: testes/e2e.mjs
- possui: -
- le: ContratoDescricaoToque
- contexto: spec/features/descricao-no-celular.md, testes/e2e.mjs
- prova: no celular, o modo abre e fecha pelos dois caminhos, Enter não grava e Salvar grava com a descrição; no computador o campo é INPUT e Enter salva
- verifica: CHROME_PATH=/usr/bin/google-chrome E2E_SO="descrição" node testes/e2e.mjs
- executor: mecanico

### T-051 — USAR.md e ARQUITETURA.md com o modo de descrição [concluida]
- refs: AC-087, AC-089
- depende: -
- escreve: docs/USAR.md, docs/ARQUITETURA.md
- possui: -
- le: -
- contexto: docs/plans/081226-descricao-no-celular.md, docs/USAR.md, docs/ARQUITETURA.md
- prova: o guia ensina que, no celular, a descrição vira um modo de escrita e Enter conclui; a arquitetura registra a classe `descrevendo`, o textarea e --vvh/--kb
- verifica: sh spec/_fontes/verificar-documentacao.sh
- executor: mecanico

### T-052 — Release 3.10.1 [concluida]
- refs: US-026
- depende: T-049, T-050, T-051
- motivo_depende: o release fecha depois do código, dos casos e da documentação, sem compartilhar arquivo com as tarefas anteriores
- escreve: package.json, src/Codigo.gs, CHANGELOG.md, versao.json
- possui: -
- le: -
- contexto: docs/plans/081226-descricao-no-celular.md, spec/features/descricao-no-celular.md
- prova: package.json e VERSAO_APP em 3.10.1; a seção do CHANGELOG existe; versao.json regerado com o SHA dos arquivos
- verifica: npm run versao && node --test testes/versao.test.mjs
- executor: mecanico
```
