# Plano: "Onde foi" no celular em 3 itens e paleta de categorias nova

- **Data:** 10/12/2026
- **Status:** executado
- **Origem:** conferência do dono contra o mockup de `091226-layout-inicio-celular.md` — o cartão ficou com 7 linhas (6 + Demais) e as cores divergiam do desenho.

## Problema

O donut do celular herdou o corte de 6 categorias das barras do PC, e o cartão ficou comprido: 6 itens + "Demais categorias". Nas cores, dois defeitos: "Demais categorias" usa `cor-6`, que repetia a cor de uma categoria real (Mercado), e tons vizinhos se confundiam (teal de Moradia × ciano de Pets). A paleta, em tons 700, também é mais apagada que a do mockup (roxo, coral, teal).

## Decisões

- **Limite 3 no celular** (aprovado pelo dono): a legenda do donut mostra as 3 maiores saídas + "Demais categorias" (soma do que passa de 3); o donut desenha os mesmos 4 setores. O PC mantém as 6 barras + "Demais categorias".
- **"Demais categorias" ganha `cor-demais`**, cinza fora das oito cores de categoria — nunca repete a cor de uma categoria.
- **Paleta nova em tons 600**, na mesma ordem de matizes da posição (`corCat` não muda): azul `#2563EB`, roxo `#7C3AED`, teal `#0D9488`, laranja `#EA580C`, verde `#16A34A`, fúcsia `#C026D3`, coral `#E11D48`, limão `#65A30D`. Com ela, as 3 maiores do dono ficam roxo, coral e teal — como no mockup.
- **Escuro** mantém a mesma ordem com versões 300; **impressão** repete o claro com `cor-demais` `#475569`.

## Escopo e prova

`src/TelaInicio.html` (`cartaoOndeFoi`), `src/Estilos.html` (três blocos de paleta), docs (ARQUITETURA, USAR), CHANGELOG e versão 3.11.3. Prova: `npm test`, `npm run test:e2e`, portão de entrega; print do cartão a 390 px.

## Fora de escopo

Regra de agregação, `corCat` (continua por posição), barras do PC, outras telas.

## Rollback

Reverter o commit; nenhuma estrutura nova fica para trás (`cor-demais` só existe dentro dos blocos alterados).
