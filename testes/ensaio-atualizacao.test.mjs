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
const INSTALADORES = [{ nome: 'instalador do repositório', codigo: lerEm(REF, 'instalador/Codigo.gs') }];
const codigoPublicado = lerEm(PUBLICADO.ref, 'instalador/Codigo.gs');
if (codigoPublicado !== INSTALADORES[0].codigo) INSTALADORES.push({ nome: `instalador publicado (${PUBLICADO.ref})`, codigo: codigoPublicado });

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

function atualizarDe(anterior, nova, codigoInstalador) {
  const env = criarAmbiente({ codigoInstalador });
  env.projeto(ID, {
    arquivos: [...arquivosDoProjeto(anterior), { ...EXTRA }],
    implantacoes: [
      { deploymentId: 'HEAD', deploymentConfig: { scriptId: ID }, entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url: 'https://script.google.com/macros/s/dev/dev' } }] },
      { deploymentId: IMPL, deploymentConfig: { scriptId: ID, versionNumber: 1 }, entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url: 'https://script.google.com/macros/s/APP/exec' } }] },
    ],
  });
  env.publicar(nova.manifesto.ref, nova, true);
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
