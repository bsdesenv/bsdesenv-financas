# Aviso de versão nova em até 1 hora

> Plano de 07/12/2026.
> Status: confirmado e executado em 07/12/2026 no branch `aviso-versao` (versão 3.8.1). A 3.8.1 leva também a correção do `versao.json` da 3.8.0, que não listava o `FolhaCaixinha.html` e quebrava o app depois da atualização.

## Diagnóstico

1. A 3.8.0 está publicada: tag, Release e `versao.json` servido pelo `raw.githubusercontent.com` e pelo `cdn.jsdelivr.net`.
2. O app guarda o resultado da consulta por 24 h no `localStorage` (`VALIDADE_OK`, `src/TelaPlanilhaAjustes.html:491`). Quem abriu o app no dia, antes da publicação, ficou com "Atualizado" e só volta a consultar 24 h depois da última consulta.
3. A 3.7.12 passou a consultar ao voltar à aba e a cada 3 min, mas respeitando as mesmas 24 h. Para quem já tinha consultado no dia, nada mudou.
4. A regra entrou na 2.7.0 (`2fda6a1`) sem justificativa escrita. Nada técnico a exige:
   - o arquivo tem cerca de 2 KB;
   - a CDN do raw guarda a resposta por 5 min (`cache-control: max-age=300`);
   - a requisição é um `GET` público, sem dado do usuário.

## Proposta

1. `VALIDADE_OK` passa de 24 h para 1 h (`60 * 60 * 1000`). O tempo de erro continua em 10 min. O resto do fluxo não muda.
2. Documentação: "uma vez por dia" vira "no máximo uma vez por hora", e "24 h" vira "1 h":
   - `docs/SEGURANCA.md:19`;
   - `docs/ARQUITETURA.md:111`;
   - `docs/INSTALAR.md:159`.
3. e2e: no caso "Atualiza: a consulta automática avisa da versão nova…" (`testes/e2e.mjs:1260`):
   - com `verificadoEm = Date.now() - 30 * 60 * 1000`, voltar à aba não consulta;
   - com `Date.now() - 61 * 60 * 1000`, consulta de novo, no lugar do `verificadoEm = 0`.
4. Versão 3.8.1:
   - mesmos arquivos do bump da 3.7.12 (`git show 0a88ea1 --stat`);
   - CHANGELOG em "Corrigido";
   - `npm run versao`.

## Fora de escopo

- Instalações na 3.8.0 ou anteriores seguem com 24 h até atualizar; não há como mudar isso de fora. Contorno: **Ajustes › Atualizações › Verificar agora**.
- Instalador, faixa da Visão geral e interruptor da consulta automática não mudam.

## Como se prova

- `npm test` e e2e completo verdes.
- O caso do e2e prova as duas pontas: 30 min não consulta, 61 min consulta.

## O que muda na spec

- `spec/produto.md`: só o número da versão.

Executor: subagente mecanico.
