/**
 * Testes do servidor (arquivos de src/ terminados em .gs) rodando sobre a planilha falsa.
 * Rodar:  node --test testes/
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { criarServidor } from './gas-mock.mjs';

const RAIZ_SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const URL_INSTALADOR_TELA = /const URL_INSTALADOR = '([^']+)'/.exec(fs.readFileSync(path.join(RAIZ_SRC, 'TelaPlanilhaAjustes.html'), 'utf8'))[1].replace(/\\\//g, '/');

/** Planilha no formato exato da versão 1 (como a de quem já usa o app). */
function planilhaV1() {
  return {
    categorias: [
      ['id', 'nome', 'grupo', 'ordem'],
      ['moradia', 'Moradia', 'fixo', 1],
      ['mercado', 'Mercado', 'variavel', 2],
      ['salario', 'Salário', 'renda', 3],
    ],
    lancamentos: [
      ['id', 'ano', 'mes', 'dia', 'categoriaId', 'descricao', 'valor'],
      ['x0001', 2026, 1, '', 'moradia', '', 1500],
      ['x0002', '2026', 1, 12, 'mercado', 'Feira', '89,90'],
      ['x0003', 2026, 1, '', 'salario', '', 5000],
    ],
    orcamento: [
      ['ano', 'categoriaId', 'mes', 'valor'],
      [2026, 'moradia', 12, 1500],
    ],
    config: [
      ['chave', 'valor'],
      ['titular', 'EXEMPLO'],
      ['atualizadoEm', '2026-07-27T19:26:53.770Z'],
      ['versao', '1'],
    ],
  };
}

const sinc = (ctx, rev, ops) => JSON.parse(ctx.sincronizar(rev, JSON.stringify(ops)));
const lanc = (id, extra = {}) => ({ t: 'lanc', l: { id, ano: 2026, mes: 2, dia: 3, categoriaId: 'mercado', descricao: 'Padaria', valor: 12.5, ...extra } });

test('lê a planilha da versão 1 sem migração', () => {
  const { ctx } = criarServidor(planilhaV1());
  const d = JSON.parse(ctx.carregar());
  assert.equal(d.nome, 'EXEMPLO', 'o titular da v1 vira o nome do controle');
  assert.equal(d.revisao, 0);
  assert.equal(d.categorias.length, 3);
  const l = d.anos['2026'].lancamentos;
  assert.equal(l.length, 3);
  assert.equal(l[0].dia, null, 'dia vazio vira null');
  assert.equal(l[1].valor, 89.9, 'valor com vírgula em texto vira número');
  assert.equal(d.anos['2026'].orcamento.moradia['12'], 1500);
  assert.equal(d.planilha.id, 'planilha-de-teste');
});

test('planilha nova: cria as abas com cabeçalho', () => {
  const { ctx, planilha } = criarServidor();
  const d = JSON.parse(ctx.carregar());
  assert.deepEqual(d.categorias, []);
  for (const aba of ['lancamentos', 'categorias', 'orcamento', 'config']) assert.ok(planilha.abas.has(aba), aba);
  assert.deepEqual(planilha.abas.get('lancamentos').dados[0], ['id', 'ano', 'mes', 'dia', 'categoriaId', 'descricao', 'valor']);
});

test('lançamento: cria, edita e apaga, aumentando a revisão', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  let r = sinc(ctx, 0, [lanc('a1')]);
  assert.equal(r.revisao, 1);
  assert.equal(r.aplicadas, 1);
  assert.equal(r.dados, undefined, 'cliente em dia não recebe a base de volta');
  assert.equal(planilha.ler('lancamentos').length, 4);

  r = sinc(ctx, 1, [lanc('a1', { valor: 20, mes: 3 })]);
  const linha = planilha.ler('lancamentos').find((l) => l[0] === 'a1');
  assert.deepEqual(linha, ['a1', 2026, 3, 3, 'mercado', 'Padaria', 20]);

  r = sinc(ctx, 2, [{ t: 'lanc-', id: 'a1' }, { t: 'lanc-', id: 'nao-existe' }]);
  assert.equal(r.revisao, 3);
  assert.equal(planilha.ler('lancamentos').length, 3, 'apagou só o a1; apagar o que não existe não é erro');
});

test('dois aparelhos não apagam o trabalho um do outro', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  // os dois abriram o app na revisão 0
  const pc = sinc(ctx, 0, [lanc('do-pc', { valor: 10 })]);
  const cel = sinc(ctx, 0, [lanc('do-celular', { valor: 123.45 })]);
  const ids = planilha.ler('lancamentos').map((l) => l[0]);
  assert.ok(ids.includes('do-pc') && ids.includes('do-celular'), 'os dois lançamentos ficaram na planilha');
  assert.equal(pc.revisao, 1);
  assert.equal(cel.revisao, 2);
  assert.ok(cel.dados, 'o aparelho desatualizado recebe a base para se realinhar');
  const doServidor = JSON.parse(cel.dados).anos['2026'].lancamentos.map((l) => l.id);
  assert.ok(doServidor.includes('do-pc'));
});

test('operação inválida é recusada sem derrubar as outras', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [
    lanc('ok1'),
    lanc('ruim1', { valor: 0 }),
    lanc('ruim2', { categoriaId: 'nao-existe' }),
    lanc('ruim3', { mes: 13 }),
    { t: 'xyz' },
    lanc('ok2'),
  ]);
  assert.equal(r.aplicadas, 2);
  assert.deepEqual(r.rejeitadas.map((x) => x.i), [1, 2, 3, 4]);
  assert.ok(r.dados, 'com recusa, o cliente recebe a base para desfazer o que mostrou');
  assert.equal(planilha.ler('lancamentos').length, 5);
});

test('dia inválido para o mês é recusado; 29/02 de bissexto é aceito', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [
    lanc('fevereiro-31', { ano: 2026, mes: 2, dia: 31 }),
    lanc('fevereiro-29-comum', { ano: 2026, mes: 2, dia: 29 }),
    lanc('fevereiro-29-bissexto', { ano: 2028, mes: 2, dia: 29 }),
    lanc('marco-31', { ano: 2026, mes: 3, dia: 31 }),
    lanc('abril-31', { ano: 2026, mes: 4, dia: 31 }),
  ]);
  assert.equal(r.aplicadas, 2);
  assert.deepEqual(r.rejeitadas.map((x) => x.i), [0, 1, 4]);
  const ids = planilha.ler('lancamentos').map((l) => l[0]);
  assert.ok(ids.includes('fevereiro-29-bissexto'), '29/02/2028 existe');
  assert.ok(ids.includes('marco-31'), '31/03 existe');
  assert.ok(!ids.includes('fevereiro-31'), '31/02/2026 não existe');
});

test('importação também recusa lançamento com dia inexistente no mês', () => {
  const { ctx } = criarServidor(planilhaV1());
  const backup = {
    versao: 2,
    categorias: [{ id: 'mercado', nome: 'Mercado', grupo: 'variavel', ordem: 1 }],
    anos: {
      2026: { lancamentos: [
        { id: 'ruim31', mes: 2, dia: 31, categoriaId: 'mercado', valor: 10 },
        { id: 'ruim29', mes: 2, dia: 29, categoriaId: 'mercado', valor: 20 },
      ], orcamento: {} },
      2028: { lancamentos: [
        { id: 'bom29', mes: 2, dia: 29, categoriaId: 'mercado', valor: 30 },
      ], orcamento: {} },
    },
  };
  const r = sinc(ctx, 0, [{ t: 'importar', dados: backup, modo: 'substituir', confirmado: true }]);
  const d = JSON.parse(r.dados);
  assert.equal(d.anos['2026'], undefined, 'as datas inválidas foram ignoradas');
  assert.equal(d.anos['2028'].lancamentos.length, 1);
  assert.equal(d.anos['2028'].lancamentos[0].id, 'bom29');
});

test('ids e lotes fora do padrão são recusados', () => {
  const { ctx } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [lanc('<script>'), lanc('-comeca-com-traco'), { t: 'cat', c: { id: 'a b', nome: 'X', grupo: 'fixo', ordem: 1 } }]);
  assert.equal(r.aplicadas, 0);
  assert.equal(r.rejeitadas.length, 3);
  assert.throws(() => ctx.sincronizar(0, JSON.stringify(Array.from({ length: 501 }, (_, i) => lanc('l' + i)))), /Muitas operações/);
  assert.throws(() => ctx.sincronizar(0, '{"nao":"lista"}'), /lista de operações/);
});

test('categoria com lançamentos não pode ser apagada; sem lançamentos, leva junto o plano', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  let r = sinc(ctx, 0, [{ t: 'cat-', id: 'mercado' }]);
  assert.match(r.rejeitadas[0].motivo, /tem lançamentos/);
  r = sinc(ctx, 0, [
    { t: 'cat', c: { id: 'lazer', nome: 'Lazer', grupo: 'variavel', ordem: 9 } },
    { t: 'orc', ano: 2026, categoriaId: 'lazer', mes: 5, valor: 300 },
  ]);
  assert.equal(planilha.ler('orcamento').length, 2);
  r = sinc(ctx, r.revisao, [{ t: 'cat-', id: 'lazer' }]);
  assert.equal(r.aplicadas, 1);
  assert.equal(planilha.ler('categorias').length, 3);
  assert.equal(planilha.ler('orcamento').length, 1, 'o plano da categoria apagada saiu junto');
});

test('plano do mês: grava, atualiza e remove', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  sinc(ctx, 0, [{ t: 'orc', ano: 2026, categoriaId: 'mercado', mes: 11, valor: 1360 }]);
  sinc(ctx, 1, [{ t: 'orc', ano: 2026, categoriaId: 'mercado', mes: 11, valor: 1400.555 }]);
  let linhas = planilha.ler('orcamento').filter((l) => l[1] === 'mercado');
  assert.deepEqual(linhas, [[2026, 'mercado', 11, 1400.56]]);
  sinc(ctx, 2, [{ t: 'orc', ano: 2026, categoriaId: 'mercado', mes: 11, valor: null }]);
  linhas = planilha.ler('orcamento').filter((l) => l[1] === 'mercado');
  assert.equal(linhas.length, 0);
  const r = sinc(ctx, 3, [{ t: 'orc', ano: 2026, categoriaId: 'mercado', mes: 11, valor: -5 }]);
  assert.equal(r.rejeitadas.length, 1, 'plano negativo é recusado');
});

test('texto que viraria fórmula é gravado como texto', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  sinc(ctx, 0, [
    lanc('f1', { descricao: '=IMPORTXML("http://exemplo", "//a")' }),
    { t: 'cat', c: { id: 'cat-formula', nome: '+SOMA(1)', grupo: 'variavel', ordem: 5 } },
  ]);
  const celulas = [...planilha.ler('lancamentos').flat(), ...planilha.ler('categorias').flat()];
  assert.ok(!celulas.some((v) => String(v).startsWith('#FORMULA#')), 'nenhuma célula virou fórmula');
  const d = JSON.parse(ctx.carregar());
  assert.equal(d.anos['2026'].lancamentos.find((l) => l.id === 'f1').descricao, '=IMPORTXML("http://exemplo", "//a")');
  assert.equal(d.categorias.find((c) => c.id === 'cat-formula').nome, '+SOMA(1)');
});

test('configuração: nome e tema', () => {
  const { ctx } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [{ t: 'cfg', k: 'nome', v: 'Casa' }, { t: 'cfg', k: 'tema', v: 'escuro' }, { t: 'cfg', k: 'senha', v: 'x' }]);
  assert.equal(r.aplicadas, 2);
  const d = JSON.parse(ctx.carregar());
  assert.equal(d.nome, 'Casa');
  assert.equal(d.tema, 'escuro');
});

test('cor: favicon segue a config, a URL e o azul; valor inválido é recusado', () => {
  const { ctx } = criarServidor(planilhaV1());
  assert.equal(JSON.parse(ctx.carregar()).cor, '', 'sem a chave, o cliente recebe vazio e usa o azul');
  assert.match(ctx.doGet({ parameter: { cor: 'verde' } }).favicon, /icone-verde-192\.png$/);
  assert.match(ctx.doGet({ parameter: {} }).favicon, /icone-192\.png$/);
  assert.match(ctx.doGet().favicon, /icone-192\.png$/);

  const r = sinc(ctx, 0, [{ t: 'cfg', k: 'cor', v: 'rosa' }]);
  assert.equal(r.aplicadas, 1);
  assert.equal(JSON.parse(ctx.carregar()).cor, 'rosa');
  assert.match(ctx.doGet({ parameter: { cor: 'verde' } }).favicon, /icone-rosa-192\.png$/, 'a config vence a URL');

  const invalida = sinc(ctx, r.revisao, [{ t: 'cfg', k: 'cor', v: 'cinza' }]);
  assert.match(invalida.rejeitadas[0].motivo, /cor inválida/);
});

test('cor: doGet não cria a aba config', () => {
  const { ctx, planilha } = criarServidor({});
  assert.match(ctx.doGet({ parameter: { cor: 'verde' } }).favicon, /icone-verde-192\.png$/);
  assert.equal(planilha.abas.has('config'), false);
});

