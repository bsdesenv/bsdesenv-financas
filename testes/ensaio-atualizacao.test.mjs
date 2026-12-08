// Ensaio de atualização: instala e atualiza um projeto como o instalador faz de verdade e abre o
// app a partir do que ficou gravado no projeto, nunca de src/. Os outros testes leem src/ direto,
// e por isso nenhum deles viu a 3.8.0 sair sem o FolhaCaixinha: o instalador só grava o que o
// versao.json lista, e quem atualizou ficou com o app fora do ar.
//
//   npm test                                                   confere a árvore de trabalho
//   ENSAIO_REF=<commit> node --test testes/ensaio-atualizacao.test.mjs
//                                                              confere um commit (portão de publicação)
//
// Cada cenário roda com o instalador do repositório e com o publicado no Google
// (instalador/publicado.json), porque é o publicado que os usuários abrem.
// As versões anteriores vêm das tags vX.Y.Z: sem elas o ensaio reprova (rode git fetch --tags).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { RAIZ } from './gerar-versao.mjs';
import { criarAmbiente, plano, sha256 } from './instalador-mock.mjs';
import { criarServidor, abasDoBackup } from './gas-mock.mjs';

const REF = process.env.ENSAIO_REF || null;
const ANTERIORES_MAX = 5;
const ID = 'PROJETO_DO_ENSAIO_000000';
const IMPL = 'IMPLANTACAO_DO_ENSAIO_00';
const EXTRA = { name: 'MeuArquivo', type: 'HTML', source: '<p>arquivo da pessoa</p>\n' };

const git = (...args) => execFileSync('git', args, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
const lerEm = (ref, caminho) => (ref ? git('show', `${ref}:${caminho}`) : fs.readFileSync(path.join(RAIZ, caminho), 'utf8'));
const existeEm = (ref, caminho) => { try { git('cat-file', '-e', `${ref}:${caminho}`); return true; } catch { return false; } };
const comparar = (a, b) => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

/** O que o canal publica numa ref: o versao.json e o texto de cada arquivo listado nele. */
function versaoEm(ref) {
  const manifesto = JSON.parse(lerEm(ref, 'versao.json'));
  const arquivos = Object.fromEntries(manifesto.arquivos.map((a) => [a.caminho, lerEm(ref, a.caminho)]));
  return { manifesto, arquivos };
}

const NOVA = versaoEm(REF);
const V = NOVA.manifesto.versao;
const SRC = (REF ? git('ls-tree', '--name-only', `${REF}:src`).split('\n') : fs.readdirSync(path.join(RAIZ, 'src'))).filter(Boolean);
const ANTERIORES = git('tag', '--list', 'v*').split('\n')
  .filter((t) => /^v\d+\.\d+\.\d+$/.test(t) && comparar(t.slice(1), V) < 0)
  .sort((a, b) => comparar(b.slice(1), a.slice(1)))
  .filter((t) => existeEm(t, 'versao.json'))
  .slice(0, ANTERIORES_MAX)
  .map((tag) => ({ tag, ...versaoEm(tag) }));

const PUBLICADO = JSON.parse(lerEm(REF, 'instalador/publicado.json'));
// O caminho A ("Já uso o Finanças") só existe no instalador que tem conferirPlanilha: o publicado
// que ainda não o tem passa só pelos cenários do caminho B.
// O mesmo vale para o caminho B protegido (marca em qualquer arquivo, código repetido removido, nome repetido
// recusado): as variantes do projeto feito à mão só passam pelo instalador que já o tem.
const comInstalador = (nome, codigo) => ({ nome, codigo, caminhoA: /function conferirPlanilha\(/.test(codigo), caminhoBProtegido: /function planejarTroca_\(/.test(codigo) });
const INSTALADORES = [comInstalador('instalador do repositório', lerEm(REF, 'instalador/Codigo.gs'))];
const codigoPublicado = lerEm(PUBLICADO.ref, 'instalador/Codigo.gs');
if (codigoPublicado !== INSTALADORES[0].codigo) INSTALADORES.push(comInstalador(`instalador publicado (${PUBLICADO.ref})`, codigoPublicado));

/** Os arquivos como o instalador os grava a partir de uma versão publicada. */
const arquivosDoProjeto = (v) => v.manifesto.arquivos.map((a) => ({ name: a.nome, type: a.tipo, source: v.arquivos[a.caminho] }));

function instalarDoZero(versao, codigoInstalador) {
  const env = criarAmbiente({ codigoInstalador });
  env.publicar(versao.manifesto.ref, versao, true);
  plano(env.ctx.instalar({ nome: 'Finanças' }));
  const projetos = Object.values(env.projetos);
  assert.equal(projetos.length, 1, 'a instalação deveria criar um projeto');
  return projetos[0].files;
}

/** Um projeto já instalado (com os arquivos dados) e o canal publicando `nova`. */
function projetoInstalado(arquivos, nova, codigoInstalador) {
  const env = criarAmbiente({ codigoInstalador });
  env.projeto(ID, {
    arquivos,
    implantacoes: [
      { deploymentId: 'HEAD', deploymentConfig: { scriptId: ID }, entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url: 'https://script.google.com/macros/s/dev/dev' } }] },
      { deploymentId: IMPL, deploymentConfig: { scriptId: ID, versionNumber: 1 }, entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url: 'https://script.google.com/macros/s/APP/exec' } }] },
    ],
  });
  env.publicar(nova.manifesto.ref, nova, true);
  return env;
}

