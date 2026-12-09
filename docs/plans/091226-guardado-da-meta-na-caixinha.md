# Guardado da meta na caixinha

- **Data:** 09/12/2026
- **Status:** implementado; release 3.11.0 preparado
- **Feature:** `spec/features/guardado-da-meta-na-caixinha.md`
- **Profundidade:** SPECIFY + PLAN + TASKS + IMPLEMENT (`src/Dominio.html`, `src/Operacoes.gs`, `src/Cadastros.gs`, `src/Nucleo.html`, `src/FolhaCaixinha.html`, `src/FolhaLancamento.html`, `src/Estilos.html`, testes, spec/docs, release 3.11.0)
- **Devs:** 1

## 1. Problema

O valor **confirmado** como guardado na meta de economia é só uma despesa na categoria Guardar. A caixinha só recebe a sobra do fechamento e o dinheiro de fora. Para o usuário, o dinheiro que ele confirmou guardar deveria estar na caixinha; e, como o lançamento é editável e apagável, a caixinha precisa acompanhar cada mudança.

Decisões do usuário em 09/12/2026:

1. Só os guardados confirmados **a partir desta versão** entram; os antigos não são trazidos automaticamente.
2. No resgate, a ordem é **sobra do ano → guardado da meta → dinheiro de fora**.
3. A caixinha **lista o guardado** e o toque abre o lançamento para editar/apagar.
4. Guardar negativo/estorno fica **bloqueado**; retirada só pelo Resgate Caixinha.
5. Mês fechado é **retrato**: a caixinha acompanha o lançamento, mas a sobra/destino só mudam ao fechar de novo.

## 2. Modelo

- **Vínculo:** entrada `g<idDoLançamento>` na aba `caixinha`. Ex.: lançamento `l1abc` → caixinha `gl1abc`. O prefixo `g` é reservado; o manual continua `c...` e a sobra do fechamento `cAAAAMM`.
- **Campos:** `ano`, `mes`, `dia`, `descricao` e `valor` espelham o lançamento; a descrição cai para **Guardado da meta** quando o lançamento não tem descrição. O valor é sempre positivo.
- **Criação:** um lançamento novo na categoria de economia atual (`cfg.categoriaGuardar`), positivo, cria o vínculo. Lançamento antigo, mesmo na categoria de economia, não cria.
- **Edição:** se o vínculo existe e a categoria não mudou, o vínculo acompanha valor, data e descrição; se a categoria mudou ou o valor ficou ≤ 0, o vínculo sai. Lançamento sem vínculo nunca ganha um na edição.
- **Deleção:** se o vínculo existe, sai junto. O Desfazer recria os dois.
- **Saldo:** o vínculo é entrada normal da caixinha; entra no saldo corrido e obedece à regra de nunca ficar negativo. Editar ou apagar que deixaria a caixinha negativa é recusado com mensagem para ajustar os resgates antes.
- **Categoria trocada:** vínculos antigos continuam; novos lançamentos na nova categoria de economia ganham vínculo novo. O vínculo não depende do id atual da categoria.
- **Resgate:** `alocarResgates` passa a devolver `{ sobra, guardado, extra }`: sobra do mesmo ano antes do mês; depois o guardado disponível antes da data; o resto é dinheiro de fora. A sobra continua transferência (sai do resultado); guardado e fora contam como renda no resgate, desfazendo a despesa original.
- **Tela da caixinha:** o topo ganha **Guardado da meta**; a lista mostra o vínculo com selo **Guardado**; o toque abre `abrirEditar` do lançamento, não o formulário manual. A renda extra manual continua separada.
- **Mês fechado:** a cascata do vínculo vale igual; a marca `fechado:` e o destino `cAAAAMM` continuam como estavam. O texto de confirmação avisa que a sobra do mês fechado só muda ao fechar de novo.
- **Backup/importação:** o formato v4 já leva a caixinha; entradas `g...` são aceitas. Um vínculo sem lançamento não derruba a caixinha; a tela avisa que o lançamento não existe mais.
- **Sem migração:** não há backfill. O vínculo novo é o único caminho de entrada.

## 3. O que fica fora

- Trazer guardados antigos automaticamente.
- Mudar o **Guardar** manual da caixinha (dinheiro de fora).
- Atualizar sozinho a sobra/destino de um mês já fechado.
- Coluna ou aba nova; a caixinha existente é suficiente (`g` + id do lançamento).
- Calcular a divisão do resgate no servidor; o servidor só valida o saldo, como hoje.
- Mudar as regras da meta (plano, reserva, sugestão).

## 4. Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `src/Dominio.html` | Prefixo `g`, `ehGuardadoCaixinha`, `idGuardadoCaixinha`, aplicação do vínculo em lista e `alocarResgates` com três origens. |
| `src/Operacoes.gs` | Cascata do vínculo em `salvarLanc_`/`apagarLanc_`, bloqueio de negativo e validação do saldo. |
| `src/Cadastros.gs` | `salvarCaixinha_`/`apagarCaixinha_` recusam id `g`; importação aceita `g`. |
| `src/Nucleo.html` | `aplicarOp` espelha a cascata no estado local. |
| `src/FolhaCaixinha.html` | Topo com guardado, selo, item que abre o lançamento e divisão do resgate com guardado. |
| `src/FolhaLancamento.html` | `abrirEditar` com callback para atualizar a caixinha; validação antes de editar/apagar guardado. |
| `src/TelaMes.html` | `definirGuardar` fixa a categoria de economia recém-criada e o Desfazer limpa a config antes de apagar. |
| `src/Estilos.html` | Selo do guardado e grade do topo com três partes. |
| `testes/dominio.test.mjs` | Alocação em três origens e helpers do vínculo. |
| `testes/servidor.test.mjs` | Cascata, histórico, negativo, resgate e guarda do id `g`. |
| `testes/e2e.mjs` | Fluxo confirmar → caixinha → editar/apagar → resgate e mês fechado. |
| `spec/regras.md`, `spec/glossario.md`, `spec/produto.md`, `spec/estado.md` | Regra R-011, termos e estado. |
| `spec/features/caixinha.md` | Ponteiro para o novo vínculo sem contradizer os ACs antigos. |
| `spec/features/guardado-da-meta-na-caixinha.md` | US/AC desta entrega. |
| `docs/ARQUITETURA.md`, `docs/USAR.md` | Como funciona e como usar. |
| `package.json`, `src/Codigo.gs`, `CHANGELOG.md`, `versao.json` | Release 3.11.0. |

## 5. Prova

1. Domínio: `alocarResgates` com sobra, guardado e fora devolve `{sobra, guardado, extra}` na ordem certa; guardado de data posterior não é usado.
2. Servidor: novo Guardar cria `g...`; editar acompanha; apagar remove; antigo não ganha vínculo; negativo é recusado; apagar depois de resgate que consumiu o guardado é recusado; `caixinha`/`caixinha-` com id `g` é recusado.
3. e2e: confirmar 3000 na meta → caixinha mostra **Guardado** 3000; editar 2000 → caixinha 2000; apagar → caixinha 0; resgate mostra a divisão com guardado; mês fechado avisa do retrato.
4. `npm test`, `npm run test:e2e` completo, `sh spec/_fontes/verificar-entrega.sh`.

## 6. Rollback

Reverter o commit. As entradas `g...` já gravadas viram entradas comuns da caixinha (o prefixo não é reconhecido por versões antigas, mas o saldo continua); nenhum formato de aba muda.