test('importar: exige confirmação, substitui ou mescla', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const backup = {
    versao: 1, titular: 'OUTRO',
    categorias: [{ id: 'mercado', nome: 'Mercado', grupo: 'variavel', ordem: 1 }, { id: 'pets', nome: 'Pets', grupo: 'variavel', ordem: 2 }],
    anos: { 2025: { lancamentos: [
      { id: 'b1', mes: 5, dia: null, categoriaId: 'pets', descricao: '', valor: 80 },
      { mes: 6, dia: 2, categoriaId: 'pets', descricao: 'sem id', valor: 30 },
      { id: 'torto', mes: 99, dia: 1, categoriaId: 'pets', valor: 1 },
    ], orcamento: { pets: { 7: 100 } } } },
  };
  let r = sinc(ctx, 0, [{ t: 'importar', dados: backup }]);
  assert.match(r.rejeitadas[0].motivo, /confirmada/);

  r = sinc(ctx, 0, [{ t: 'importar', dados: backup, modo: 'mesclar', confirmado: true }]);
  assert.ok(r.dados, 'importação sempre devolve a base nova');
  let d = JSON.parse(r.dados);
  assert.equal(d.categorias.length, 4, 'mesclar mantém as categorias existentes');
  assert.equal(d.anos['2026'].lancamentos.length, 3);
  assert.equal(d.anos['2025'].lancamentos.length, 2, 'o lançamento torto foi ignorado; o sem id ganhou um');
  assert.equal(d.nome, 'EXEMPLO', 'mesclar não troca o nome que já existe');

  r = sinc(ctx, r.revisao, [{ t: 'importar', dados: backup, modo: 'substituir', confirmado: true }]);
  d = JSON.parse(r.dados);
  assert.equal(d.categorias.length, 2);
  assert.equal(d.anos['2026'], undefined, 'substituir troca tudo');
  assert.equal(d.nome, 'OUTRO');
  assert.equal(planilha.ler('orcamento').length, 1);
});

test('importar: tema do arquivo vale no substituir e é preservado no mesclar', () => {
  const { ctx } = criarServidor(planilhaV1());
  const backup = {
    versao: 2,
    config: { tema: 'claro' },
    categorias: [{ id: 'mercado', nome: 'Mercado', grupo: 'variavel', ordem: 1 }],
    anos: { 2026: { lancamentos: [], orcamento: {} } },
  };
  let r = sinc(ctx, 0, [{ t: 'cfg', k: 'tema', v: 'escuro' }]);
  assert.equal(r.aplicadas, 1);

  r = sinc(ctx, 1, [{ t: 'importar', dados: backup, modo: 'mesclar', confirmado: true }]);
  assert.equal(JSON.parse(r.dados).tema, 'escuro', 'mesclar mantém o tema atual');

  r = sinc(ctx, 2, [{ t: 'importar', dados: backup, modo: 'substituir', confirmado: true }]);
  assert.equal(JSON.parse(r.dados).tema, 'claro', 'substituir aplica o tema do arquivo');

  r = sinc(ctx, 3, [{ t: 'importar', dados: { ...backup, config: { tema: 'neon' } }, modo: 'substituir', confirmado: true }]);
  assert.equal(JSON.parse(r.dados).tema, 'claro', 'tema fora de TEMAS é ignorado');
});

test('edição feita à mão na planilha aumenta a revisão', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const range = planilha.ss.getSheetByName('lancamentos').getRange(2, 7);
  ctx.onEdit({ range });
  assert.equal(ctx.estado().revisao, 1);
  ctx.onEdit({ range: planilha.ss.getSheetByName('config').getRange(2, 2) });
  assert.equal(ctx.estado().revisao, 1, 'mexer na aba config não conta');
});

test('aba que encolhe não guarda lixo no fim', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  sinc(ctx, 0, [{ t: 'lanc-', id: 'x0001' }, { t: 'lanc-', id: 'x0002' }]);
  assert.equal(planilha.ler('lancamentos').length, 1);
  const bruto = planilha.abas.get('lancamentos').dados;
  assert.ok(bruto.slice(2).every((l) => l.every((v) => v === '')), 'linhas antigas foram limpas');
});

test('página: usa os includes, meta tags permitidas e sem ALLOWALL', () => {
  const { ctx, meta } = criarServidor();
  const pagina = ctx.doGet({ parameter: {} });
  const html = pagina.getContent();
  assert.ok(!html.includes("incluir("), 'todos os includes foram resolvidos');
  assert.ok(html.includes('<style') && html.includes('<script'), 'estilos e script embutidos');
  assert.equal(pagina.titulo, 'Finanças');
  const permitidas = ['viewport', 'apple-mobile-web-app-capable', 'mobile-web-app-capable', 'google-site-verification'];
  assert.ok(meta.every(([n]) => permitidas.includes(n)), 'só meta tags aceitas pelo Apps Script');
  assert.match(pagina.favicon, /\.png$/);
});

test('página: sem um HTML incluído, doGet devolve a página de recuperação, sem script', () => {
  const { ctx } = criarServidor({}, { html: { Index: fs.readFileSync(path.join(RAIZ_SRC, 'Index.html'), 'utf8') } });
  const pagina = ctx.doGet({ parameter: {} });
  const conteudo = pagina.getContent();
  assert.ok(conteudo.includes('data-recuperacao'), 'marcador da página de recuperação');
  assert.ok(!/<script/i.test(conteudo), 'a página de recuperação não tem script');
  assert.equal(pagina.titulo, 'Finanças');
  assert.ok(conteudo.includes(`href="${URL_INSTALADOR_TELA}?script=ID_DO_PROJETO_DE_TESTE"`), 'botão do instalador com o ID do projeto');
  assert.ok(conteudo.includes('target="_blank" rel="noopener">Corrigir pelo instalador'));
  assert.ok(conteudo.includes('docs/ATUALIZAR.md#se-o-app-não-abrir-depois-de-atualizar'));
  assert.match(conteudo, /Nenhum arquivo HTML com o nome \w+ foi encontrado/);
  assert.match(conteudo, /<details>.*<pre>[^<]*<\/pre><\/details>/s);
});

test('página de recuperação: o erro vai escapado', () => {
  const { ctx } = criarServidor();
  const conteudo = ctx.paginaRecuperacao_(new Error('<img src=x onerror=alert(1)> & "x"')).getContent();
  assert.ok(!conteudo.includes('<img'), 'tag do erro não pode sair crua');
  assert.ok(conteudo.includes('&lt;img src=x onerror=alert(1)&gt; &amp; &quot;x&quot;'));
  assert.ok(!/<script/i.test(conteudo));
});

test('o endereço do instalador no servidor é o mesmo da tela de Ajustes', () => {
  const { ctx } = criarServidor();
  assert.equal(ctx.URL_INSTALADOR, URL_INSTALADOR_TELA);
});

test('carregar informa o scriptId e o endereço do app para a atualização assistida', () => {
  const { ctx } = criarServidor(planilhaV1());
  const d = JSON.parse(ctx.carregar());
  assert.equal(d.scriptId, 'ID_DO_PROJETO_DE_TESTE');
  assert.match(d.urlApp, /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/);
});

test('sem permissão para ScriptApp, scriptId e urlApp ficam vazios e o app abre', () => {
  const { ctx } = criarServidor(planilhaV1());
  ctx.ScriptApp = { getScriptId: () => { throw new Error('sem permissão'); }, getService: () => { throw new Error('sem permissão'); } };
  const d = JSON.parse(ctx.carregar());
  assert.equal(d.scriptId, '');
  assert.equal(d.urlApp, '');
  assert.equal(d.categorias.length, 3);
});

const marcasDe = (ctx) => JSON.parse(ctx.carregar()).marcas;

test('marcas: encerrar e reabrir uma categoria no mês', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  assert.deepEqual(marcasDe(ctx), {});
  const k = 'encerrada:2026-11:mercado';
  let r = sinc(ctx, 0, [{ t: 'cfg', k, v: '1' }]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(marcasDe(ctx), { [k]: '1' });
  assert.ok(planilha.ler('config').some((l) => l[0] === k && String(l[1]) === '1'));
  const rev1 = r.revisao;
  r = sinc(ctx, rev1, [{ t: 'cfg', k, v: '' }]);
  assert.equal(r.aplicadas, 1);
  assert.ok(r.revisao > rev1, 'a revisão aumenta a cada operação aplicada');
  assert.deepEqual(marcasDe(ctx), {});
  assert.ok(!planilha.ler('config').some((l) => l[0] === k), 'a linha some da aba config');
});

test('marcas: recusas não derrubam o lote', () => {
  const { ctx } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [
    { t: 'cfg', k: 'encerrada:2026-13:mercado', v: '1' },
    { t: 'cfg', k: 'encerrada:2026-11:fantasma', v: '1' },
    { t: 'cfg', k: 'encerrada:2026-11:mercado', v: 'talvez' },
    { t: 'cfg', k: 'outra', v: '1' },
    { t: 'cfg', k: 'encerrada:2026-10:salario', v: true },
  ]);
  assert.equal(r.aplicadas, 1);
  assert.equal(r.rejeitadas.length, 4);
  assert.match(r.rejeitadas[0].motivo, /marca inválida/);
  assert.match(r.rejeitadas[1].motivo, /categoria inexistente/);
  assert.match(r.rejeitadas[2].motivo, /valor de marca inválido/);
  assert.match(r.rejeitadas[3].motivo, /desconhecida/);
  assert.deepEqual(Object.keys(marcasDe(ctx)), ['encerrada:2026-10:salario']);
});

test('marcas: outras chaves de config ficam intactas', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const k = 'encerrada:2026-11:mercado';
  sinc(ctx, 0, [{ t: 'cfg', k: 'nome', v: 'Casa' }, { t: 'cfg', k: 'tema', v: 'escuro' }, { t: 'cfg', k, v: '1' }]);
  sinc(ctx, 3, [{ t: 'cfg', k, v: null }]);
  const chaves = Object.fromEntries(planilha.ler('config').map((l) => [l[0], l[1]]));
  assert.equal(chaves.titular, 'EXEMPLO');
  assert.equal(chaves.nome, 'Casa');
  assert.equal(chaves.tema, 'escuro');
  assert.equal(chaves[k], undefined);
});

test('marcas: importar substitui, mescla e ignora o inválido', () => {
  const { ctx } = criarServidor(planilhaV1());
  const k1 = 'encerrada:2026-11:mercado';
  const k2 = 'encerrada:2026-10:pets';
  const base = {
    versao: 3,
    categorias: [{ id: 'mercado', nome: 'Mercado', grupo: 'variavel', ordem: 1 }, { id: 'pets', nome: 'Pets', grupo: 'variavel', ordem: 2 }],
    anos: { 2026: { lancamentos: [], orcamento: {} } },
  };
  sinc(ctx, 0, [{ t: 'cfg', k: k1, v: '1' }]);
  let r = sinc(ctx, 1, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: { ...base, config: { marcas: { [k2]: '1' } } } }]);
  assert.deepEqual(JSON.parse(r.dados).marcas, { [k2]: '1' }, 'substituir troca as marcas');

  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'mesclar', confirmado: true, dados: { ...base, config: { marcas: {
    [k1]: '1', 'encerrada:2026-09:fantasma': '1', 'encerrada:2026-14:pets': '1', 'encerrada:2026-08:pets': 'x',
  } } } }]);
  assert.deepEqual(JSON.parse(r.dados).marcas, { [k1]: '1', [k2]: '1' }, 'mesclar acrescenta e ignora o inválido');

  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'mesclar', confirmado: true, dados: base }]);
  assert.equal(Object.keys(JSON.parse(r.dados).marcas).length, 2, 'backup sem marcas mantém as atuais no mesclar');
  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: base }]);
  assert.deepEqual(JSON.parse(r.dados).marcas, {}, 'backup antigo no substituir zera as marcas');
});

test('marcas: o servidor da 2.7.1 preserva a marca ao gravar outra configuração', () => {
  const antigo = execFileSync('git', ['show', 'v2.7.1:src/Codigo.gs'], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' });
  const abas = planilhaV1();
  abas.config.push(['encerrada:2026-11:mercado', '1']);
  const { ctx, planilha } = criarServidor(abas, { codigo: antigo });
  const r = sinc(ctx, 0, [{ t: 'cfg', k: 'nome', v: 'Casa' }]);
  assert.equal(r.aplicadas, 1);
  const chaves = Object.fromEntries(planilha.ler('config').map((l) => [l[0], l[1]]));
  assert.equal(chaves['encerrada:2026-11:mercado'], 1, 'a marca continua na planilha');
  assert.equal(chaves.nome, 'Casa');
});

const fechadosDe = (ctx) => JSON.parse(ctx.carregar()).fechados;

test('fechamento: gravar, aparecer em carregar e remover', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  assert.deepEqual(fechadosDe(ctx), {});
  let r = sinc(ctx, 0, [{ t: 'cfg', k: 'fechado:2026-10', v: '1516.1' }, { t: 'cfg', k: 'fechado:2026-09', v: '-230.45' }]);
  assert.equal(r.aplicadas, 2);
  assert.deepEqual(fechadosDe(ctx), { '2026-10': '1516.1', '2026-09': '-230.45' });
  assert.ok(planilha.ler('config').some((l) => l[0] === 'fechado:2026-10'));
  r = sinc(ctx, r.revisao, [{ t: 'cfg', k: 'fechado:2026-10', v: '' }, { t: 'cfg', k: 'fechado:2026-09', v: null }]);
  assert.equal(r.aplicadas, 2);
  assert.deepEqual(fechadosDe(ctx), {});
  assert.ok(!planilha.ler('config').some((l) => String(l[0]).startsWith('fechado:')));
});