function atualizarDe(anterior, nova, codigoInstalador) {
  const env = projetoInstalado([...arquivosDoProjeto(anterior), { ...EXTRA }], nova, codigoInstalador);
  const r = plano(env.ctx.atualizar(ID, IMPL, nova.manifesto.versao));
  assert.equal(r.versaoNova, nova.manifesto.versao);
  return env.projetos[ID].files;
}

/** Abre o app só com os arquivos do projeto: o doGet monta a página e cada chamar('x') existe no servidor. */
function servidorDe(files, { abas = {}, planilha } = {}) {
  const codigo = files.filter((f) => f.type === 'SERVER_JS').map((f) => f.source).join('\n');
  const html = Object.fromEntries(files.filter((f) => f.type === 'HTML').map((f) => [f.name, f.source]));
  return criarServidor(abas, { codigo, html, planilha });
}

function abrirApp(files, opcoes) {
  const s = servidorDe(files, opcoes);
  const pagina = s.ctx.doGet().getContent();
  if (pagina.includes('data-recuperacao')) {
    // A página de recuperação não é o app abrindo: reprova com o erro de origem.
    const erro = (/<pre>([\s\S]*?)<\/pre>/.exec(pagina) || [])[1] || '(sem detalhe)';
    const texto = erro.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    assert.fail(`o doGet devolveu a página de recuperação em vez do app: ${texto}`);
  }
  assert.ok(!pagina.includes('<?'), 'sobrou marcação de template na página montada');
  const chamadas = [...new Set([...pagina.matchAll(/chamar\('(\w+)'/g)].map((m) => m[1]))];
  assert.ok(chamadas.includes('carregar'), 'a página montada deveria chamar carregar');
  assert.deepEqual(chamadas.filter((fn) => typeof s.ctx[fn] !== 'function'), [], 'a página chama função que o servidor instalado não tem');
  return s;
}

/** O projeto tem exatamente o publicado (mais os arquivos da pessoa) e o app abre a partir dele. */
function conferirProjeto(files, nova, extras = []) {
  const porNome = new Map(files.map((f) => [f.name, f]));
  for (const a of nova.manifesto.arquivos) {
    const f = porNome.get(a.nome);
    assert.ok(f, `${a.nome} não foi gravado no projeto`);
    assert.equal(f.type, a.tipo, `${a.nome}: tipo diferente do publicado`);
    assert.equal(sha256(f.source), a.sha256, `${a.nome}: conteúdo diferente do publicado`);
  }
  const faltam = SRC.map((n) => n.replace(/\.(gs|html|json)$/, '')).filter((n) => !porNome.has(n));
  assert.deepEqual(faltam, [], 'arquivo de src/ ficou fora do projeto instalado: acrescente em ARQUIVOS (testes/gerar-versao.mjs) e rode npm run versao');
  const esperados = new Set([...nova.manifesto.arquivos.map((a) => a.nome), ...extras.map((e) => e.name)]);
  assert.deepEqual(files.map((f) => f.name).filter((n) => !esperados.has(n)), [], 'sobrou no projeto arquivo que o app não publica mais (redefine funções da versão nova)');
  for (const e of extras) assert.equal(porNome.get(e.name)?.source, e.source, `${e.name}, arquivo da pessoa, não foi preservado`);
  return abrirApp(files);
}

/* ---------------- pré-condições ---------------- */

test('ensaio: há versões anteriores para atualizar a partir delas', () => {
  assert.ok(ANTERIORES.length > 0, 'nenhuma tag vX.Y.Z anterior com versao.json: rode git fetch --tags');
});

test(`ensaio: instalador/publicado.json aponta um commit que existe (${PUBLICADO.ref})`, () => {
  assert.ok(existeEm(PUBLICADO.ref, 'instalador/Codigo.gs'));
});

/* ---------------- o ensaio reprova o que derrubou a 3.8.0 ---------------- */

test('ensaio: versao.json sem um arquivo de src/ reprova (o caso da 3.8.0)', () => {
  const ultimoHtml = NOVA.manifesto.arquivos.filter((a) => a.tipo === 'HTML' && a.nome !== 'Index').at(-1);
  const quebrada = { manifesto: { ...NOVA.manifesto, arquivos: NOVA.manifesto.arquivos.filter((a) => a !== ultimoHtml) }, arquivos: NOVA.arquivos };
  const files = instalarDoZero(quebrada, INSTALADORES[0].codigo);
  assert.throws(() => conferirProjeto(files, quebrada), /ficou fora do projeto instalado/);
  assert.throws(() => abrirApp(files), new RegExp(`Nenhum arquivo HTML com o nome ${ultimoHtml.nome}`));
});

test('ensaio: arquivo que saiu do app e ficou no projeto reprova', () => {
  const files = [...arquivosDoProjeto(NOVA), { name: 'ArquivoAntigoDoApp', type: 'SERVER_JS', source: 'function carregar() {}\n' }];
  assert.throws(() => conferirProjeto(files, NOVA), /sobrou no projeto/);
});

/* ---------------- instalar e atualizar, com cada instalador ---------------- */

for (const inst of INSTALADORES) {
  test(`${inst.nome}: instalação nova da ${V} abre o app`, () => {
    conferirProjeto(instalarDoZero(NOVA, inst.codigo), NOVA);
  });

  for (const anterior of ANTERIORES) {
    test(`${inst.nome}: atualizar da ${anterior.manifesto.versao} para a ${V} abre o app e mantém os arquivos da pessoa`, () => {
      conferirProjeto(atualizarDe(anterior, NOVA, inst.codigo), NOVA, [EXTRA]);
    });
  }
}

/* ---------------- os dados da versão anterior continuam abrindo ---------------- */

test(`dados: a ${V} abre a planilha usada pela versão anterior sem perder linhas`, () => {
  const anterior = ANTERIORES[0];
  assert.ok(anterior, 'sem versão anterior');
  const dados = JSON.parse(fs.readFileSync(path.join(RAIZ, 'exemplos', 'dados-exemplo.json'), 'utf8'));
  // Só o servidor da anterior: é ele que grava na planilha (e a 3.8.0, por exemplo, nem abre).
  const velho = servidorDe(arquivosDoProjeto(anterior), { abas: abasDoBackup(dados) });
  JSON.parse(velho.ctx.carregar());
  const antes = [...velho.planilha.abas.keys()].map((n) => [n, velho.planilha.ler(n).length]);
  assert.ok(antes.some(([, n]) => n > 0), 'a planilha de exemplo deveria ter linhas');

  const novo = abrirApp(atualizarDe(anterior, NOVA, INSTALADORES[0].codigo), { planilha: velho.planilha });
  const r = JSON.parse(novo.ctx.carregar());
  assert.ok(r && typeof r === 'object', 'carregar da versão nova deveria devolver os dados');
  for (const [aba, n] of antes) assert.ok(novo.planilha.ler(aba).length >= n, `a aba ${aba} perdeu linhas ao abrir com a ${V}`);
});

/* ================================================================
   Quem instalou à mão (guia manual, v2.0.0 a v2.4.1) e quer a versão nova
   ================================================================ */

const DADOS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'exemplos', 'dados-exemplo.json'), 'utf8'));
const CAT = DADOS.categorias[0].id;
const sinc = (ctx, rev, ops) => JSON.parse(ctx.sincronizar(rev, JSON.stringify(ops)));
const com = (contexto, fn) => { try { return fn(); } catch (e) { throw new Error(`${contexto}: ${e.message}`, { cause: e }); } };

