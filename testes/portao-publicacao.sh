#!/bin/sh
# Portão de publicação: nada chega ao main sem provar que instalar e atualizar continuam seguros.
# O main é o canal: o app e o instalador leem o versao.json de lá, e o CI cria a tag que os
# usuários baixam. Uma versão que não abre depois de atualizada deixa a pessoa sem o app.
#
#   sh testes/portao-publicacao.sh [commit]     (padrão: HEAD)
#
# Roda sozinho pelo hook pre-push em todo push para o main ou para uma tag vX.Y.Z.
# Passos, todos obrigatórios:
#   1. a árvore de trabalho é exatamente o commit (os testes rodam nela);
#   2. tags do GitHub em dia (o ensaio atualiza a partir das últimas versões publicadas);
#   3. ensaio de atualização lendo o próprio commit (testes/ensaio-atualizacao.test.mjs);
#   4. npm test, e2e do instalador e e2e do app.
set -u
RAIZ=$(git rev-parse --show-toplevel) || exit 1
cd "$RAIZ" || exit 1
ALVO=$(git rev-parse --verify --quiet "${1:-HEAD}^{commit}") || { echo "BLOQUEIO: commit não encontrado: ${1:-HEAD}" >&2; exit 1; }

falha() { printf '\nBLOQUEIO: %s\nNada foi publicado. Corrija e rode de novo: sh testes/portao-publicacao.sh\n' "$*" >&2; exit 1; }
passo() { printf '\n== portão de publicação: %s\n' "$*"; }

passo "$(git log -1 --format='%h %s' "$ALVO")"

CAMINHOS="src instalador testes exemplos versao.json package.json package-lock.json"
# shellcheck disable=SC2086
DIFERENTES=$(git diff --name-only "$ALVO" -- $CAMINHOS)
[ -z "$DIFERENTES" ] || falha "a árvore de trabalho difere do commit $(git rev-parse --short "$ALVO") em: $(echo $DIFERENTES). Commite ou guarde (git stash) antes de publicar."
# shellcheck disable=SC2086
FORA=$(git ls-files --others --exclude-standard -- $CAMINHOS)
[ -z "$FORA" ] || falha "arquivos fora do commit: $(echo $FORA). Commite ou apague antes de publicar."

passo "tags do GitHub"
git fetch --quiet --tags origin || falha "não consegui buscar as tags (git fetch --tags origin)."

passo "ensaio de atualização no commit"
ENSAIO_REF=$ALVO node --test testes/ensaio-atualizacao.test.mjs || falha "o ensaio de atualização reprovou: com esta versão, instalar ou atualizar deixa o app fora do ar."

passo "npm test"
npm test --silent || falha "npm test reprovou."

if [ -z "${CHROME_PATH:-}" ]; then
  for c in google-chrome google-chrome-stable chromium chromium-browser; do
    CHROME_PATH=$(command -v "$c" 2>/dev/null) && break
  done
fi
[ -n "${CHROME_PATH:-}" ] || falha "Chrome não encontrado para os e2e. Defina CHROME_PATH."
export CHROME_PATH

passo "e2e do instalador"
npm run --silent test:e2e-instalador || falha "o e2e do instalador reprovou."

passo "e2e do app"
npm run --silent test:e2e || falha "o e2e do app reprovou."

passo "verde: $(git rev-parse --short "$ALVO") pode ir para o main."