test('fechamento: recusas vão para rejeitadas com motivo', () => {
  const { ctx } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [
    { t: 'cfg', k: 'fechado:2026-13', v: '10' },
    { t: 'cfg', k: 'fechado:2026-10', v: 'abc' },
    { t: 'cfg', k: 'fechado:2026-1', v: '10' },
    { t: 'cfg', k: 'fechado:2026-10', v: '10.123' },
    { t: 'cfg', k: 'fechado:2026-10', v: '10' },
  ]);
  assert.equal(r.aplicadas, 1);
  assert.equal(r.rejeitadas.length, 4);
  assert.match(r.rejeitadas[0].motivo, /fechamento inválido/);
  assert.match(r.rejeitadas[1].motivo, /valor de fechamento inválido/);
  assert.match(r.rejeitadas[2].motivo, /fechamento inválido/);
  assert.match(r.rejeitadas[3].motivo, /valor de fechamento inválido/);
  assert.deepEqual(fechadosDe(ctx), { '2026-10': '10' });
});

test('fechamento: importar substitui, mescla e ignora o inválido com motivo', () => {
  const { ctx } = criarServidor(planilhaV1());
  const base = { versao: 3, categorias: [{ id: 'mercado', nome: 'Mercado', grupo: 'variavel', ordem: 1 }], anos: { 2026: { lancamentos: [], orcamento: {} } } };
  sinc(ctx, 0, [{ t: 'cfg', k: 'fechado:2026-10', v: '5' }]);
  let r = sinc(ctx, 1, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: { ...base, config: { fechados: { '2026-09': '100.5', '2026-13': '1', '2026-08': 'x' } } } }]);
  assert.deepEqual(JSON.parse(r.dados).fechados, { '2026-09': '100.5' }, 'substituir troca os fechamentos');
  assert.equal(r.importacao.motivos.length, 2);
  assert.equal(r.importacao.categorias.aceitas, 1);
  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'mesclar', confirmado: true, dados: { ...base, config: { fechados: { '2026-09': '999', '2026-07': '-3' } } } }]);
  assert.deepEqual(JSON.parse(r.dados).fechados, { '2026-09': '100.5', '2026-07': '-3' }, 'mesclar só acrescenta os que não existem');
  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'mesclar', confirmado: true, dados: base }]);
  assert.equal(Object.keys(JSON.parse(r.dados).fechados).length, 2);
  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: base }]);
  assert.deepEqual(JSON.parse(r.dados).fechados, {});
});

test('fechamento: o servidor da 2.8.1 preserva a chave ao gravar o nome', () => {
  const antigo = execFileSync('git', ['show', 'v2.8.1:src/Codigo.gs'], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' });
  const abas = planilhaV1();
  abas.config.push(['fechado:2026-10', '1516.1']);
  const { ctx, planilha } = criarServidor(abas, { codigo: antigo });
  const r = sinc(ctx, 0, [{ t: 'cfg', k: 'nome', v: 'Casa' }]);
  assert.equal(r.aplicadas, 1);
  const chaves = Object.fromEntries(planilha.ler('config').map((l) => [l[0], l[1]]));
  assert.equal(String(chaves['fechado:2026-10']), '1516.1');
  assert.equal(chaves.nome, 'Casa');
});

const cat = (id, grupo, extra = {}) => ({ t: 'cat', c: { id, nome: id, grupo, ordem: 9, ...extra } });
const cfgDe = (planilha) => Object.fromEntries(planilha.ler('config').map((l) => [l[0], l[1]]));

test('grupo da categoria: renda e gasto só trocam sem lançamentos; fixo e variável sempre', () => {
  const { ctx } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [
    cat('moradia', 'renda'), // tem lançamento
    cat('salario', 'fixo'), // tem lançamento
    cat('moradia', 'variavel'), // fixo -> variável com lançamentos: aceita
    cat('mercado', 'fixo'),
    { t: 'cat', c: { id: 'vazia', nome: 'Vazia', grupo: 'fixo', ordem: 8 } },
    cat('vazia', 'renda'), // sem lançamentos: aceita
    cat('vazia', 'variavel'),
  ]);
  assert.deepEqual(r.rejeitadas.map((x) => x.i), [0, 1]);
  assert.match(r.rejeitadas[0].motivo, /não pode mudar entre renda e gasto/);
  const grupos = Object.fromEntries(JSON.parse(ctx.carregar()).categorias.map((c) => [c.id, c.grupo]));
  assert.equal(grupos.moradia, 'variavel');
  assert.equal(grupos.mercado, 'fixo');
  assert.equal(grupos.salario, 'renda');
  assert.equal(grupos.vazia, 'variavel');
});

test('categoriaGuardar: valida, remove, aparece no carregar e protege a categoria', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  assert.equal(JSON.parse(ctx.carregar()).categoriaGuardar, '');
  let r = sinc(ctx, 0, [
    { t: 'cfg', k: 'categoriaGuardar', v: 'salario' },
    { t: 'cfg', k: 'categoriaGuardar', v: 'fantasma' },
    { t: 'cfg', k: 'categoriaGuardar', v: 'mercado' },
  ]);
  assert.deepEqual(r.rejeitadas.map((x) => x.i), [0, 1]);
  assert.match(r.rejeitadas[0].motivo, /categoria de economia inválida: salario/);
  assert.equal(JSON.parse(ctx.carregar()).categoriaGuardar, 'mercado');
  assert.equal(cfgDe(planilha).categoriaGuardar, 'mercado');

  r = sinc(ctx, r.revisao, [{ t: 'cat-', id: 'mercado' }, { t: 'cat', c: { id: 'mercado', nome: 'Mercado', grupo: 'renda', ordem: 2 } }]);
  assert.equal(r.rejeitadas.length, 2);
  assert.match(r.rejeitadas[0].motivo, /economia não pode ser apagada/);
  assert.match(r.rejeitadas[1].motivo, /economia não pode virar renda/);

  r = sinc(ctx, r.revisao, [{ t: 'cfg', k: 'categoriaGuardar', v: '' }]);
  assert.equal(r.aplicadas, 1);
  assert.equal(JSON.parse(ctx.carregar()).categoriaGuardar, '');
  assert.equal(cfgDe(planilha).categoriaGuardar, undefined);
});

test('categoriaGuardar: importar substitui, mescla e limpa o que não existe mais', () => {
  const { ctx } = criarServidor(planilhaV1());
  const base = {
    versao: 3,
    categorias: [{ id: 'pets', nome: 'Pets', grupo: 'variavel', ordem: 1 }, { id: 'pago', nome: 'Pago', grupo: 'renda', ordem: 2 }],
    anos: { 2026: { lancamentos: [], orcamento: {} } },
  };
  sinc(ctx, 0, [{ t: 'cfg', k: 'categoriaGuardar', v: 'mercado' }]);
  const imp = (modo, config) => JSON.parse(sinc(ctx, 99, [{ t: 'importar', modo, confirmado: true, dados: { ...base, config } }]).dados).categoriaGuardar;
  assert.equal(imp('mesclar', { categoriaGuardar: 'pets' }), 'mercado', 'mesclar não troca a que já existe');
  assert.equal(imp('substituir', { categoriaGuardar: 'pago' }), '', 'renda não vale; a antiga sumiu e é removida');
  assert.equal(imp('mesclar', { categoriaGuardar: 'pets' }), 'pets', 'mesclar grava se não havia');
  assert.equal(imp('substituir', {}), 'pets', 'sem a chave no arquivo, a que ainda existe fica');
  assert.equal(imp('substituir', { categoriaGuardar: 'pets' }), 'pets');
});

test('importar informa o que foi ignorado', () => {
  const { ctx } = criarServidor(planilhaV1());
  const dados = {
    versao: 3,
    categorias: [
      { id: 'mercado', nome: 'Mercado', grupo: 'variavel', ordem: 1 },
      { id: 'semnome', nome: '', grupo: 'fixo', ordem: 2 },
    ],
    anos: { 2026: {
      lancamentos: [
        { id: 'x0010', mes: 2, dia: 3, categoriaId: 'mercado', descricao: 'ok', valor: 10 },
        { id: 'x0012', mes: 2, dia: 31, categoriaId: 'mercado', descricao: 'ruim', valor: 10 },
      ],
      orcamento: { mercado: { 1: 100, 13: 50 } },
    } },
  };
  const r = sinc(ctx, 0, [{ t: 'importar', modo: 'substituir', confirmado: true, dados }]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(r.importacao.categorias, { aceitas: 1, ignoradas: 1 });
  assert.deepEqual(r.importacao.lancamentos, { aceitos: 1, ignorados: 1 });
  assert.deepEqual(r.importacao.planos, { aceitos: 1, ignorados: 1 });
  assert.equal(r.importacao.motivos.length, 3);
  assert.ok(r.importacao.motivos.includes('lançamento x0012 (2026): dia inválido para o mês: 31'));
  assert.ok(r.importacao.motivos.includes('plano mercado 2026/13: mês inválido'));
  assert.ok(r.importacao.motivos.some((t) => /^categoria semnome: nome de categoria vazio/.test(t)));
  assert.equal(sinc(ctx, r.revisao, [lanc('a1', { categoriaId: 'mercado' })]).importacao, undefined);
});

test('compatibilidade: o servidor da 2.8.0 preserva categoriaGuardar ao gravar outra configuração', () => {
  const antigo = execFileSync('git', ['show', 'v2.8.0:src/Codigo.gs'], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' });
  const abas = planilhaV1();
  abas.config.push(['categoriaGuardar', 'mercado']);
  const { ctx, planilha } = criarServidor(abas, { codigo: antigo });
  const r = sinc(ctx, 0, [{ t: 'cfg', k: 'nome', v: 'Casa' }]);
  assert.equal(r.aplicadas, 1);
  const chaves = cfgDe(planilha);
  assert.equal(chaves.categoriaGuardar, 'mercado');
  assert.equal(chaves.nome, 'Casa');
});

const rec = (id, extra = {}) => ({ t: 'rec', r: { id, categoriaId: 'mercado', descricao: 'Internet', valor: 99.9, dia: 10, inicio: 202601, fim: null, ativa: 1, automatico: 0, ...extra } });
const cabecalhoRec = ['id', 'categoriaId', 'descricao', 'valor', 'dia', 'inicio', 'fim', 'ativa', 'automatico'];

test('recorrências: planilha sem a aba abre sem criá-la', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const d = JSON.parse(ctx.carregar());
  assert.deepEqual(d.recorrencias, []);
  assert.equal(d.categoriaSobra, '');
  assert.ok(!planilha.abas.has('recorrencias'), 'a aba só nasce na primeira gravação');
});

test('recorrências: a primeira gravação cria a aba com cabeçalho e grava número em início e fim', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [rec('internet')]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(planilha.abas.get('recorrencias').dados[0], cabecalhoRec);
  assert.deepEqual(planilha.ler('recorrencias')[0], ['internet', 'mercado', 'Internet', 99.9, 10, 202601, '', 1, 0]);
  assert.deepEqual(JSON.parse(ctx.carregar()).recorrencias, [
    { id: 'internet', categoriaId: 'mercado', descricao: 'Internet', valor: 99.9, dia: 10, inicio: 202601, fim: null, ativa: true, automatico: false },
  ]);
});

test('recorrências: validações recusam o que não cabe no formato', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [
    rec('v1', { valor: 0 }),
    rec('v2', { valor: -5 }),
    rec('v3', { valor: 1e9 }),
    rec('v4', { dia: 0 }),
    rec('v5', { dia: 32 }),
    rec('v6', { inicio: 202613 }),
    rec('v7', { inicio: 189912 }),
    rec('v8', { inicio: '' }),
    rec('v9', { inicio: 202611, fim: 202610 }),
    rec('v10', { categoriaId: 'nao-existe' }),
    rec('<x>'),
    rec('v12', { fim: 220101 }),
  ]);
  assert.equal(r.aplicadas, 0);
  assert.deepEqual(r.rejeitadas.map((x) => x.i), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.match(r.rejeitadas[0].motivo, /valor inválido/);
  assert.match(r.rejeitadas[3].motivo, /dia inválido/);
  assert.match(r.rejeitadas[6].motivo, /início inválido/);
  assert.match(r.rejeitadas[8].motivo, /fim anterior ao início/);
  assert.match(r.rejeitadas[9].motivo, /categoria inexistente/);
  assert.match(r.rejeitadas[10].motivo, /id de recorrência inválido/);
  assert.ok(!planilha.abas.has('recorrencias'), 'nada gravado, a aba não nasce');
});