const MANUAIS = git('tag', '--list', 'v*').split('\n')
  .filter((t) => /^v\d+\.\d+\.\d+$/.test(t) && comparar(t.slice(1), '2.0.0') >= 0 && comparar(t.slice(1), '2.4.1') <= 0)
  .sort((a, b) => comparar(a.slice(1), b.slice(1)));

/** O que a pessoa tem no projeto depois do guia manual: Código, Index, Estilos, App e (às vezes) o appsscript. */
const manuais = new Map();
function manualDe(tag, appsscript = true) {
  if (!manuais.has(tag)) {
    const f = (nome, tipo, caminho) => ({ name: nome, type: tipo, source: lerEm(tag, caminho) });
    manuais.set(tag, {
      base: [f('Código', 'SERVER_JS', 'src/Codigo.gs'), f('Index', 'HTML', 'src/Index.html'), f('Estilos', 'HTML', 'src/Estilos.html'), f('App', 'HTML', 'src/App.html')],
      manifesto: existeEm(tag, 'src/appsscript.json') ? f('appsscript', 'JSON', 'src/appsscript.json') : null,
    });
  }
  const m = manuais.get(tag);
  return [...m.base, ...(appsscript && m.manifesto ? [m.manifesto] : [])].map((x) => ({ ...x }));
}

