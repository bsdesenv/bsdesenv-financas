# Portão de publicação: o instalador como premissa

Data: 07/12/2026. Regra: R-012 (`spec/regras.md`).

## 1. O que aconteceu

1. A 3.8.0 foi publicada sem o `FolhaCaixinha.html` na lista do `versao.json`.
2. O instalador grava só o que essa lista traz. Quem atualizou ficou com o projeto sem o arquivo.
3. O app não abria: *Nenhum arquivo HTML com o nome FolhaCaixinha foi encontrado*. A pessoa nem chegava ao botão de atualizar.
4. A 3.8.1 corrigiu a lista e passou a cobrar que todo arquivo de `src/` esteja nela.

## 2. Causa raiz

1. Todos os testes (`npm test`, e2e do app, e2e do instalador) leem `src/` direto. Nenhum abria o app a partir do que o instalador grava.
2. O ensaio de ponta a ponta (publicar → instalar/atualizar → abrir) não existia. A lista do `versao.json` era conferida contra si mesma, não contra o app instalado.
3. Nada impedia um push no `main` sem os testes.

## 3. O que foi feito

| Camada | Onde | O que barra |
|---|---|---|
| Ensaio de atualização | `testes/ensaio-atualizacao.test.mjs`, dentro do `npm test` | Instala do zero e atualiza a partir das 5 últimas tags. Abre o app só com o que ficou gravado no projeto. |
| Instalador publicado no ensaio | `instalador/publicado.json` | Cada cenário roda com o instalador do repositório e com o publicado no Google, que é o que as pessoas abrem. |
| Portão de publicação | `testes/portao-publicacao.sh` | Árvore igual ao commit, tags em dia, ensaio no próprio commit, `npm test`, e2e do instalador, e2e do app. |
| Hook `pre-push` | `spec/_fontes/hooks/pre-push` + `pre-push.d/portao-publicacao` | Push para `main` ou tag `v*` só passa com o portão verde. |
| Safety-net | `.claude/hooks/safety-net.sh` + fixtures | Barra pular o hook e trocar o `core.hooksPath`. |
| CI | `.github/workflows/publicar-versao.yml` (já roda `npm test`, com `fetch-depth: 0`) | Sem ensaio verde, a tag não nasce, e o instalador responde "ainda sendo publicada" em vez de entregar versão quebrada. |
| Recuperação | `docs/ATUALIZAR.md`, "Se o app não abrir depois de atualizar" | Diz à pessoa como voltar à versão anterior sem o app, e o que fazer quem pegou a 3.8.0. |

O ensaio confere, em cada projeto instalado ou atualizado:

1. Todo arquivo do `versao.json` foi gravado, com o tipo e o SHA-256 publicados.
2. Todo arquivo de `src/` chegou ao projeto.
3. Nada sobrou além do publicado e dos arquivos da pessoa. Um arquivo que o app deixou de publicar e ficou no projeto redefine funções da versão nova.
4. Os arquivos da pessoa continuam intactos.
5. O `doGet` monta a página só com os arquivos do projeto. Arquivo ausente dá o mesmo erro do Apps Script.
6. Cada `chamar('x')` da página existe no servidor gravado.
7. A versão nova abre a planilha usada pela anterior sem perder linhas.

Prova: rodado sobre a `v3.8.0` (`ENSAIO_REF=v3.8.0`), o ensaio reprova a instalação e as cinco atualizações com o erro do `FolhaCaixinha`.

## 4. Pendências que dependem do usuário

1. **CI com tags (resolvido).** O ensaio precisa das tags anteriores. O checkout do `publicar-versao.yml` já usa `fetch-depth: 0` desde a 2.7.0 (24/11), que traz o histórico e as tags. Nada a mudar.
2. **Regra no GitHub.** Ruleset no `main` exigindo o check do CI. É a barreira no servidor, que vale também para push de outra máquina sem o hook.
3. **Tela de recuperação no app (3.8.2).** Se o `doGet` falhar ao montar a página, mostrar "Corrigir a atualização" com o link do instalador já apontando para o projeto. A pessoa se recupera em um clique, sem guia.
4. **Instalador sem o app.** Campo para colar o endereço do projeto, para atualizar ou voltar quando o app não abre. Exige publicar o instalador.
5. **Conferir `instalador/publicado.json`.** Pela memória, está publicado o instalador da `v3.6.0` (implantação 6, 26/11). Os commits de 27/11 e 29/11 no `instalador/` foram publicados depois? Se sim, trocar o `ref`.
6. **Kit.** `pre-push`, `pre-push.d/` e as regras novas do `safety-net.sh` nasceram aqui. O spec-kit precisa absorvê-los, senão a próxima sincronização pode apagá-los.

## 5. Executor

Feito na sessão principal (Opus 5.5): é a trava de segurança do canal, e por isso não foi delegada.

## 6. Execução das pendências (07/12/2026, "vamos fazer")

### 6.1 Regra no GitHub (pendência 2)

1. Exigir o check do CI no `main` travaria todo push direto: o `publicar-versao.yml` só roda em push para o `main`, então o check nunca existe antes.
2. O CI já é a barreira no servidor para o que chega às pessoas: sem `npm test` verde (com o ensaio), a tag não nasce, e o instalador baixa só de tag.
3. No lugar, duas regras que não mudam o fluxo: `main` sem force-push nem exclusão; tags `v*` sem mover nem apagar (a criação pelo CI continua livre).

### 6.2 Tela de recuperação no app (pendência 3, versão 3.8.2)

1. `doGet` em `src/Codigo.gs`: se montar a página falhar, registra o erro no log de Execuções e devolve uma página mínima, sem `<script>`.
2. A página diz que os dados estão intactos, traz o botão **Corrigir pelo instalador** (endereço do instalador com `?script=` do próprio projeto, `target="_blank"`, como na faixa de versão), o link para "Se o app não abrir depois de atualizar" do `docs/ATUALIZAR.md` e o erro escapado num `<details>`.
3. O endereço do instalador fica também no servidor. Um teste cobra que a cópia do servidor e a de `src/TelaPlanilhaAjustes.html` sejam iguais.
4. O ensaio reprova a página de recuperação como reprova o erro: a versão nova tem de abrir o app, não a recuperação.

### 6.3 Instalador sem o app (pendência 4)

1. Sem `?script=`, a tela inicial do instalador ganha "Já tem o Finanças e ele não abre?": um campo aceita o ID do script ou o endereço do editor do Apps Script e leva ao mesmo instalador com `?script=<id>`.
2. O caminho para achar o ID vai na própria tela: na planilha, **Extensões › Apps Script › ⚙️ Configurações do projeto › ID do script**.
3. Exige publicar o instalador na mesma implantação e atualizar `instalador/publicado.json` no commit seguinte (resolve a pendência 5).

### 6.4 Kit (pendência 6)

O spec-kit foi substituído pelo prumo (`@bsdesenv/prumo`), que já tem um `pecas/hooks/pre-push` próprio, de versionamento. O prumo precisa de um ponto de extensão `pre-push.d/`, como o `pre-commit.d/`, e das regras novas do `safety-net.sh`. É outro repositório: fica para uma sessão no prumo.