test('recorrências: descrição corta em 300, vazios viram null, ativa e automático têm padrão e aceitam true/false', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [
    { t: 'rec', r: { id: 'd1', categoriaId: 'mercado', descricao: '  ' + 'a'.repeat(400), valor: 10, dia: '', inicio: 202601, fim: '' } },
    { t: 'rec', r: { id: 'd2', categoriaId: 'mercado', descricao: '=SOMA(1)', valor: 10, inicio: 202601, ativa: false, automatico: true } },
  ]);
  assert.equal(r.aplicadas, 2);
  const [d1, d2] = JSON.parse(ctx.carregar()).recorrencias;
  assert.equal(d1.descricao.length, 300);
  assert.equal(d1.dia, null);
  assert.equal(d1.fim, null);
  assert.equal(d1.ativa, true);
  assert.equal(d1.automatico, false);
  assert.equal(d2.descricao, '=SOMA(1)', 'texto que parece fórmula fica como texto');
  assert.equal(d2.ativa, false);
  assert.equal(d2.automatico, true);
  assert.equal(planilha.ler('recorrencias')[1][2], '=SOMA(1)');
  assert.ok(!String(planilha.ler('recorrencias')[1][2]).startsWith('#FORMULA#'));
  assert.deepEqual(planilha.ler('recorrencias')[1].slice(7), [0, 1], 'ativa e automático gravados como 1/0');
});

test('recorrências: rec- apaga a recorrência e as marcas pular dela; pular exige recorrência', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const k = 'pular:2026-11:internet';
  let r = sinc(ctx, 0, [{ t: 'cfg', k, v: '1' }, { t: 'cfg', k: 'pular:2026-13:internet', v: '1' }, { t: 'cfg', k, v: 'talvez' }]);
  assert.equal(r.aplicadas, 0);
  assert.match(r.rejeitadas[0].motivo, /recorrência inexistente: internet/);
  assert.match(r.rejeitadas[1].motivo, /marca inválida/);
  assert.match(r.rejeitadas[2].motivo, /valor de marca inválido/);

  r = sinc(ctx, 0, [rec('internet'), { t: 'cfg', k, v: '1' }]);
  assert.equal(r.aplicadas, 2);
  assert.deepEqual(marcasDe(ctx), { [k]: '1' });

  r = sinc(ctx, r.revisao, [{ t: 'rec-', id: 'internet' }]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(marcasDe(ctx), {}, 'a marca foi junto');
  assert.ok(!planilha.ler('config').some((l) => String(l[0]).startsWith('pular:')));
  assert.equal(planilha.ler('recorrencias').length, 0);
  assert.deepEqual(JSON.parse(ctx.carregar()).recorrencias, []);
});

test('recorrências: pular sem a recorrência sai da lista de marcas ao carregar; desmarcar com vazio apaga', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const k = 'pular:2026-11:internet';
  sinc(ctx, 0, [rec('internet'), { t: 'cfg', k, v: '1' }]);
  planilha.abas.get('recorrencias').dados.length = 0;
  planilha.abas.get('recorrencias').dados.push(cabecalhoRec);
  assert.deepEqual(marcasDe(ctx), {}, 'marca órfã não aparece');
  const r = sinc(ctx, 2, [{ t: 'cfg', k, v: '' }]);
  assert.equal(r.aplicadas, 1);
  assert.ok(!planilha.ler('config').some((l) => l[0] === k));
});

test('recorrências: apagar categoria leva junto as recorrências dela e as marcas pular', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const r0 = sinc(ctx, 0, [
    { t: 'cat', c: { id: 'lazer', nome: 'Lazer', grupo: 'variavel', ordem: 9 } },
    rec('streaming', { categoriaId: 'lazer', descricao: 'Streaming', valor: 40 }),
    rec('internet'),
    { t: 'cfg', k: 'pular:2026-11:streaming', v: '1' },
    { t: 'cfg', k: 'pular:2026-11:internet', v: '1' },
  ]);
  assert.equal(r0.aplicadas, 5);
  const r = sinc(ctx, r0.revisao, [{ t: 'cat-', id: 'lazer' }]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(JSON.parse(ctx.carregar()).recorrencias.map((x) => x.id), ['internet']);
  assert.deepEqual(marcasDe(ctx), { 'pular:2026-11:internet': '1' });
  assert.deepEqual(planilha.ler('recorrencias').map((l) => l[0]), ['internet']);
});

test('categoriaSobra: só renda; salvarCat_ e apagarCat_ protegem a categoria', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  let r = sinc(ctx, 0, [
    { t: 'cfg', k: 'categoriaSobra', v: 'mercado' },
    { t: 'cfg', k: 'categoriaSobra', v: 'fantasma' },
    { t: 'cfg', k: 'categoriaSobra', v: 'salario' },
  ]);
  assert.deepEqual(r.rejeitadas.map((x) => x.i), [0, 1]);
  assert.match(r.rejeitadas[0].motivo, /categoria da sobra inválida: mercado/);
  assert.equal(JSON.parse(ctx.carregar()).categoriaSobra, 'salario');
  assert.equal(cfgDe(planilha).categoriaSobra, 'salario');

  r = sinc(ctx, r.revisao, [
    { t: 'cat', c: { id: 'salario', nome: 'Salário', grupo: 'variavel', ordem: 3 } },
    { t: 'cat-', id: 'salario' },
  ]);
  assert.equal(r.rejeitadas.length, 2);
  assert.match(r.rejeitadas[0].motivo, /precisa ser de renda/);
  assert.match(r.rejeitadas[1].motivo, /sobra transportada não pode ser apagada/);

  r = sinc(ctx, r.revisao, [{ t: 'cfg', k: 'categoriaSobra', v: '' }]);
  assert.equal(r.aplicadas, 1);
  assert.equal(JSON.parse(ctx.carregar()).categoriaSobra, '');
  assert.equal(cfgDe(planilha).categoriaSobra, undefined);
});

test('importar backup 3: recorrências, marcas pular e categoriaSobra em substituir e mesclar', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const base = {
    versao: 3,
    categorias: [{ id: 'mercado', nome: 'Mercado', grupo: 'variavel', ordem: 1 }, { id: 'pago', nome: 'Pago', grupo: 'renda', ordem: 2 }],
    anos: { 2026: { lancamentos: [], orcamento: {} } },
  };
  const recsBackup = [
    { id: 'internet', categoriaId: 'mercado', descricao: 'Internet', valor: 99.9, dia: 10, inicio: 202601, fim: null, ativa: true, automatico: false },
    { id: 'pro-labore', categoriaId: 'pago', descricao: 'Pró-labore', valor: 500, dia: null, inicio: 202601, fim: 202612, ativa: true, automatico: true },
    { id: 'ruim', categoriaId: 'fantasma', valor: 1, inicio: 202601 },
    { id: 'ruim-fim', categoriaId: 'mercado', valor: 1, inicio: 202605, fim: 202601 },
  ];
  const marcasBackup = { 'pular:2026-11:internet': '1', 'pular:2026-11:ruim': '1', 'pular:2026-11:fantasma': '1' };

  let r = sinc(ctx, 0, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: { ...base, recorrencias: recsBackup, config: { categoriaSobra: 'pago', marcas: marcasBackup } } }]);
  let d = JSON.parse(r.dados);
  assert.deepEqual(d.recorrencias.map((x) => x.id), ['internet', 'pro-labore']);
  assert.equal(d.recorrencias[1].automatico, true);
  assert.equal(d.recorrencias[1].dia, null);
  assert.equal(d.categoriaSobra, 'pago');
  assert.deepEqual(d.marcas, { 'pular:2026-11:internet': '1' }, 'marca de recorrência inexistente fica de fora');
  assert.equal(r.importacao.recorrencias.aceitas, 2);
  assert.equal(r.importacao.recorrencias.ignoradas, 2);
  assert.ok(r.importacao.motivos.some((t) => /^recorrência ruim: categoria inexistente: fantasma/.test(t)));
  assert.ok(r.importacao.motivos.some((t) => /^recorrência ruim-fim: fim anterior ao início/.test(t)));

  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'mesclar', confirmado: true, dados: { ...base, recorrencias: [
    { id: 'internet', categoriaId: 'mercado', descricao: 'Internet nova', valor: 120, inicio: 202601 },
    { id: 'luz', categoriaId: 'mercado', descricao: 'Luz', valor: 80, inicio: 202602 },
  ], config: { categoriaSobra: 'salario', marcas: { 'pular:2026-11:luz': '1' } } } }]);
  d = JSON.parse(r.dados);
  assert.deepEqual(d.recorrencias.map((x) => x.id), ['internet', 'pro-labore', 'luz'], 'mesclar substitui pelo id e acrescenta');
  assert.equal(d.recorrencias[0].descricao, 'Internet nova');
  assert.equal(d.categoriaSobra, 'pago', 'mesclar não troca a sobra que já existe');
  assert.deepEqual(d.marcas, { 'pular:2026-11:internet': '1', 'pular:2026-11:luz': '1' });

  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: base }]);
  d = JSON.parse(r.dados);
  assert.deepEqual(d.recorrencias, [], 'backup sem recorrências no substituir zera as atuais');
  assert.deepEqual(d.marcas, {});
  assert.equal(d.categoriaSobra, 'pago', 'sem a chave no arquivo, a sobra que ainda é renda fica');
  assert.equal(planilha.ler('recorrencias').length, 0);
});

test('recorrências: edição à mão na aba aumenta a revisão', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  sinc(ctx, 0, [rec('internet')]);
  const rev = ctx.estado().revisao;
  ctx.onEdit({ range: planilha.ss.getSheetByName('recorrencias').getRange(2, 4) });
  assert.equal(ctx.estado().revisao, rev + 1);
});

test('compatibilidade: o servidor da 3.0.0 preserva a aba de recorrências e as chaves novas', () => {
  const antigo = execFileSync('git', ['show', 'v3.0.0:src/Codigo.gs'], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' });
  const abas = planilhaV1();
  abas.config.push(['pular:2026-11:internet', '1'], ['categoriaSobra', 'salario']);
  abas.recorrencias = [cabecalhoRec, ['internet', 'mercado', 'Internet', 99.9, 10, 202601, '', 1, 0]];
  const { ctx, planilha } = criarServidor(abas, { codigo: antigo });
  const r = sinc(ctx, 0, [{ t: 'cfg', k: 'nome', v: 'Casa' }]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(planilha.ler('recorrencias')[0], ['internet', 'mercado', 'Internet', 99.9, 10, 202601, '', 1, 0]);
  const chaves = cfgDe(planilha);
  assert.equal(chaves['pular:2026-11:internet'], 1);
  assert.equal(chaves.categoriaSobra, 'salario');
  assert.equal(chaves.nome, 'Casa');
});

const cartao = (id, extra = {}) => ({ t: 'cartao', c: { id, nome: 'Cartão Azul', fechamento: 5, vencimento: 12, limite: 3000, ativo: 1, ...extra } });
const cabecalhoCartao = ['id', 'nome', 'fechamento', 'vencimento', 'limite', 'ativo'];

test('cartões: planilha sem a aba abre sem criá-la', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const d = JSON.parse(ctx.carregar());
  assert.deepEqual(d.cartoes, []);
  assert.ok(!planilha.abas.has('cartoes'), 'a aba só nasce na primeira gravação');
});

test('cartões: a primeira gravação cria a aba; limite vazio vira null e ativo sai booleano', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [cartao('kab12cd34ef', { limite: '' })]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(planilha.abas.get('cartoes').dados[0], cabecalhoCartao);
  assert.deepEqual(planilha.ler('cartoes')[0], ['kab12cd34ef', 'Cartão Azul', 5, 12, '', 1]);
  assert.deepEqual(JSON.parse(ctx.carregar()).cartoes, [
    { id: 'kab12cd34ef', nome: 'Cartão Azul', fechamento: 5, vencimento: 12, limite: null, ativo: true },
  ]);
});

test('cartões: validações recusam o que não cabe no formato', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [
    cartao('kab12cd34e'),
    cartao('Kab12cd34ef'),
    cartao('kab12cd34ef', { nome: '  ' }),
    cartao('kcd12ab34ef', { fechamento: 0 }),
    cartao('kcd12ab34eg', { fechamento: 32 }),
    cartao('kcd12ab34eh', { vencimento: 0 }),
    cartao('kcd12ab34ei', { vencimento: 32 }),
    cartao('kcd12ab34ej', { limite: 0 }),
    cartao('kcd12ab34ek', { limite: -5 }),
  ]);
  assert.equal(r.aplicadas, 0);
  assert.deepEqual(r.rejeitadas.map((x) => x.i), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.match(r.rejeitadas[0].motivo, /id de cartão inválido/);
  assert.match(r.rejeitadas[1].motivo, /id de cartão inválido/);
  assert.match(r.rejeitadas[2].motivo, /nome do cartão obrigatório/);
  assert.match(r.rejeitadas[3].motivo, /fechamento inválido/);
  assert.match(r.rejeitadas[4].motivo, /fechamento inválido/);
  assert.match(r.rejeitadas[5].motivo, /vencimento inválido/);
  assert.match(r.rejeitadas[6].motivo, /vencimento inválido/);
  assert.match(r.rejeitadas[7].motivo, /limite inválido/);
  assert.match(r.rejeitadas[8].motivo, /limite inválido/);
  assert.ok(!planilha.abas.has('cartoes'), 'nada gravado, a aba não nasce');
});