const VARIANTES = [
  { nome: 'Code no lugar de Código (editor em inglês)', atualiza: true, montar: (b) => ({ files: b.map((f) => (f.name === 'Código' ? { ...f, name: 'Code' } : f)), extras: [] }) },
  { nome: 'código repetido em outro arquivo', atualiza: true, montar: (b) => ({ files: [...b, { name: 'Codigo2', type: 'SERVER_JS', source: b[0].source }], extras: [] }) },
  { nome: 'arquivo da pessoa sem a marca', atualiza: true, extra: { name: 'MinhasContas', type: 'SERVER_JS', source: 'function minhaSoma_(a, b) { return a + b; }\n' } },
  { nome: 'arquivo da pessoa com function doGet', atualiza: false, extra: { name: 'MeuDoGet', type: 'SERVER_JS', source: "function doGet() { return HtmlService.createHtmlOutput('oi'); }\n" } },
  { nome: 'arquivo da pessoa com const do código novo', atualiza: false, extra: { name: 'MeuLimite', type: 'SERVER_JS', source: 'const MAX_OPS = 1;\n' } },
].map((v) => ({ ...v, montar: v.montar || ((b) => ({ files: [...b, { ...v.extra }], extras: [{ ...v.extra }] })) }));

/** Tenta atualizar. Recusar vale, mas sem escrever nada: nem no Google, nem no projeto. */
function tentarAtualizar(files, codigoInstalador) {
  const env = projetoInstalado(files, NOVA, codigoInstalador);
  const foto = () => JSON.stringify([env.projetos[ID].files.map((f) => [f.name, f.type, sha256(f.source || '')]), env.projetos[ID].versions.length, env.projetos[ID].deployments]);
  const antes = foto();
  let r;
  try { r = plano(env.ctx.atualizar(ID, IMPL, V)); } catch (erro) {
    assert.deepEqual(env.escritas().map((c) => `${c.metodo} ${c.url}`), [], `recusou (${erro.message}) depois de escrever no Google`);
    assert.equal(foto(), antes, `recusou (${erro.message}) mas mexeu no projeto`);
    return { recusou: true, erro: erro.message };
  }
  assert.equal(r.versaoNova, V);
  return { recusou: false, files: env.projetos[ID].files };
}

