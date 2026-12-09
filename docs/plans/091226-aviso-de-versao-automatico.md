# Aviso de versão nova sem abrir Ajustes

> Plano de 09/12/2026.
> Status: executado em 09/12/2026 (entra na 3.11.0).

## Diagnóstico

1. O app confere o `versao.json` ao abrir, ao voltar para a aba e na verificação periódica de 3 min, mas guarda o resultado por 1 hora (`VALIDADE_OK`, `src/TelaPlanilhaAjustes.html`). Enquanto o resultado guardado vale, toda verificação retorna cedo, sem buscar o arquivo: uma versão publicada depois da última consulta fica sem sinal por até uma hora.
2. Para quem mantém o app aberto, o sinal é a bolha em **Ajustes** e a faixa na **Visão geral**, e as duas dependem dessa consulta. Na prática o aviso só aparece quando o usuário entra em Ajustes (depois de a hora vencer), o que parece "só acontece quando clico em Ajustes".
3. A CDN do raw guarda o `versao.json` por 5 min (`cache-control: max-age=300`), então consultar mais de 5 em 5 minutos não antecipa o aviso.

## Proposta

1. `VALIDADE_OK` passa de 1 h para 5 min. O resultado guardado continua servindo para pintar o cartão na hora; a consulta periódica de 3 min e as de abrir/voltar para a aba passam a buscar de verdade a cada ~6 min. A bolha no menu e a faixa na Visão geral aparecem sozinhas depois da publicação, sem abrir Ajustes.
2. `VALIDADE_ERRO` continua em 10 min.
3. Textos e docs: "uma vez por hora" vira "a cada 5 minutos" (Ajustes, `docs/ARQUITETURA.md`, `docs/SEGURANCA.md`, `docs/INSTALAR.md`, `docs/ATUALIZAR.md` e `spec/produto.md`). O texto de privacidade que ainda dizia "uma vez por dia" passa a dizer "a cada poucos minutos".
4. e2e: o caso da consulta automática passa a usar 2 min (não consulta) e 6 min (consulta); um caso novo prova que, com o app aberto, uma versão publicada mostra a bolha sem navegar para Ajustes.

## Fora de escopo

- Instalador, faixa da Visão geral e interruptor de consulta automática não mudam.
- Instalações anteriores à 3.7.12 seguem sem verificação periódica até atualizar.

## Como se prova

- `npm test` verde.
- `E2E_SO=Atualiza node testes/e2e.mjs` verde, com o caso novo.
- `sh spec/_fontes/verificar-entrega.sh` verde.

## O que muda na spec

- `spec/produto.md`: a frequência da conferência do `versao.json`.