test('cartões: editar o mesmo id substitui, não duplica', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  sinc(ctx, 0, [cartao('kab12cd34ef')]);
  sinc(ctx, 0, [cartao('kab12cd34ef', { nome: 'Cartão Verde', limite: 5000 })]);
  assert.deepEqual(planilha.ler('cartoes').map((l) => l[1]), ['Cartão Verde']);
  assert.deepEqual(JSON.parse(ctx.carregar()).cartoes.map((c) => c.limite), [5000]);
});

test('cartões: cartao- apaga o cartão sem lançamentos; com lançamento, recusa e mantém', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  sinc(ctx, 0, [cartao('kab12cd34ef'), cartao('kcd12ab34ef'), lanc('kab12cd34ef_l1abc2defg')]);
  const r = sinc(ctx, 0, [
    { t: 'cartao-', id: 'kcd12ab34ef' },
    { t: 'cartao-', id: 'kzz99zz99zz' },
    { t: 'cartao-', id: 'kab12cd34ef' },
  ]);
  assert.equal(r.aplicadas, 2, 'id que não existe não é erro');
  assert.deepEqual(r.rejeitadas.map((x) => x.i), [2]);
  assert.equal(r.rejeitadas[0].motivo, 'O cartão tem lançamentos; arquive em vez de apagar.');
  assert.deepEqual(planilha.ler('cartoes').map((l) => l[0]), ['kab12cd34ef']);
});

test('cartões: lançamento com id do cartão é aceito e volta com o mesmo id', () => {
  const { ctx } = criarServidor(planilhaV1());
  const r = sinc(ctx, 0, [cartao('kab12cd34ef'), lanc('kab12cd34ef_l1abc2defg')]);
  assert.equal(r.aplicadas, 2);
  const d = JSON.parse(ctx.carregar());
  assert.ok(d.anos['2026'].lancamentos.some((l) => l.id === 'kab12cd34ef_l1abc2defg'));
});

test('cartões: importar grava os válidos e recusa o inválido com motivo; mesclar atualiza pelo id', () => {
  const { ctx } = criarServidor(planilhaV1());
  const base = {
    versao: 3,
    categorias: [{ id: 'mercado', nome: 'Mercado', grupo: 'variavel', ordem: 1 }],
    anos: { 2026: { lancamentos: [], orcamento: {} } },
  };
  const cartoesBackup = [
    { id: 'kab12cd34ef', nome: 'Cartão Azul', fechamento: 5, vencimento: 12, limite: 3000, ativo: true },
    { id: 'kzz', nome: 'ruim', fechamento: 5, vencimento: 12 },
  ];
  let r = sinc(ctx, 0, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: { ...base, cartoes: cartoesBackup } }]);
  assert.equal(r.aplicadas, 1);
  assert.equal(r.importacao.cartoes.aceitas, 1);
  assert.equal(r.importacao.cartoes.ignoradas, 1);
  assert.ok(r.importacao.motivos.some((t) => /^cartão kzz: id de cartão inválido/.test(t)));
  assert.deepEqual(JSON.parse(r.dados).cartoes, [
    { id: 'kab12cd34ef', nome: 'Cartão Azul', fechamento: 5, vencimento: 12, limite: 3000, ativo: true },
  ]);

  r = sinc(ctx, 0, [{ t: 'importar', modo: 'mesclar', confirmado: true, dados: { ...base, cartoes: [
    { id: 'kab12cd34ef', nome: 'Cartão Verde', fechamento: 7, vencimento: 15, limite: null, ativo: false },
    { id: 'kcd12ab34ef', nome: 'Cartão Roxo', fechamento: 1, vencimento: 10, ativo: true },
  ] } }]);
  const d = JSON.parse(r.dados);
  assert.deepEqual(d.cartoes.map((c) => c.id), ['kab12cd34ef', 'kcd12ab34ef']);
  assert.equal(d.cartoes[0].nome, 'Cartão Verde');
  assert.equal(d.cartoes[0].ativo, false);
});

test('cartões: backup sem a chave cartoes continua importando (regressão)', () => {
  const { ctx } = criarServidor(planilhaV1());
  sinc(ctx, 0, [cartao('kab12cd34ef')]);
  const base = {
    versao: 3,
    categorias: [{ id: 'mercado', nome: 'Mercado', grupo: 'variavel', ordem: 1 }],
    anos: { 2026: { lancamentos: [], orcamento: {} } },
  };
  const r = sinc(ctx, 0, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: base }]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(JSON.parse(r.dados).cartoes, []);
  assert.deepEqual(JSON.parse(r.dados).categorias.map((c) => c.id), ['mercado']);
});

test('cartões: edição à mão na aba cartoes aumenta a revisão', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  sinc(ctx, 0, [cartao('kab12cd34ef')]);
  const rev = ctx.estado().revisao;
  ctx.onEdit({ range: planilha.ss.getSheetByName('cartoes').getRange(2, 2) });
  assert.equal(ctx.estado().revisao, rev + 1);
});

/** Planilha da versão 1 com lançamentos sintéticos até o total pedido (ids n00001...). */
function planilhaComLancamentos(total) {
  const p = planilhaV1();
  const existentes = p.lancamentos.length - 1;
  for (let i = 1; i <= total - existentes; i++) {
    p.lancamentos.push(['n' + String(i).padStart(5, '0'), 2026, 1 + (i % 12), '', 'mercado', 'Lançamento sintético', 10]);
  }
  return p;
}

test('limite do sincronizar: uma operação de config regrava só a aba config', () => {
  const { ctx, planilha, contagem, zerarContagem } = criarServidor(planilhaComLancamentos(2000));
  assert.equal(planilha.ler('lancamentos').length, 2000);
  zerarContagem();
  const r = sinc(ctx, 0, [{ t: 'cfg', k: 'tema', v: 'escuro' }]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(contagem.abasGravadas, { config: 1 });
});

test('limite do sincronizar: uma operação lanc regrava lancamentos e config, e nenhuma outra aba', () => {
  const { ctx, planilha, contagem, zerarContagem } = criarServidor(planilhaComLancamentos(2000));
  zerarContagem();
  const r = sinc(ctx, 0, [lanc('nova0')]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(contagem.abasGravadas, { lancamentos: 1, config: 1 });
  assert.equal(planilha.ler('lancamentos').length, 2001);
});

test('limite do sincronizar: lote de 200 lanc com 2.000 lançamentos regrava lancamentos uma vez', () => {
  const { ctx, planilha, contagem, zerarContagem } = criarServidor(planilhaComLancamentos(2000));
  const ops = Array.from({ length: 200 }, (_, i) => lanc('nova' + i));
  zerarContagem();
  const r = sinc(ctx, 0, ops);
  assert.equal(r.aplicadas, 200);
  assert.equal(contagem.abasGravadas.lancamentos, 1, 'uma regravação da aba, não 200');
  assert.equal(contagem.abasGravadas.config, 1);
  assert.equal(planilha.ler('lancamentos').length, 2200);
});

test('limite do sincronizar: lote acima de MAX_OPS (501) é recusado e nada é gravado', () => {
  const { ctx, planilha, contagem, zerarContagem } = criarServidor(planilhaComLancamentos(2000));
  const revAntes = ctx.estado().revisao;
  zerarContagem();
  assert.throws(() => ctx.sincronizar(0, JSON.stringify(Array.from({ length: 501 }, (_, i) => lanc('nova' + i)))), /Muitas operações/);
  assert.equal(contagem.gravacoes, 0);
  assert.deepEqual(contagem.abasGravadas, {});
  assert.equal(planilha.ler('lancamentos').length, 2000);
  assert.equal(ctx.estado().revisao, revAntes);
});

test('caixinha: planilha sem a aba abre sem criá-la; a primeira gravação cria a aba', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  let d = JSON.parse(ctx.carregar());
  assert.deepEqual(d.caixinha, []);
  assert.ok(!planilha.abas.has('caixinha'), 'a aba só nasce na primeira gravação');

  const r = sinc(ctx, 0, [cx('c202611')]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(planilha.abas.get('caixinha').dados[0], cabecalhoCx);
  assert.deepEqual(planilha.ler('caixinha')[0], ['c202611', 2026, 11, 30, 'Sobra de novembro', 100]);

  d = JSON.parse(ctx.carregar());
  assert.deepEqual(d.caixinha, [{ id: 'c202611', ano: 2026, mes: 11, dia: 30, descricao: 'Sobra de novembro', valor: 100 }]);
  assert.equal(d.anos['2026'].lancamentos.length, 3, 'a caixinha não entra em anos');
});

test('caixinha: cria, edita pelo id, apaga e recusa o inválido', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  let r = sinc(ctx, 0, [cx('c202611'), cx('cmanual1', { valor: 40, descricao: 'Guardado' })]);
  assert.equal(r.aplicadas, 2);
  assert.equal(planilha.ler('caixinha').length, 2);

  r = sinc(ctx, 1, [cx('c202611', { valor: 150 })]);
  assert.equal(r.aplicadas, 1);
  assert.equal(planilha.ler('caixinha').filter((x) => x[0] === 'c202611').length, 1, 'o mesmo id atualiza');
  assert.equal(planilha.ler('caixinha').find((x) => x[0] === 'c202611')[5], 150);

  r = sinc(ctx, 2, [cx('cmanual1', { valor: -200 })]);
  assert.equal(r.rejeitadas.length, 1);
  assert.match(r.rejeitadas[0].motivo, /só aceita entrada positiva/);

  const invalidos = [
    cx('z1', { valor: 0 }),
    cx('z2', { valor: 1e9 }),
    cx('z3', { mes: 13 }),
    cx('z4', { mes: 11, dia: 31 }),
    cx('z5', { ano: 1899 }),
    cx('<x>'),
  ];
  r = sinc(ctx, 2, invalidos);
  assert.equal(r.aplicadas, 0);
  assert.equal(r.rejeitadas.length, 6);
  assert.equal(planilha.ler('caixinha').length, 2, 'nada inválido foi gravado');

  r = sinc(ctx, 2, [{ t: 'caixinha-', id: 'cmanual1' }]);
  assert.equal(r.aplicadas, 1);
  assert.equal(planilha.ler('caixinha').length, 1);
});

test('caixinha: apagar recusa se o saldo ficaria negativo', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  sinc(ctx, 0, [catResgate, cx('c202611', { valor: 100 }), cx('cmanual1', { valor: 20, mes: 12, dia: 1 }), cfgResgate, resgate('r1', { mes: 12, dia: 5, valor: 60 })]);
  const r = sinc(ctx, 1, [{ t: 'caixinha-', id: 'c202611' }]);
  assert.equal(r.rejeitadas.length, 1);
  assert.match(r.rejeitadas[0].motivo, /negativo em alguma data/);
  assert.equal(planilha.ler('caixinha').length, 2);
});

test('caixinha: importar v4, v3 e os modos mesclar e substituir', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const base = {
    versao: 4,
    categorias: [{ id: 'mercado', nome: 'Mercado', grupo: 'variavel', ordem: 1 }],
    anos: { 2026: { lancamentos: [], orcamento: {} } },
    caixinha: [
      { id: 'c202611', ano: 2026, mes: 11, dia: 30, descricao: 'Sobra de novembro', valor: 100 },
      { id: 'cmanual1', ano: 2026, mes: 12, dia: 1, descricao: 'Guardado', valor: 40 },
    ],
  };

  let r = sinc(ctx, 0, [{ t: 'importar', dados: base, modo: 'substituir', confirmado: true }]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(r.importacao.caixinha, { aceitos: 2, ignorados: 0 });
  assert.deepEqual(JSON.parse(r.dados).caixinha.map((x) => x.id), ['c202611', 'cmanual1']);

  r = sinc(ctx, 1, [{ t: 'importar', modo: 'mesclar', confirmado: true, dados: {
    ...base,
    caixinha: [
      { id: 'c202611', ano: 2026, mes: 11, dia: 30, descricao: 'Sobra de novembro', valor: 150 },
      { id: 'cmanual2', ano: 2026, mes: 12, dia: 2, descricao: 'Guardado', valor: 20 },
    ],
  } }]);
  const d = JSON.parse(r.dados);
  assert.deepEqual(d.caixinha.map((x) => x.id), ['c202611', 'cmanual1', 'cmanual2']);
  assert.equal(d.caixinha.find((x) => x.id === 'c202611').valor, 150);

  r = sinc(ctx, 2, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: {
    ...base, caixinha: [{ id: 'c202611', ano: 2026, mes: 11, dia: 30, descricao: 'Sobra de novembro', valor: 150 }],
  } }]);
  assert.deepEqual(JSON.parse(r.dados).caixinha.map((x) => x.id), ['c202611']);

  r = sinc(ctx, 3, [{ t: 'importar', modo: 'mesclar', confirmado: true, dados: { versao: 3, categorias: base.categorias, anos: base.anos } }]);
  assert.deepEqual(JSON.parse(r.dados).caixinha.map((x) => x.id), ['c202611'], 'backup antigo sem o campo preserva no mesclar');

  r = sinc(ctx, 4, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: { versao: 3, categorias: base.categorias, anos: base.anos } }]);
  assert.deepEqual(JSON.parse(r.dados).caixinha, [], 'backup antigo sem o campo zera no substituir');

  r = sinc(ctx, 5, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: {
    ...base, caixinha: [{ id: 'cxruim', ano: 2026, mes: 11, dia: 30, descricao: 'x', valor: 0 }],
  } }]);
  assert.equal(r.importacao.caixinha.aceitos, 0);
  assert.equal(r.importacao.caixinha.ignorados, 1);
  assert.ok(r.importacao.motivos.some((t) => /movimento da caixinha cxruim/.test(t)));

  r = sinc(ctx, 6, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: {
    ...base, caixinha: [{ id: 'cxneg', ano: 2026, mes: 11, dia: 30, descricao: 'x', valor: -100 }],
  } }]);
  assert.equal(r.aplicadas, 1);
  assert.equal(r.importacao.caixinha.ignorados, 1);
  assert.ok(r.importacao.motivos.some((t) => /movimento da caixinha cxneg: a caixinha só aceita entrada positiva/.test(t)));
  assert.deepEqual(planilha.ler('caixinha'), [], 'a entrada negativa não foi gravada');
});