let baseNova = null;
/** Nenhum arquivo que ficou no projeto redefine uma função do app (um doGet da pessoa, código antigo repetido). */
function conferirSemRedefinir(s) {
  baseNova ??= servidorDe(arquivosDoProjeto(NOVA));
  assert.equal(s.ctx.VERSAO_APP, V, `o projeto atualizado roda a ${s.ctx.VERSAO_APP}, não a ${V}`);
  const redefinidas = Object.keys(baseNova.ctx).filter((k) => typeof baseNova.ctx[k] === 'function' && String(s.ctx[k]) !== String(baseNova.ctx[k]));
  assert.deepEqual(redefinidas, [], 'um arquivo que ficou no projeto redefine funções do app');
}

const brutas = (p) => [...p.abas.entries()].map(([n, a]) => [n, a.dados.map((l) => [...l])]);
const linhasDe = (p) => Object.fromEntries([...p.abas.keys()].map((n) => [n, p.ler(n).map((l) => [...l])]));

/** O app novo abre a planilha da 2.x: copia antes de gravar, só uma vez, e nenhuma linha se perde. */
function conferirDados(files, velho, antes, brutoAntes) {
  const novo = servidorDe(files, { planilha: velho.planilha });
  JSON.parse(novo.ctx.carregar());
  assert.equal(velho.planilha.copias.length, 1, 'o app novo deveria copiar a planilha na primeira abertura');
  assert.deepEqual(velho.planilha.copias[0].abas, brutoAntes, 'a cópia não é a planilha de antes da primeira gravação');
  for (const [aba, linhas] of Object.entries(antes)) {
    assert.ok(novo.planilha.ler(aba).length >= linhas.length, `a aba ${aba} perdeu linhas ao abrir com a ${V}`);
  }
  assert.ok(novo.planilha.ler('config').some((l) => l[0] === `copia:${V}`), 'a cópia não ficou registrada na config');
  JSON.parse(novo.ctx.carregar());
  assert.equal(velho.planilha.copias.length, 1, 'a segunda abertura copiou de novo');
  return novo;
}

/** Resultados finais já conferidos: o mesmo projeto, de outro instalador ou com/sem appsscript, não se confere de novo. */
const conferidos = new Set();

/** Atualiza a instalação manual: o app novo abre com os dados, ou a atualização recusa sem escrever nada. */
function ensaiarManual(tag, inst, { appsscript = true, variante = null } = {}) {
  const base = manualDe(tag, appsscript);
  const { files, extras } = variante ? variante.montar(base) : { files: base, extras: [] };
  const r = tentarAtualizar(files, inst.codigo);
  if (process.env.ENSAIO_RESUMO) console.log(`${inst.nome} | ${tag} | ${variante?.nome ?? 'guia'} | appsscript=${appsscript} | ${r.recusou ? 'recusou: ' + r.erro : 'atualizou'}`);
  if (variante) {
    // Cada variante tem o resultado certo: a marca em qualquer arquivo e o código repetido atualizam; nome repetido recusa.
    assert.equal(!r.recusou, variante.atualiza, `a variante "${variante.nome}" ${r.recusou ? `recusou (${r.erro})` : 'atualizou'}, e o esperado era ${variante.atualiza ? 'atualizar' : 'recusar'}`);
    if (r.recusou) assert.match(r.erro, new RegExp(`arquivo "${variante.extra.name}".*Nada foi alterado`));
  }
  if (r.recusou) return r;
  const chave = tag + sha256(JSON.stringify([r.files, extras]));
  if (conferidos.has(chave)) return r;
  conferirSemRedefinir(conferirProjeto(r.files, NOVA, extras));
  const velho = servidorDe(manualDe(tag), { abas: abasDoBackup(DADOS) });
  JSON.parse(velho.ctx.carregar());
  const antes = linhasDe(velho.planilha);
  assert.ok(Object.values(antes).some((l) => l.length), `a ${tag} deveria ter gravado linhas na planilha de exemplo`);
  conferirDados(r.files, velho, antes, brutas(velho.planilha));
  conferidos.add(chave);
  return r;
}

test('manual: há tags de v2.0.0 a v2.4.1 para ensaiar', () => {
  assert.ok(MANUAIS.includes('v2.0.0') && MANUAIS.includes('v2.4.1'), 'faltam as tags v2.0.0 e v2.4.1: rode git fetch --tags');
});

