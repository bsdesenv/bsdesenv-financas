# Convenções de processo: plano, parecer e destino de arquivo

> COMO se escreve o que **não** é código: plano, parecer, explicação técnica, e onde cada arquivo
> novo mora. Separado de `convencoes.md` porque só se lê na fase de plano.

---

## Estilo de plano, parecer e explicação técnica

- Título descritivo, sem emoji.
- Use tabelas para comparar opções, nunca para substituir prosa.
- Referências de código usam caminho e símbolo (`src/Codigo.gs::sincronizar()`), nunca linha.
- Plano de mudança reversível exige seção **Rollback** e uma **fase de remoção definitiva** do código morto criado.

### Onde grava: os dois artefatos

| | `docs/plans/<DDMMAA>-<nome>.md` | `spec/features/<nome-em-kebab>.md` |
|---|---|---|
| O que é | Registro datado do raciocínio de **uma sessão** | Estado vivo de **uma feature** |
| Muda depois de escrito? | Não. É histórico | Sim, até virar `implementada` |
| Ordenação | Cronológica, pela data no nome | Por nome de feature |
| Conteúdo | Problema, dados disponíveis, plano, rollback | US, AC, ASM, Q, grafo T e status |
| Quem cobra | O índice em `docs/plans/README.md` | `verificar-plano.sh` e `spec-analyze` |

**A feature é a dona do grafo; o plano não o repete.** O plano conta por que a mudança existe; a lista executável mora em `spec/features/<nome>.md`. Quando a feature muda depois do plano, o plano recebe uma nota datada. Quando as duas divergem, vale a feature.

**Todo plano, parecer e análise vai para `docs/plans/`, sempre, e antes de perguntar se pode executar.**

**Tarefa de 3 ou 4 fases ganha também o arquivo em `spec/features/`**, a partir de `spec/_fontes/feature.md`. Os dois se apontam.

Ao gravar um plano, acrescentar a linha correspondente ao índice `docs/plans/README.md`.

---

## Versão: sem bump, o app não oferece atualização

O app só anuncia e deixa baixar uma versão **maior** que a instalada: ele compara o
`versao.json` publicado com o `VERSAO_APP` do código que está rodando na planilha. Portanto,
**toda entrega que altere `src/` termina com o release no mesmo fluxo**, senão ninguém consegue
baixar a mudança pelo app (nem vê o aviso):

1. `package.json` e `VERSAO_APP` (`src/Codigo.gs`) com a mesma versão nova; o teste de versão
   exige que batam.
2. Seção `## X.Y.Z — AAAA-MM-DD` no `CHANGELOG.md`; os itens em **negrito** viram as
   "Novidades" mostradas no app (até 5).
3. `npm run versao` para regerar o `versao.json` (versão, tag, novidades e SHA-256 dos arquivos).
4. `npm test` verde, commit e push na `main`. O workflow cria a tag `vX.Y.Z` e o Release; é da
   tag que o app baixa os arquivos, nunca de um estado intermediário.

Commit que muda `src/` sem bump continua válido para quarentena, mas é entrega **invisível** no
app: não gera aviso e não gera download. Mudança pequena não muda a regra: vale patch (3.7.1).

---

## Onde vai cada arquivo novo

| Tipo | Destino |
|---|---|
| Plano, parecer, análise | `docs/plans/<DDMMAA>-<nome>.md`. Sempre. Mais a linha no índice `docs/plans/README.md` |
| Spec de feature | `spec/features/<nome-em-kebab>.md` |
| Função de API do servidor | `src/Codigo.gs` |
| Tela/Componente de front | `src/App.html` ou novo `src/*.html` |
| Estilo novo | `src/Estilos.html` |
| Teste de domínio/servidor | `testes/*.test.mjs` |
| Teste e2e de fluxo | `testes/e2e.mjs` ou novo `testes/*.mjs` |
| Dados de exemplo/fixtures | `exemplos/` ou `testes/fixtures/` |
| Código removido que ainda pode ser consultado | `docs/mortos/` |

Arquivo que não se encaixa em nenhuma linha é sinal de que falta uma linha, não de que pode ir em qualquer lugar.
