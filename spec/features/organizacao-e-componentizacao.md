# Feature: Organização e componentização sem mudança de comportamento

> status: em-implementacao
> Nota: fases 1 (servidor), 2 (domínio e componentes) e 3 (núcleo) concluídas em 30/11/2026; fases 4 e 5 pendentes.

## Contexto

O app está pronto do ponto de vista de uso, mas `src/App.html` e `src/Codigo.gs` concentram
domínio, estado, interface, folhas, servidor e importação em dois arquivos grandes. A manutenção
exige ler um bloco enorme e revisar um diff misturado, o que aumenta o risco de quebrar uma regra
sem perceber.

Esta feature divide o código por responsabilidade, com fronteiras explícitas e testes que provam
que layout, textos, regras de negócio e comportamento continuam iguais. O raciocínio e as fases
estão em `docs/plans/301126-organizacao-e-componentizacao.md`.

## Fora de escopo

- Mudar layout, CSS, textos, acessibilidade ou qualquer fluxo de tela.
- Mudar cálculo, sincronização, formato de dados, operações, abas ou colunas.
- Trocar a arquitetura (Apps Script, `HtmlService`, JS vanilla) ou introduzir build, framework,
  TypeScript ou módulos ES.
- Renomear API pública, `data-*`, ids, classes ou chaves do `localStorage`.
- Apagar código morto sem autorização explícita.

---

## Histórias

### US-015 — Achar e revisar uma mudança sem ler o app inteiro

Como pessoa que mantém o projeto, quero arquivos pequenos com uma responsabilidade cada, para
localizar uma regra, uma tela ou uma folha sem navegar por um monólito.

#### AC-044 — Servidor dividido por responsabilidade

- **Dado** o `src/Codigo.gs` atual
- **Quando** a fase 1 termina
- **Então** `Codigo.gs` contém só constantes, página e API pública
- **E** dados, operações, cadastros (com importação) e utilitários estão em `Dados.gs`,
  `Operacoes.gs`, `Cadastros.gs` e `Utilidades.gs`
- **E** `carregar()`, `sincronizar()`, `estado()`, `versaoServidor()` e `onEdit()` mantêm o mesmo
  nome, formato e resposta

#### AC-045 — Domínio puro fora da interface

- **Dado** o front atual
- **Quando** a fase 2 termina
- **Então** as regras puras estão em `src/Dominio.html`, entre `<dominio>` e `</dominio>`
- **E** o arquivo não acessa DOM, `S`, `LS`, rede ou `google.script.run`
- **E** `testes/dominio.test.mjs` lê esse arquivo e continua verde

#### AC-046 — Núcleo separado da tela

- **Dado** o front atual
- **Quando** a fase 3 termina
- **Então** ponte, estado, operações, fila e cálculos estão em `src/Nucleo.html`
- **E** a fila offline, o realinhamento por revisão e os cálculos continuam iguais
- **E** as telas e folhas ainda não foram movidas

#### AC-047 — Telas com HTML idêntico

- **Dado** o front com o núcleo separado
- **Quando** a fase 4 termina
- **Então** Início, Mês, Planilha, Ajustes, Diagnósticos e primeiro acesso estão em arquivos de tela
- **E** o HTML produzido é o mesmo de antes: mesmas classes, ids, `data-*` e textos
- **E** `npm run test:e2e` passa e as capturas não mudam

#### AC-048 — Folhas e ações separadas

- **Dado** o front com as telas separadas
- **Quando** a fase 5 termina
- **Então** lançamento, categoria, recorrência, cartão, fechamento, importação e exportação estão
  em arquivos de folha
- **E** `src/App.html` fica com casca, ações, teclado, histórico e partida
- **E** todos os fluxos de folha do e2e passam

#### AC-049 — Canal de versão completo

- **Dado** um módulo novo em `src/`
- **Quando** uma fase termina
- **Então** `versao.json` lista o arquivo na ordem de carga, com bytes e SHA-256
- **E** `testes/versao.test.mjs` e `testes/instalador.test.mjs` passam
- **E** o release da fase é gerado sem novidade visível ao usuário

#### AC-050 — Documentação acompanha

- **Dado** os arquivos novos
- **Quando** a fase termina
- **Então** `docs/ARQUITETURA.md` descreve os módulos e a ordem de inclusão
- **E** `docs/INSTALAR.md` e `docs/ATUALIZAR.md` listam os arquivos que a pessoa cola
- **E** `sh spec/_fontes/verificar-entrega.sh` passa

---

## Notas técnicas

- Mapa lógico e empacotamento recomendado: `docs/plans/301126-organizacao-e-componentizacao.md`.
- `src/Index.html` é o único ponto de `incluir()`; todos os módulos entram no fim do `<body>`.
- Cada módulo é um `<script>` completo com `'use strict';`; nada de import/export nem build.
- `src/App.html` continua sendo o último script e mantém `function iniciar()`.
- O servidor mantém `src/Codigo.gs` como única porta pública; os demais arquivos só têm funções
  privadas terminadas em `_`.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-017 | O Apps Script aceita vários `.gs` e `.html` no mesmo projeto, com escopo global compartilhado. | confirmada | Plataforma e instalador com lista variável de arquivos |
| ASM-018 | Include dentro de `App.html` não é avaliado; só o `Index.html` é template. | confirmada | `Codigo.gs::incluir()` e `testes/gas-mock.mjs::avaliarTemplate()` |
| ASM-019 | Vários `<script>` no fim do `<body>` preservam `const` globais e a ordem de execução. | confirmada | Fase 2: `Dominio`, `Componentes` e `App` com `npm test` 205/205 e e2e 130/130 |
| ASM-020 | Instalador e atualizador aceitam arquivos novos do `versao.json` sem mudança de código. | confirmada | `testes/instalador.test.mjs` com arquivo `Extra` |
| ASM-021 | Manter `Codigo.gs` e `App.html` como entradas evita duplicata em instalações antigas. | confirmada | Fluxo de `extras` em `instalador/Codigo.gs::trocarCodigo()` |
| ASM-022 | O Mapa A (17 arquivos de código) é aceitável para o projeto. | aberta | Confirmar antes da fase 4; se não, usar o Mapa B |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| QF-001 | Mapa A (17 arquivos) ou Mapa B (11 arquivos, com dois arquivos grandes)? | aberta | Recomendação: Mapa A, com checkpoint na fase 4 |
| QF-002 | As fases 6 e 7 (clean code interno e índice do CSS) entram agora ou depois da estrutura? | aberta | Recomendação: decidir depois da fase 5 verde |