// Cada tag, com e sem o appsscript. O appsscript e o instalador não dependem da tag: nas pontas
// (primeira e última) cada instalador roda com e sem ele; no meio, um estado por instalador.
for (const tag of MANUAIS) {
  test(`manual ${tag}: atualiza e abre com os dados, ou recusa sem escrever`, () => {
    const ponta = tag === MANUAIS[0] || tag === MANUAIS.at(-1);
    INSTALADORES.forEach((inst, k) => {
      for (const appsscript of ponta ? [true, false] : [k % 2 === 0]) com(`${inst.nome}, ${appsscript ? 'com' : 'sem'} appsscript`, () => ensaiarManual(tag, inst, { appsscript }));
    });
  });
}

// As variantes do projeto feito à mão, na última tag do guia (o que muda aqui é o instalador, não a tag).
for (const variante of VARIANTES) {
  test(`manual, variante "${variante.nome}": atualiza e abre, ou recusa sem escrever`, () => {
    for (const inst of INSTALADORES.filter((i) => i.caminhoBProtegido)) com(`${MANUAIS.at(-1)}, ${inst.nome}`, () => ensaiarManual(MANUAIS.at(-1), inst, { variante }));
  });
}

/* ---------------- caminho A: app novo ligado à planilha da pessoa ---------------- */

const PLANILHA_A = 'PLANILHADAPESSOA' + '1'.repeat(10);
const planilhaDaPessoa = () => ({ id: PLANILHA_A, name: 'Minhas contas', createdTime: new Date().toISOString(), appProperties: { financasInstalador: '1' }, mimeType: 'application/vnd.google-apps.spreadsheet' });
const escritasNoDrive = (env) => env.chamadas.filter((c) => c.url.startsWith('https://www.googleapis.com/drive/') && c.metodo !== 'GET');
const SEM_APAGAR = (e) => { assert.doesNotMatch(e.message, /apague|lixeira/i); return true; };

function ambienteA(inst) {
  const env = criarAmbiente({ codigoInstalador: inst.codigo });
  env.publicar(NOVA.manifesto.ref, NOVA, true);
  env.planilhas.push(planilhaDaPessoa());
  return env;
}

function instalarPeloCaminhoA(inst) {
  const env = ambienteA(inst);
  plano(env.ctx.conferirPlanilha(PLANILHA_A));
  const proj = plano(env.ctx.criarProjeto(PLANILHA_A, V, true));
  plano(env.ctx.publicarApp(PLANILHA_A, proj.scriptId, V, true));
  return { env, files: env.projetos[proj.scriptId].files };
}