const catResgate = { t: 'cat', c: { id: 'resg', nome: 'Resgate Caixinha', grupo: 'renda', ordem: 9 } };
const cfgResgate = { t: 'cfg', k: 'categoriaResgate', v: 'resg' };
const resgate = (id, extra = {}) => lanc(id, { mes: 12, dia: 5, categoriaId: 'resg', descricao: 'Resgate', valor: 50, ...extra });

test('categoriaResgate: só renda existente, volta em carregar e protege a categoria', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  assert.equal(JSON.parse(ctx.carregar()).categoriaResgate, '');
  let r = sinc(ctx, 0, [
    { t: 'cfg', k: 'categoriaResgate', v: 'mercado' },
    { t: 'cfg', k: 'categoriaResgate', v: 'fantasma' },
    catResgate,
    cfgResgate,
  ]);
  assert.deepEqual(r.rejeitadas.map((x) => x.i), [0, 1]);
  assert.match(r.rejeitadas[0].motivo, /categoria do resgate inválida: mercado/);
  assert.equal(JSON.parse(ctx.carregar()).categoriaResgate, 'resg');
  assert.equal(cfgDe(planilha).categoriaResgate, 'resg');

  r = sinc(ctx, r.revisao, [
    { t: 'cat', c: { id: 'resg', nome: 'Resgate Caixinha', grupo: 'variavel', ordem: 9 } },
    { t: 'cat-', id: 'resg' },
  ]);
  assert.equal(r.rejeitadas.length, 2);
  assert.match(r.rejeitadas[0].motivo, /resgate da caixinha precisa ser de renda/);
  assert.match(r.rejeitadas[1].motivo, /resgate da caixinha não pode ser apagada/);

  r = sinc(ctx, r.revisao, [{ t: 'cfg', k: 'categoriaResgate', v: '' }]);
  assert.equal(r.aplicadas, 1);
  assert.equal(JSON.parse(ctx.carregar()).categoriaResgate, '');
  assert.equal(cfgDe(planilha).categoriaResgate, undefined);
});

test('categoriaResgate: orc e rec na categoria são recusados', () => {
  const { ctx } = criarServidor(planilhaV1());
  let r = sinc(ctx, 0, [catResgate, cfgResgate]);
  assert.equal(r.rejeitadas.length, 0);
  r = sinc(ctx, r.revisao, [
    { t: 'orc', ano: 2026, categoriaId: 'resg', mes: 4, valor: 100 },
    { t: 'rec', r: { id: 'rsal2', categoriaId: 'resg', descricao: 'Extra', valor: 10, dia: 5, inicio: 202601, ativa: 1, automatico: 0 } },
    { t: 'orc', ano: 2026, categoriaId: 'salario', mes: 4, valor: 100 },
  ]);
  assert.deepEqual(r.rejeitadas.map((x) => x.i), [0, 1]);
  assert.match(r.rejeitadas[0].motivo, /resgate da caixinha não tem plano/);
  assert.match(r.rejeitadas[1].motivo, /resgate da caixinha não tem recorrência/);
});

test('categoriaResgate: cfg recusa categoria com plano, recorrência ou lançamentos que estourariam o saldo', () => {
  const { ctx } = criarServidor(planilhaV1());
  let r = sinc(ctx, 0, [catResgate, { t: 'orc', ano: 2026, categoriaId: 'resg', mes: 3, valor: 100 }, cfgResgate]);
  assert.deepEqual(r.rejeitadas.map((x) => x.i), [2]);
  assert.match(r.rejeitadas[0].motivo, /não pode ter plano nem recorrência/);
  r = sinc(ctx, r.revisao, [{ t: 'cfg', k: 'categoriaResgate', v: 'salario' }]);
  assert.match(r.rejeitadas[0].motivo, /deixariam o saldo da caixinha negativo/, 'x0003 de 5000 em salário, sem caixinha');
});

test('resgate: lanc na categoria recusa saldo corrido negativo (nova, editada, movida e com id repetido)', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  sinc(ctx, 0, [catResgate, cfgResgate]);
  let rev = ctx.estado().revisao;
  const rg = (id, extra = {}) => resgate(id, { categoriaId: 'resg', ...extra });

  let r = sinc(ctx, rev, [rg('r0')]);
  assert.match(r.rejeitadas[0].motivo, /resgate deixaria o saldo da caixinha negativo em alguma data/, 'sem saldo');

  r = sinc(ctx, r.revisao, [cx('cmanual1', { valor: 100, mes: 12, dia: 10 })]);
  r = sinc(ctx, r.revisao, [rg('r1', { dia: 9 })]);
  assert.match(r.rejeitadas[0].motivo, /negativo em alguma data/, 'resgate antes da entrada');
  r = sinc(ctx, r.revisao, [rg('r1', { dia: 10, valor: 100 }), rg('r2', { dia: 10, valor: 0.01 })]);
  assert.equal(r.aplicadas, 1, 'no mesmo dia o de fora vem antes; o centavo acima do saldo é recusado');
  assert.equal(r.rejeitadas.length, 1);

  r = sinc(ctx, r.revisao, [rg('r1', { dia: 10, valor: 100.01 })]);
  assert.equal(r.rejeitadas.length, 1, 'editar para mais passa do saldo');
  r = sinc(ctx, r.revisao, [rg('r1', { dia: 10, valor: 40 })]);
  assert.equal(r.aplicadas, 1);
  assert.equal(planilha.ler('lancamentos').filter((l) => l[4] === 'resg').length, 1, 'o mesmo id atualiza');

  r = sinc(ctx, r.revisao, [lanc('x0002', { categoriaId: 'resg', valor: 500, mes: 12, dia: 11 })]);
  assert.equal(r.rejeitadas.length, 1, 'mover lançamento comum para a categoria confere o saldo');
  r = sinc(ctx, r.revisao, [rg('r3', { valor: -5, dia: 11 })]);
  assert.match(r.rejeitadas[0].motivo, /precisa ser positivo/);

  r = sinc(ctx, r.revisao, [lanc('r1', { categoriaId: 'mercado', valor: 40 })]);
  assert.equal(r.aplicadas, 1, 'tirar o lançamento da categoria só aumenta o saldo');
  r = sinc(ctx, r.revisao, [rg('r1', { dia: 10, valor: 40 }), { t: 'lanc-', id: 'r1' }]);
  assert.equal(r.aplicadas, 2, 'apagar resgate não é conferido');
  assert.equal(planilha.ler('lancamentos').filter((l) => l[4] === 'resg').length, 0);
});

test('resgate: sobra tem dia 32 e só cobre resgate de mês posterior; caixinha e caixinha- conferem a ordem', () => {
  const { ctx } = criarServidor(planilhaV1());
  sinc(ctx, 0, [catResgate, cfgResgate, cx('c202611', { valor: 100 })]);
  const rg = (id, extra = {}) => resgate(id, { categoriaId: 'resg', ...extra });
  let r = sinc(ctx, ctx.estado().revisao, [rg('rn', { mes: 11, dia: 30, valor: 10 })]);
  assert.equal(r.rejeitadas.length, 1, 'resgate no mês da sobra vem antes dela (dia 32)');
  r = sinc(ctx, r.revisao, [rg('rd', { mes: 12, dia: 1, valor: 100 })]);
  assert.equal(r.aplicadas, 1);

  r = sinc(ctx, r.revisao, [cx('c202611', { valor: 99.99 })]);
  assert.match(r.rejeitadas[0].motivo, /saldo da caixinha não pode ficar negativo em nenhuma data/, 'editar entrada para menos');
  r = sinc(ctx, r.revisao, [cx('c202611', { mes: 12, dia: 1 })]);
  assert.equal(r.rejeitadas.length, 0, 'a data de uma sobra não conta na ordem: o id cAAAAMM fixa o mês de origem');
  r = sinc(ctx, r.revisao, [cx('cmanual1', { valor: 5, mes: 12, dia: 1 })]);
  assert.equal(r.aplicadas, 1, 'entrada nova passa');
  r = sinc(ctx, r.revisao, [{ t: 'caixinha-', id: 'c202611' }, { t: 'caixinha-', id: 'cmanual1' }]);
  assert.equal(r.rejeitadas.length, 1, 'caixinha- que deixe negativo é recusado');
  assert.match(r.rejeitadas[0].motivo, /apagar deixaria o saldo da caixinha negativo em alguma data/);
});

test('importar: restaura categoriaResgate e recusa saldo corrido negativo e resgate negativo', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const base = {
    versao: 4,
    categorias: [{ id: 'salario', nome: 'Salário', grupo: 'renda', ordem: 1 }, { id: 'mercado', nome: 'Mercado', grupo: 'variavel', ordem: 2 }],
    caixinha: [{ id: 'c202611', ano: 2026, mes: 11, dia: 30, descricao: 'Sobra', valor: 100 }],
    config: { categoriaResgate: 'salario' },
  };
  const anos = (lancamentos, orcamento = {}) => ({ 2026: { lancamentos, orcamento } });
  const rg = (id, valor, mes = 12, dia = 1) => ({ id, mes, dia, categoriaId: 'salario', descricao: 'Resgate', valor });

  let r = sinc(ctx, 0, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: { ...base, anos: anos([rg('r1', 100)]) } }]);
  assert.equal(r.aplicadas, 1);
  assert.equal(JSON.parse(r.dados).categoriaResgate, 'salario');
  assert.equal(cfgDe(planilha).categoriaResgate, 'salario');

  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: { ...base, anos: anos([rg('r1', 100.01)]) } }]);
  assert.match(r.rejeitadas[0].motivo, /caixinha do backup deixaria o saldo negativo em alguma data/);
  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: { ...base, anos: anos([rg('r1', 50, 11, 30)]) } }]);
  assert.match(r.rejeitadas[0].motivo, /negativo em alguma data/, 'resgate antes da sobra');
  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: { ...base, anos: anos([rg('r1', -10)]) } }]);
  assert.match(r.rejeitadas[0].motivo, /resgate da caixinha com valor negativo/);

  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'mesclar', confirmado: true, dados: { ...base, anos: anos([rg('r2', 0.01, 12, 1)]) } }]);
  assert.match(r.rejeitadas[0].motivo, /negativo em alguma data/, 'mesclar soma ao que já existe');

  r = sinc(ctx, r.revisao, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: { ...base, anos: anos([], { salario: { 3: 100 } }), recorrencias: [{ id: 'rsal', categoriaId: 'salario', descricao: 'x', valor: 1, dia: 1, inicio: 202601, ativa: 1, automatico: 0 }] } }]);
  assert.equal(r.aplicadas, 1);
  assert.equal(r.importacao.planos.ignorados, 1);
  assert.equal(r.importacao.recorrencias.ignoradas, 1);
  assert.ok(r.importacao.motivos.some((t) => /resgate da caixinha não tem plano/.test(t)));

  const outro = criarServidor(planilhaV1());
  r = sinc(outro.ctx, 0, [{ t: 'importar', modo: 'substituir', confirmado: true, dados: { ...base, config: { categoriaResgate: 'mercado' }, anos: anos([]) } }]);
  assert.equal(JSON.parse(r.dados).categoriaResgate, '', 'categoria que não é de renda não vira resgate');
});

const cx = (id, extra = {}) => ({
  t: 'caixinha',
  e: { id, ano: 2026, mes: 11, dia: 30, descricao: 'Sobra de novembro', valor: 100, ...extra },
});
const cabecalhoCx = ['id', 'ano', 'mes', 'dia', 'descricao', 'valor'];

function planilhaComGuardar() {
  const p = planilhaV1();
  p.categorias.push(['guardar', 'Guardar', 'fixo', 0]);
  p.config.push(['categoriaGuardar', 'guardar']);
  return p;
}
const guardado = (id, extra = {}) => ({ t: 'lanc', l: { id, ano: 2026, mes: 2, dia: 3, categoriaId: 'guardar', descricao: '', valor: 100, ...extra } });

