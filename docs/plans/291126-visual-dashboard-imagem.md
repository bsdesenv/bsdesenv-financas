# Visual do dashboard igual à imagem de referência

Feature: `spec/features/visual-dashboard-imagem.md` (US-001, AC-001..AC-008).

## O que muda

Evolução visual do Início e da moldura (topo, lateral) para a referência dark premium do usuário: herói em gradiente com anel e legenda de três linhas (Renda recebida / Já saiu / Disponível), rodapé-dica, "O que falta pagar" vazio ilustrado, categorias com ícone por palavra-chave, "Avisos" em cartão próprio com "Ver todos", botão de tema e avatar no topo, paleta e camadas novas nos tokens escuros com o claro preservado.

## Fora de escopo

Backend, dados, sincronização, cálculos, telas que não a moldura e o Início, versão, frameworks.

## Prova

`node --test testes/htmlservice.test.mjs` por tarefa; `npm test` e `npm run test:e2e` no gate; `npm run preview` com prints desktop e mobile comparados à imagem.

## O que muda na spec

Nada: nenhuma regra, entidade ou convenção nova; mudança é de apresentação coberta pelos tokens e componentes já descritos em `convencoes.md`.

## Executor

Sessão (decisão de UI contra imagem; não delegável sem passar a referência).