for (const inst of INSTALADORES.filter((i) => i.caminhoA)) {
  test(`${inst.nome}, caminho A: o app novo abre a planilha da 2.x, copia antes de gravar e o app antigo não apaga o que é da ${V}`, () => {
    const { env, files } = instalarPeloCaminhoA(inst);
    assert.equal(escritasNoDrive(env).length, 0, 'o caminho A não deveria escrever no Drive');
    assert.ok(!env.planilhas[0].trashed, 'a planilha da pessoa foi para a lixeira');
    conferirSemRedefinir(conferirProjeto(files, NOVA));
    for (const tag of MANUAIS) com(tag, () => {
      const base = manualDe(tag);
      const velho = servidorDe(base, { abas: abasDoBackup(DADOS) });
      JSON.parse(velho.ctx.carregar());
      const antes = linhasDe(velho.planilha), brutoAntes = brutas(velho.planilha);
      const novo = conferirDados(files, velho, antes, brutoAntes);

      // A versão nova grava o que a antiga não conhece: abas, chaves da config e uma linha.
      const rn = sinc(novo.ctx, 0, [
        { t: 'cfg', k: 'tema', v: 'escuro' },
        { t: 'lanc', l: { id: 'n390', ano: 2026, mes: 11, dia: 3, categoriaId: CAT, descricao: 'Feito na versão nova', valor: 12.5 } },
        { t: 'caixinha', e: { id: 'cx390', ano: 2026, mes: 11, dia: 30, descricao: 'Sobra de novembro', valor: 100 } },
        { t: 'rec', r: { id: 'rec390', categoriaId: CAT, descricao: 'Internet', valor: 99.9, dia: 10, inicio: 202601, fim: null, ativa: 1, automatico: 0 } },
        { t: 'cartao', c: { id: 'kab12cd34ef', nome: 'Cartão Azul', fechamento: 5, vencimento: 12, limite: 3000, ativo: 1 } },
      ]);
      assert.deepEqual(rn.rejeitadas, [], 'a versão nova recusou a gravação do ensaio');
      const meio = linhasDe(velho.planilha);
      for (const aba of ['caixinha', 'recorrencias', 'cartoes']) assert.ok(meio[aba]?.length, `a versão nova deveria ter gravado a aba ${aba}`);

      // O app antigo (2.x) grava em seguida pelo sincronizar.
      const ra = sinc(servidorDe(base, { planilha: velho.planilha }).ctx, rn.revisao, [
        { t: 'lanc', l: { id: 'v240', ano: 2026, mes: 11, dia: 4, categoriaId: CAT, descricao: 'Feito na versão antiga', valor: 7 } },
      ]);
      assert.deepEqual(ra.rejeitadas, [], `a ${tag} recusou a gravação do ensaio`);
      const depois = linhasDe(velho.planilha);
      assert.deepEqual(Object.keys(meio).filter((a) => !(a in depois)), [], `a ${tag} apagou abas da versão nova`);
      for (const aba of ['caixinha', 'recorrencias', 'cartoes', 'categorias', 'orcamento']) assert.deepEqual(depois[aba], meio[aba], `a ${tag} mudou a aba ${aba}`);
      for (const linha of meio.lancamentos) assert.ok(depois.lancamentos.some((l) => JSON.stringify(l) === JSON.stringify(linha)), `a ${tag} perdeu ou alterou o lançamento ${linha[0]}`);
      assert.ok(depois.lancamentos.some((l) => l[0] === 'v240'), `a ${tag} não gravou o lançamento dela`);
      const cfgDepois = Object.fromEntries(depois.config);
      for (const [chave, valor] of meio.config) {
        if (chave === 'revisao' || chave === 'atualizadoEm') continue;
        assert.equal(cfgDepois[chave], valor, `a ${tag} apagou ou mudou a chave ${chave} da config`);
      }
    });
  });

  test(`${inst.nome}, caminho A: falha em qualquer etapa deixa a planilha fora da lixeira, sem mandar apagá-la, e a nova tentativa conclui`, () => {
    const etapas = [
      ['criar o projeto', (r) => r.metodo === 'POST' && r.url.endsWith('/v1/projects')],
      ['enviar o código', (r) => r.metodo === 'PUT' && r.url.endsWith('/content') && !r.sonda],
      ['criar a versão', (r) => r.metodo === 'POST' && r.url.endsWith('/versions')],
      ['publicar', (r) => r.metodo === 'POST' && r.url.endsWith('/deployments')],
    ];
    for (const [etapa, casar] of etapas) com(etapa, () => {
      const env = ambienteA(inst);
      plano(env.ctx.conferirPlanilha(PLANILHA_A));
      env.falhas.push({ casar, codigo: 500, vezes: -1 });
      assert.throws(() => {
        const proj = plano(env.ctx.criarProjeto(PLANILHA_A, V, true));
        env.ctx.publicarApp(PLANILHA_A, proj.scriptId, V, true);
      }, (e) => { assert.match(e.message, /continuam como estavam/); return SEM_APAGAR(e); });
      assert.ok(!env.planilhas[0].trashed, 'a planilha da pessoa foi para a lixeira');
      assert.equal(escritasNoDrive(env).length, 0, 'a falha escreveu no Drive');
      // Sem o defeito, a mesma tentativa reaproveita o que existe e termina.
      env.falhas.length = 0;
      const proj = plano(env.ctx.criarProjeto(PLANILHA_A, V, true));
      plano(env.ctx.publicarApp(PLANILHA_A, proj.scriptId, V, true));
      conferirSemRedefinir(conferirProjeto(env.projetos[proj.scriptId].files, NOVA));
    });
  });
}

test('o instalador sem caminho A (o publicado) passa só pelos cenários do caminho B', () => {
  for (const inst of INSTALADORES) {
    const ambiente = criarAmbiente({ codigoInstalador: inst.codigo });
    assert.equal(typeof ambiente.ctx.conferirPlanilha === 'function', inst.caminhoA, inst.nome);
  }
});