test('guardado da meta: novo lançamento cria o vínculo na caixinha; editar e apagar acompanham', () => {
  const { ctx, planilha } = criarServidor(planilhaComGuardar());
  let r = sinc(ctx, 0, [guardado('lg1')]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(planilha.ler('caixinha'), [['glg1', 2026, 2, 3, 'Guardado da meta', 100]]);
  r = sinc(ctx, r.revisao, [guardado('lg1', { dia: 4, descricao: 'Viagem', valor: 150 })]);
  assert.deepEqual(planilha.ler('caixinha')[0], ['glg1', 2026, 2, 4, 'Viagem', 150]);
  r = sinc(ctx, r.revisao, [{ t: 'lanc-', id: 'lg1' }]);
  assert.deepEqual(planilha.ler('caixinha'), []);
});

test('guardado da meta: lançamento antigo não ganha vínculo; novo ganha', () => {
  const abas = planilhaComGuardar();
  abas.lancamentos.push(['antigo', 2026, 1, 5, 'guardar', 'Antigo', 50]);
  const { ctx, planilha } = criarServidor(abas);
  let r = sinc(ctx, 0, [guardado('antigo', { mes: 1, dia: 6, descricao: 'Antigo', valor: 60 })]);
  assert.ok(!planilha.abas.has('caixinha'), 'editar antigo não cria vínculo');
  r = sinc(ctx, r.revisao, [guardado('novo', { mes: 1, dia: 7, valor: 70 })]);
  assert.deepEqual(planilha.ler('caixinha').map((l) => l[0]), ['gnovo']);
});

test('guardado da meta: negativo é recusado; id g não é editável nem apagável pela caixinha', () => {
  const { ctx, planilha } = criarServidor(planilhaComGuardar());
  let r = sinc(ctx, 0, [guardado('neg', { valor: -100 })]);
  assert.equal(r.rejeitadas.length, 1);
  assert.match(r.rejeitadas[0].motivo, /não aceita valor negativo/);
  assert.ok(!planilha.abas.has('caixinha'));
  r = sinc(ctx, 0, [guardado('lg1')]);
  r = sinc(ctx, r.revisao, [guardado('lg1', { valor: -100 })]);
  assert.match(r.rejeitadas[0].motivo, /não aceita valor negativo/);
  assert.equal(planilha.ler('caixinha')[0][5], 100);
  r = sinc(ctx, r.revisao, [{ t: 'caixinha', e: { id: 'glg1', ano: 2026, mes: 2, dia: 3, descricao: 'x', valor: 200 } }]);
  assert.match(r.rejeitadas[0].motivo, /não pode ser editado na caixinha/);
  r = sinc(ctx, r.revisao, [{ t: 'caixinha-', id: 'glg1' }]);
  assert.match(r.rejeitadas[0].motivo, /não pode ser apagado na caixinha/);
  assert.equal(planilha.ler('caixinha')[0][5], 100);
});

test('guardado da meta: apagar ou reduzir depois de resgate que usou o dinheiro é recusado', () => {
  const { ctx, planilha } = criarServidor(planilhaComGuardar());
  let r = sinc(ctx, 0, [catResgate, cfgResgate, guardado('lg1')]);
  assert.equal(r.aplicadas, 3);
  r = sinc(ctx, r.revisao, [{ t: 'lanc', l: { id: 'r1', ano: 2026, mes: 2, dia: 10, categoriaId: 'resg', descricao: '', valor: 80 } }]);
  assert.equal(r.aplicadas, 1);
  const antes = JSON.stringify(planilha.ler('caixinha'));
  r = sinc(ctx, r.revisao, [{ t: 'lanc-', id: 'lg1' }]);
  assert.match(r.rejeitadas[0].motivo, /não tem saldo para essa alteração/);
  assert.equal(JSON.stringify(planilha.ler('caixinha')), antes);
  assert.ok(planilha.ler('lancamentos').some((l) => l[0] === 'lg1'));
  r = sinc(ctx, r.revisao, [guardado('lg1', { valor: 50 })]);
  assert.match(r.rejeitadas[0].motivo, /não tem saldo para essa alteração/);
  assert.equal(planilha.ler('caixinha')[0][5], 100);
});

test('guardado da meta: importar backup com vínculo g preserva a entrada', () => {
  const { ctx, planilha } = criarServidor(planilhaComGuardar());
  const dados = {
    versao: 4,
    categorias: [{ id: 'guardar', nome: 'Guardar', grupo: 'fixo', ordem: 0 }],
    anos: { 2026: { lancamentos: [{ id: 'lg1', mes: 2, dia: 3, categoriaId: 'guardar', descricao: '', valor: 100 }], orcamento: {} } },
    caixinha: [{ id: 'glg1', ano: 2026, mes: 2, dia: 3, descricao: 'Guardado da meta', valor: 100 }],
    config: { categoriaGuardar: 'guardar' },
  };
  const r = sinc(ctx, 0, [{ t: 'importar', modo: 'substituir', confirmado: true, dados }]);
  assert.equal(r.aplicadas, 1);
  assert.deepEqual(planilha.ler('caixinha'), [['glg1', 2026, 2, 3, 'Guardado da meta', 100]]);
});

// Mesmos casos de testes/dominio.test.mjs.
const casosSaldoCorrido = [
  ['sobra com ano/mes diferentes do id, resgate antes da origem', [{ id: 'c202610', ano: 2026, mes: 3, dia: 28, valor: 4700 }], [{ id: 'r', ano: 2026, mes: 5, dia: 1, valor: 100 }], false],
  ['sobra com ano/mes diferentes do id, resgate depois da origem', [{ id: 'c202610', ano: 2026, mes: 3, dia: 28, valor: 4700 }], [{ id: 'r', ano: 2026, mes: 11, dia: 1, valor: 4700 }], true],
  ['sobra de ano diferente do id, resgate antes da origem', [{ id: 'c202610', ano: 2025, mes: 10, dia: 31, valor: 100 }], [{ id: 'r', ano: 2026, mes: 1, dia: 1, valor: 100 }], false],
  ['sobra de ano diferente do id, resgate depois da origem', [{ id: 'c202610', ano: 2025, mes: 10, dia: 31, valor: 100 }], [{ id: 'r', ano: 2026, mes: 11, dia: 1, valor: 100 }], true],
  ['resgate no último dia do mês da sobra', [{ id: 'c202610', ano: 2026, mes: 10, dia: 31, valor: 4700 }], [{ id: 'r', ano: 2026, mes: 10, dia: 31, valor: 100 }], false],
  ['resgate antes da sobra', [{ id: 'c202610', ano: 2026, mes: 10, dia: 31, valor: 4700 }], [{ id: 'r', ano: 2026, mes: 3, dia: 10, valor: 100 }], false],
  ['resgate no mesmo dia de entrada de fora', [{ id: 'f', ano: 2026, mes: 3, dia: 10, valor: 100 }], [{ id: 'r', ano: 2026, mes: 3, dia: 10, valor: 100 }], true],
  ['resgate um dia antes de entrada de fora', [{ id: 'f', ano: 2026, mes: 3, dia: 10, valor: 100 }], [{ id: 'r', ano: 2026, mes: 3, dia: 9, valor: 100 }], false],
  ['entrada de fora sem dia, resgate no dia 1', [{ id: 'f', ano: 2026, mes: 3, dia: '', valor: 100 }], [{ id: 'r', ano: 2026, mes: 3, dia: 1, valor: 100 }], true],
  ['entrada de fora no dia 5, resgate sem dia', [{ id: 'f', ano: 2026, mes: 3, dia: 5, valor: 100 }], [{ id: 'r', ano: 2026, mes: 3, dia: '', valor: 100 }], false],
  ['entrada e resgate sem dia', [{ id: 'f', ano: 2026, mes: 3, dia: '', valor: 100 }], [{ id: 'r', ano: 2026, mes: 3, dia: '', valor: 100 }], true],
  ['dois resgates estouram o saldo', [{ id: 'c202610', ano: 2026, mes: 10, dia: 31, valor: 4700 }], [{ id: 'r1', ano: 2026, mes: 11, dia: 1, valor: 2000 }, { id: 'r2', ano: 2026, mes: 12, dia: 1, valor: 2800 }], false],
  ['vazio', [], [], true],
];

/** O saldoCorridoOk do cliente (src/Dominio.html, trecho <dominio>), num contexto isolado. */
function dominioDoCliente() {
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const fonte = fs.readFileSync(path.join(raiz, 'src', 'Dominio.html'), 'utf8');
  const ini = fonte.indexOf('/* <dominio>'); const fim = fonte.indexOf('/* </dominio> */');
  assert.ok(ini > 0 && fim > ini);
  return vm.runInNewContext(`${fonte.slice(ini, fim)}\n;({ saldoCorridoOk, saldoCaixinhaAceita, menorSaldoCaixinha, alocarResgates, folgaCaixinha })`, { TextDecoder });
}

test('saldoCorridoOk_ (servidor) e saldoCorridoOk (cliente) dão o mesmo veredito', () => {
  const { ctx } = criarServidor(planilhaV1());
  const cliente = dominioDoCliente();
  for (const [nome, entradas, resgates, esperado] of casosSaldoCorrido) {
    assert.equal(ctx.saldoCorridoOk_(entradas, resgates), esperado, `servidor: ${nome}`);
    assert.equal(cliente.saldoCorridoOk(entradas, resgates), esperado, `cliente: ${nome}`);
  }
});

// ---------- Cópia de segurança antes de ler (3.9.0) ----------
const dataDeHoje = () => { const d = new Date(); const dois = (n) => String(n).padStart(2, '0'); return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}`; };
const VERSAO_ATUAL = JSON.parse(fs.readFileSync(path.join(RAIZ_SRC, '..', 'package.json'), 'utf8')).version;

test('cópia: planilha vazia é instalação nova, sem cópia, e registra a chave sem copiar de novo', () => {
  const { ctx, planilha } = criarServidor();
  const d = JSON.parse(ctx.carregar());
  assert.equal(d.copiaAgora, undefined);
  assert.equal(d.somenteLeitura, undefined);
  assert.equal(planilha.copias.length, 0);
  assert.equal(cfgDe(planilha)[`copia:${VERSAO_ATUAL}`], 'nova');
  ctx.carregar();
  assert.equal(planilha.copias.length, 0);
});

test('cópia: planilha com dados e sem as abas do Finanças é recusada sem gravar nada', () => {
  const alheia = { Vendas: [['produto', 'qtd'], ['caneta', 3]] };
  const { ctx, planilha } = criarServidor(alheia);
  const antes = JSON.stringify([...planilha.abas.entries()]);
  assert.throws(() => ctx.carregar(), /não parece ser do Finanças/);
  assert.throws(() => ctx.estado(), /não parece ser do Finanças/);
  assert.throws(() => ctx.sincronizar(0, '[]'), /não parece ser do Finanças/);
  assert.equal(planilha.copias.length, 0);
  assert.equal(JSON.stringify([...planilha.abas.entries()]), antes, 'nenhuma aba criada nem alterada');
});

test('cópia: planilha do Finanças é copiada antes de qualquer aba nova, com o nome e a chave certos', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  assert.ok(!planilha.abas.has('recorrencias'));
  const d = JSON.parse(ctx.carregar());
  assert.equal(d.copiaAgora, true);
  assert.equal(planilha.copias.length, 1);
  const c = planilha.copias[0];
  assert.equal(c.nome, `Finanças — cópia antes da ${VERSAO_ATUAL} (${dataDeHoje()})`);
  assert.ok(!c.abas.some(([n]) => n === 'recorrencias'), 'a cópia saiu antes de o aba_ criar abas');
  assert.ok(!c.abas.find(([n]) => n === 'config')[1].some((l) => String(l[0]).startsWith('copia:')), 'a cópia não leva a própria chave');
  assert.equal(cfgDe(planilha)[`copia:${VERSAO_ATUAL}`], c.id);
  assert.equal(planilha.travas.length, 1);
  assert.ok(planilha.travas.every((t) => !t.presa), 'a trava do documento foi solta');
});

test('cópia: versão já copiada não copia de novo, em carregar, estado e sincronizar', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  ctx.carregar();
  planilha.cache.avancoMs = 11 * 60 * 1000; // a marca de cópia recente já venceu
  const d = JSON.parse(ctx.carregar());
  assert.equal(d.copiaAgora, undefined);
  assert.equal(ctx.estado().revisao, 0);
  assert.equal(ctx.estado().somenteLeitura, undefined);
  sinc(ctx, 0, [lanc('x9')]);
  assert.equal(planilha.copias.length, 1);
  assert.equal(planilha.travas.length, 1, 'o caminho comum nem pega a trava');
  assert.ok(cfgDe(planilha)[`copia:${VERSAO_ATUAL}`], 'a chave sobrevive a uma gravação da config');
});

test('cópia: outra versão faz a sua própria cópia', () => {
  const abas = planilhaV1();
  abas.config.push(['copia:3.8.2', 'id-antigo']);
  const { ctx, planilha } = criarServidor(abas);
  ctx.carregar();
  assert.equal(planilha.copias.length, 1);
});

test('cópia: falha abre só para ver, sem criar aba nem gravar, e Tentar de novo copia', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  planilha.falhas.copia = 'Drive cheio';
  const d = JSON.parse(ctx.carregar());
  assert.match(d.somenteLeitura, /cópia de segurança.*Drive cheio/);
  assert.equal(d.copiaAgora, undefined);
  assert.equal(d.anos['2026'].lancamentos.length, 3, 'lê os dados');
  assert.ok(!planilha.abas.has('recorrencias') && !planilha.abas.has('caixinha'), 'não cria aba');
  assert.ok(!cfgDe(planilha)[`copia:${VERSAO_ATUAL}`], 'sem chave, a próxima abertura tenta de novo');
  assert.match(ctx.estado().somenteLeitura, /Drive cheio|ainda não/);
  assert.throws(() => ctx.sincronizar(0, JSON.stringify([lanc('x9')])), /cópia de segurança/);
  assert.equal(planilha.ler('lancamentos').length, 3, 'nada gravado');
  assert.ok(planilha.travas.every((t) => !t.presa));
  planilha.falhas.copia = null;
  const d2 = JSON.parse(ctx.carregar());
  assert.equal(d2.somenteLeitura, undefined);
  assert.equal(d2.copiaAgora, true);
  assert.equal(planilha.copias.length, 1);
  assert.equal(sinc(ctx, 0, [lanc('x9')]).aplicadas, 1);
});

test('cópia: estado não copia; avisa que falta e carregar faz a cópia', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const e = ctx.estado();
  assert.ok(e.somenteLeitura);
  assert.equal(planilha.copias.length, 0);
  assert.ok(!planilha.abas.has('recorrencias'));
  ctx.carregar();
  assert.equal(ctx.estado().somenteLeitura, undefined);
});

test('cópia: trava do documento que não sai vira só leitura, sem copiar', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  planilha.falhas.trava = 'Tempo esgotado';
  const d = JSON.parse(ctx.carregar());
  assert.match(d.somenteLeitura, /Outra janela/);
  assert.equal(planilha.copias.length, 0);
  planilha.falhas.trava = null;
  assert.equal(JSON.parse(ctx.carregar()).copiaAgora, true);
});

test('cópia: quem espera a trava e acha a cópia já feita por outra janela não copia de novo', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const original = ctx.LockService.getDocumentLock;
  ctx.LockService.getDocumentLock = () => {
    const t = original();
    const espera = t.waitLock;
    t.waitLock = () => { espera(); planilha.abas.get('config').dados.push([`copia:${VERSAO_ATUAL}`, 'de-outra-janela']); };
    return t;
  };
  const d = JSON.parse(ctx.carregar());
  assert.equal(planilha.copias.length, 0);
  assert.equal(d.copiaAgora, undefined);
});

test('cópia: a segunda carregar em até 10 minutos devolve copiaAgora e não copia de novo (resposta da primeira perdida)', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  ctx.carregar(); // a resposta se perde: a página recarregou durante a cópia
  const item = planilha.cache.itens.get(`copiaRecente:${VERSAO_ATUAL}`);
  assert.ok(item, 'a cópia marcou o cache do script');
  assert.equal(Math.round((item.ate - Date.now()) / 1000 / 60), 10, 'a marca vale 10 minutos');
  const d = JSON.parse(ctx.carregar());
  assert.equal(d.copiaAgora, true);
  assert.equal(d.somenteLeitura, undefined);
  assert.equal(planilha.copias.length, 1, 'uma cópia só');
  assert.equal(JSON.parse(ctx.carregar()).copiaAgora, true, 'vale até a marca vencer');
  assert.equal(planilha.travas.length, 1, 'a segunda nem pega a trava');
});

test('cópia: a marca de cópia recente vence em 10 minutos e a marca de outra versão não vale', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  ctx.carregar();
  planilha.cache.avancoMs = 9 * 60 * 1000;
  assert.equal(JSON.parse(ctx.carregar()).copiaAgora, true, 'aos 9 minutos ainda vale');
  planilha.cache.avancoMs = 10 * 60 * 1000 + 1000;
  assert.equal(JSON.parse(ctx.carregar()).copiaAgora, undefined, 'passados os 10 minutos, não');
  planilha.cache.itens.set('copiaRecente:0.0.1', { valor: '1', ate: Date.now() + 600000 });
  planilha.cache.itens.delete(`copiaRecente:${VERSAO_ATUAL}`);
  assert.equal(JSON.parse(ctx.carregar()).copiaAgora, undefined, 'marca de outra versão não conta');
  assert.equal(planilha.copias.length, 1);
});

test('cópia: planilha vazia (instalação nova) não marca nem devolve copiaAgora em nenhuma carregar', () => {
  const { ctx, planilha } = criarServidor();
  assert.equal(JSON.parse(ctx.carregar()).copiaAgora, undefined);
  assert.equal(JSON.parse(ctx.carregar()).copiaAgora, undefined);
  assert.equal(planilha.cache.itens.size, 0);
  assert.equal(planilha.copias.length, 0);
});

test('cópia: a que falhou (modo leitura) não marca nem devolve copiaAgora, mesmo com marca de uma cópia anterior', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  planilha.falhas.copia = 'Drive cheio';
  assert.equal(JSON.parse(ctx.carregar()).copiaAgora, undefined);
  assert.equal(planilha.cache.itens.size, 0);
  planilha.cache.itens.set(`copiaRecente:${VERSAO_ATUAL}`, { valor: '1', ate: Date.now() + 600000 });
  const d = JSON.parse(ctx.carregar());
  assert.ok(d.somenteLeitura);
  assert.equal(d.copiaAgora, undefined, 'em modo leitura o cartão não sai');
});

test('cópia: cache do script com erro não derruba a abertura; só o cartão deixa de sair', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  planilha.falhas.cache = 'Cache indisponível';
  const d = JSON.parse(ctx.carregar());
  assert.equal(d.somenteLeitura, undefined);
  assert.equal(d.copiaAgora, true, 'quem copiou agora ainda recebe o aviso');
  assert.equal(planilha.copias.length, 1);
  assert.equal(JSON.parse(ctx.carregar()).copiaAgora, undefined);
  assert.equal(cfgDe(planilha)[`copia:${VERSAO_ATUAL}`], planilha.copias[0].id);
});

test('cópia: grava a chave na planilha (flush) antes de soltar a trava do documento', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  ctx.carregar();
  assert.deepEqual(planilha.eventos, ['flush', 'solta']);
});

test('cópia: o onEdit não copia nem exige a chave', () => {
  const { ctx, planilha } = criarServidor(planilhaV1());
  const range = { getSheet: () => ({ getName: () => 'lancamentos' }) };
  ctx.onEdit({ range });
  assert.equal(planilha.copias.length, 0);
  assert.equal(Number(cfgDe(planilha).revisao), 1);
});

// ---------- Tolerância ao que o app antigo (2.x) deixa ----------
test('2.x: categoria apagada que segue em categoriaGuardar, categoriaSobra e recorrência some da visão sem mexer na planilha', () => {
  const abas = planilhaV1();
  abas.config.push(['categoriaGuardar', 'sumiu'], ['categoriaSobra', 'sumiu2'], ['categoriaResgate', 'sumiu3'], ['pular:2026-03:r1', '1'], ['pular:2026-03:r2', '1']);
  abas.recorrencias = [
    ['id', 'categoriaId', 'descricao', 'valor', 'dia', 'inicio', 'fim', 'ativa', 'automatico'],
    ['r1', 'sumiu', 'Academia', 90, 5, 202601, '', 1, 0],
    ['r2', 'mercado', 'Feira', 40, 6, 202601, '', 1, 0],
  ];
  const { ctx, planilha } = criarServidor(abas);
  const d = JSON.parse(ctx.carregar());
  assert.equal(d.categoriaGuardar, '');
  assert.equal(d.categoriaSobra, '');
  assert.equal(d.categoriaResgate, '');
  assert.deepEqual(d.recorrencias.map((r) => r.id), ['r2']);
  assert.deepEqual(Object.keys(d.marcas), ['pular:2026-03:r2']);
  assert.equal(planilha.ler('recorrencias').length, 2, 'a planilha segue como estava');
  assert.equal(cfgDe(planilha).categoriaGuardar, 'sumiu');
  assert.equal(sinc(ctx, 0, [{ t: 'cfg', k: 'categoriaGuardar', v: 'mercado' }]).aplicadas, 1, 'o app consegue fixar outra categoria no lugar');
  assert.equal(JSON.parse(ctx.carregar()).categoriaGuardar, 'mercado');
});

test('2.x: resgate negativo na categoria de resgate não trava a caixinha nem o fechamento', () => {
  const abas = planilhaV1();
  abas.categorias.push(['resg', 'Resgate Caixinha', 'renda', 9]);
  abas.config.push(['categoriaResgate', 'resg']);
  abas.lancamentos.push(['xr1', 2026, 12, 5, 'resg', 'Resgate', -80]);
  const { ctx, planilha } = criarServidor(abas);
  const d = JSON.parse(ctx.carregar());
  assert.equal(d.categoriaResgate, 'resg');
  assert.equal(d.anos['2026'].lancamentos.find((l) => l.id === 'xr1').valor, -80);
  const r = sinc(ctx, 0, [cx('c202611', { valor: 100 })]);
  assert.equal(r.rejeitadas.length, 0, 'a sobra do fechamento entra');
  assert.equal(planilha.ler('caixinha').length, 1);
  assert.equal(sinc(ctx, r.revisao, [{ t: 'caixinha-', id: 'c202611' }]).rejeitadas.length, 0);
  const r2 = sinc(ctx, 2, [resgate('rnovo', { valor: -5 })]);
  assert.match(r2.rejeitadas[0].motivo, /positivo/, 'o resgate novo segue exigindo valor positivo');
});

test('2.x: saldo da caixinha já negativo aceita o que melhora ou mantém e recusa o que piora', () => {
  const abas = planilhaV1();
  abas.categorias.push(['resg', 'Resgate Caixinha', 'renda', 9]);
  abas.config.push(['categoriaResgate', 'resg']);
  abas.lancamentos.push(['xr1', 2026, 12, 5, 'resg', 'Resgate', 300]);
  abas.caixinha = [['id', 'ano', 'mes', 'dia', 'descricao', 'valor'], ['cmanual1', 2026, 11, 1, 'Fora', 100]];
  const { ctx, planilha } = criarServidor(abas);
  assert.equal(ctx.saldoCorridoOk_([{ id: 'cmanual1', ano: 2026, mes: 11, dia: 1, valor: 100 }], [{ id: 'xr1', ano: 2026, mes: 12, dia: 5, valor: 300 }]), false);
  let r = sinc(ctx, 0, [cx('c202610', { mes: 10, valor: 50 })]);
  assert.equal(r.rejeitadas.length, 0, 'entrar dinheiro melhora o saldo');
  r = sinc(ctx, r.revisao, [cx('c202610', { mes: 10, valor: 60 })]);
  assert.equal(r.rejeitadas.length, 0, 'aumentar a entrada melhora');
  r = sinc(ctx, r.revisao, [{ t: 'caixinha-', id: 'c202610' }]);
  assert.equal(r.rejeitadas.length, 1, 'apagar a entrada piora');
  r = sinc(ctx, r.revisao, [cx('cmanual1', { mes: 11, dia: 1, valor: 40 })]);
  assert.equal(r.rejeitadas.length, 1, 'reduzir a entrada piora');
  assert.equal(planilha.ler('caixinha').length, 2);
  r = sinc(ctx, r.revisao, [resgate('xr1', { valor: 120 })]);
  assert.equal(r.rejeitadas.length, 0, 'reduzir o resgate melhora');
  r = sinc(ctx, r.revisao, [resgate('xr1', { valor: 500 })]);
  assert.equal(r.rejeitadas.length, 1, 'aumentar o resgate piora');
});

test('2.x: o cliente tolera igual ao servidor (resgate não positivo, saldo já negativo)', () => {
  const cliente = dominioDoCliente();
  const ent = [{ id: 'cmanual1', ano: 2026, mes: 11, dia: 1, valor: 100 }];
  const resg = [{ id: 'xr1', ano: 2026, mes: 12, dia: 5, valor: 300 }];
  assert.equal(cliente.saldoCorridoOk(ent, resg), false);
  assert.equal(cliente.saldoCaixinhaAceita(ent, ent.concat({ id: 'f2', ano: 2026, mes: 11, dia: 2, valor: 10 }), resg), true);
  assert.equal(cliente.saldoCaixinhaAceita(ent, [{ ...ent[0], valor: 40 }], resg), false);
  assert.equal(cliente.menorSaldoCaixinha(ent, [{ id: 'n', ano: 2026, mes: 12, dia: 1, valor: -80 }]), 0, 'resgate negativo é ignorado');
  const aloc = cliente.alocarResgates(ent, [{ id: 'n', ano: 2026, mes: 12, dia: 1, valor: -80 }]);
  assert.deepEqual({ ...aloc.get('n') }, { sobra: 0, guardado: 0, extra: -80 });
});
