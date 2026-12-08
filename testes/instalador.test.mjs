// Testa instalador/Codigo.gs no Node, com o Google e o GitHub falsos (testes/instalador-mock.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { criarAmbiente, criarVersao, plano, sha256, ESCOPOS_INSTALADOR } from './instalador-mock.mjs';

const ID = 'AAAAAAAAAAAAAAAAAAAAAAAA';       // 24 caracteres: parece ID do Google
const IMPL_A = 'IMPLANTACAO_A_0000000000';
const IMPL_B = 'IMPLANTACAO_B_0000000000';

function ambiente(opcoes = {}) {
  const env = criarAmbiente(opcoes);
  env.publicar('v2.7.0', criarVersao('2.7.0'));
  env.publicar('main', criarVersao('2.7.0'));
  env.publicar('main', { manifesto: criarVersao('2.7.0').manifesto, arquivos: {} }, true);
  return env;
}
const c = (env, fn, ...args) => plano(env.ctx[fn](...args));
const web = (id, versao, url) => ({
  deploymentId: id,
  deploymentConfig: { scriptId: ID, versionNumber: versao },
  entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url } }],
});

// Instalação feita pelo guia manual: arquivo "Código" com acento e um arquivo extra da pessoa.
function instalacao(env, { codigo, versao = '2.6.2' } = {}) {
  const fonte = codigo ?? `// bsdesenv-financas\nvar VERSAO_APP = '${versao}';\n`;
  return env.projeto(ID, {
    arquivos: [
      { name: 'Código', type: 'SERVER_JS', source: fonte },
      { name: 'Index', type: 'HTML', source: 'velho' },
      { name: 'Extra', type: 'HTML', source: 'meu arquivo' },
      { name: 'appsscript', type: 'JSON', source: '{}' },
    ],
    implantacoes: [
      { deploymentId: 'HEAD', deploymentConfig: { scriptId: ID }, entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url: 'https://script.google.com/macros/s/dev/dev' } }] },
      web(IMPL_A, 3, 'https://script.google.com/macros/s/AAA/exec'),
      web(IMPL_B, 2, 'https://script.google.com/macros/s/BBB/exec'),
    ],
  });
}

/* ---------------- página ---------------- */

test('doGet: só repassa script/implantacao válidos, sem ALLOWALL', () => {
  const env = ambiente();
  env.ctx.doGet({ parameter: { script: ID, implantacao: 'curto' } });
  assert.deepEqual(plano(env.ultimaPagina.valores), { script: ID, implantacao: '', atualizar: '' });
  assert.equal(env.ultimaPagina.titulo, 'Instalador do Finanças');
  assert.match(env.ultimaPagina.metas.viewport, /width=device-width/);
  assert.deepEqual(env.ultimaPagina.ajustes, []);
  assert.match(env.ultimaPagina.favicon, /^https:\/\/raw\.githubusercontent\.com\/bsdesenv\/bsdesenv-financas\/main\/docs\/img\/icone-192\.png$/);
  env.ctx.doGet({ parameter: { script: '"><script>alert(1)</script>' } });
  assert.equal(env.ultimaPagina.valores.script, '');
  env.ctx.doGet();
  assert.equal(env.ultimaPagina.valores.script, '');
});

test('página: o campo "Já tem o Finanças" valida o ID com o mesmo padrão do servidor', () => {
  const env = ambiente();
  const html = fs.readFileSync(new URL('../instalador/Index.html', import.meta.url), 'utf8');
  const cliente = /var RE_ID = (\/\^[^\n]+\$\/);/.exec(html)?.[1];
  assert.ok(cliente, 'RE_ID no Index.html');
  assert.equal(cliente, String(env.ctx.RE_ID_GOOGLE));
});

test('incluir_: só aceita o arquivo Qr', () => {
  const env = ambiente();
  assert.match(env.ctx.incluir_('Qr'), /Qr/);
  assert.throws(() => env.ctx.incluir_('Index'), /não permitido/);
  assert.throws(() => env.ctx.incluir_('../Codigo'), /não permitido/);
});

/* ---------------- canal ---------------- */

test('canal: baixa pelo main, lê o versao.json da tag e confere os hashes', () => {
  const env = ambiente();
  const arquivos = c(env, 'baixarArquivos_', env.ctx.versaoPublicada_());
  assert.deepEqual(arquivos.map((a) => a.name), ['Codigo', 'Index', 'Estilos', 'App', 'appsscript']);
  assert.equal(arquivos[0].type, 'SERVER_JS');
  assert.match(arquivos[0].source, /VERSAO_APP = '2.7.0'/);
  assert.equal(env.chamadas[0].url, 'https://raw.githubusercontent.com/bsdesenv/bsdesenv-financas/main/versao.json');
  assert.ok(env.chamadas.some((x) => x.url.endsWith('/v2.7.0/versao.json')));
});

test('canal: manifesto real com todos os arquivos de src/ é aceito e baixa todos', () => {
  const manifesto = JSON.parse(fs.readFileSync(new URL('../versao.json', import.meta.url), 'utf8'));
  const arquivos = Object.fromEntries(manifesto.arquivos.map((a) => [
    a.caminho,
    fs.readFileSync(new URL('../' + a.caminho, import.meta.url), 'utf8'),
  ]));
  const env = criarAmbiente();
  env.publicar(manifesto.ref, { manifesto, arquivos }, true);
  const baixados = c(env, 'baixarArquivos_', env.ctx.versaoPublicada_());
  assert.equal(manifesto.arquivos.length, fs.readdirSync(new URL('../src/', import.meta.url)).length);
  assert.ok(manifesto.arquivos.some((a) => a.nome === 'FolhaCaixinha'), 'FolhaCaixinha.html na lista');
  assert.deepEqual(baixados.map((a) => a.name), manifesto.arquivos.map((a) => a.nome));
  assert.equal(baixados.find((a) => a.name === 'App').source, arquivos['src/App.html']);
  assert.equal(baixados.find((a) => a.name === 'TelaPlanilhaAjustes').type, 'HTML');
  assert.deepEqual(c(env, 'prepararInstalacao'), { versao: manifesto.versao, arquivos: manifesto.arquivos.length });
});

test('canal: hash errado recusa e não escreve nada', () => {
  const env = ambiente();
  env.arquivosGit['v2.7.0']['src/App.html'] = 'adulterado';
  assert.throws(() => env.ctx.baixarArquivos_(env.ctx.versaoPublicada_()), /não confere com a versão publicada; nada foi alterado/);
  assert.throws(() => env.ctx.instalar({}), /não confere/);
  assert.equal(env.escritas().length, 0);
});

test('canal: raw com 429 cai para o jsDelivr', () => {
  const env = ambiente();
  env.falhas.push({ casar: (r) => r.host === 'raw', codigo: 429, vezes: -1 });
  const pub = env.ctx.versaoPublicada_();
  assert.equal(pub.versao, '2.7.0');
  assert.ok(env.chamadas.some((x) => x.host === 'cdn' && x.url.includes('@main/versao.json')));
  assert.ok(env.chamadas.some((x) => x.host === 'cdn' && x.url.includes('@v2.7.0/versao.json')));
});

test('canal: falha passageira repete na segunda rodada, com espera', () => {
  const env = ambiente();
  env.falhas.push({ casar: (r) => r.host !== 'google', codigo: 503, vezes: 2 }); // raw e cdn falham uma vez
  assert.equal(env.ctx.versaoPublicada_().versao, '2.7.0');
  assert.equal(env.esperas, 1);
});

test('canal: tag que ainda não existe vira "ainda sendo publicada"', () => {
  const env = ambiente();
  delete env.arquivosGit['v2.7.0'];
  assert.throws(() => env.ctx.versaoPublicada_(), /2\.7\.0 ainda está sendo publicada/);
});

test('canal: REF_TESTE usa a ref indicada e ignora o main', () => {
  const env = criarAmbiente({ props: { REF_TESTE: 'teste-1' } });
  env.publicar('teste-1', criarVersao('2.8.0'));
  const pub = plano(env.ctx.versaoPublicada_());
  assert.equal(pub.versao, '2.8.0');
  assert.ok(!env.chamadas.some((x) => x.url.includes('/main/')));
});

test('canal: REF_TESTE sem versao.json é erro, sem caminho alternativo', () => {
  const env = criarAmbiente({ props: { REF_TESTE: 'antiga' } });
  env.arquivosGit.antiga = criarVersao('2.5.0').arquivos; // arquivos sem versao.json
  assert.throws(() => env.ctx.versaoPublicada_(), /Não consegui consultar a versão publicada no GitHub\. Tente de novo em instantes\./);
  assert.throws(() => env.ctx.instalar({}), /Não consegui consultar a versão publicada/);
  assert.equal(env.escritas().length, 0);
});

test('canal: REF_TESTE confere os hashes como a versão normal', () => {
  const env = criarAmbiente({ props: { REF_TESTE: 'teste-1' } });
  env.publicar('teste-1', criarVersao('2.8.0'));
  env.arquivosGit['teste-1']['src/App.html'] = 'adulterado';
  assert.throws(() => env.ctx.baixarArquivos_(env.ctx.versaoPublicada_()), /não confere com a versão publicada/);
});

test('canal: sem REF_TESTE, falta do versao.json da tag é erro (nunca cai na lista padrão)', () => {
  const env = ambiente();
  delete env.arquivosGit['v2.7.0']['versao.json'];
  assert.throws(() => env.ctx.versaoPublicada_(), /ainda está sendo publicada/);
});

test('validações do versao.json', () => {
  const casos = {
    'ref com ..': (m) => { m.ref = 'v1/../x'; },
    'ref com barra': (m) => { m.ref = 'a/b'; },
    'caminho fora de src/': (m) => { m.arquivos[1].caminho = 'docs/Index.html'; },
    'caminho com ..': (m) => { m.arquivos[1].caminho = 'src/../versao.json'; },
    'dois manifestos': (m) => { m.arquivos.push({ ...m.arquivos[4], nome: 'appsscript' }); },
    'sem manifesto': (m) => { m.arquivos.pop(); },
    'nome com ponto': (m) => { m.arquivos[1].nome = 'Index.html'; },
    'tipo desconhecido': (m) => { m.arquivos[1].tipo = 'PYTHON'; },
    'app errado': (m) => { m.app = 'outro'; },
    'versão torta': (m) => { m.versao = '2.7'; },
    'hash torto': (m) => { m.arquivos[1].sha256 = 'abc'; },
  };
  for (const [nome, estraga] of Object.entries(casos)) {
    const env = ambiente();
    const m = criarVersao('2.7.0').manifesto;
    estraga(m);
    env.arquivosGit.main['versao.json'] = JSON.stringify(m);
    assert.throws(() => env.ctx.versaoPublicada_(), /formato inesperado/, nome);
  }
  const env = criarAmbiente({ props: { REF_TESTE: '../x' } });
  assert.throws(() => env.ctx.versaoPublicada_(), /formato inesperado/);
});

test('auxiliares: sha256Hex_ e compararVersoes_', () => {
  const env = ambiente();
  assert.equal(env.ctx.sha256Hex_('Finanças ação'), sha256('Finanças ação'));
  const cmp = env.ctx.compararVersoes_;
  assert.equal(cmp('2.10.0', '2.9.9'), 1);
  assert.equal(cmp('2.6.2', '2.6.2'), 0);
  assert.equal(cmp('2.6.2', '3.0.0'), -1);
});

/* ---------------- estado ---------------- */

test('estado: sem autorização devolve só o link e não faz nenhuma requisição', () => {
  const env = ambiente({ autorizado: false });
  const e = c(env, 'estado', ID, IMPL_A);
  assert.deepEqual(e, { autorizar: 'https://accounts.google.com/autorizar-falso', apiLigada: true, versao: null, alvo: null });
  assert.equal(env.chamadas.length, 0);
});

test('estado: consentimento granular sem drive.file pede autorização de novo', () => {
  const semDrive = ESCOPOS_INSTALADOR.filter((e) => !e.endsWith('/drive.file'));
  const env = ambiente({ escopos: semDrive });
  const e = c(env, 'estado', ID, IMPL_A);
  assert.deepEqual(e, { autorizar: 'https://accounts.google.com/autorizar-falso', apiLigada: true, versao: null, alvo: null });
  assert.equal(env.chamadas.length, 0);
  // A conferência é feita escopo a escopo, e não pelo status geral, que diria NOT_REQUIRED.
  assert.deepEqual(env.consultasAutorizacao[0], ESCOPOS_INSTALADOR);
});

test('estado: com todos os escopos marcados não pede autorização de novo', () => {
  const env = ambiente({ escopos: ESCOPOS_INSTALADOR });
  assert.equal(c(env, 'estado', '', '').autorizar, '');
});

test('escopos: a conferência explícita é exatamente a do manifesto do instalador', () => {
  const env = ambiente();
  const manifesto = JSON.parse(fs.readFileSync(new URL('../instalador/appsscript.json', import.meta.url), 'utf8'));
  assert.deepEqual([...env.ctx.ESCOPOS_NECESSARIOS], manifesto.oauthScopes);
  assert.deepEqual([...env.ctx.ESCOPOS_NECESSARIOS], ESCOPOS_INSTALADOR);
});

test('estado: autorizado e API ligada, sem scriptId (404 da sonda conta como ligada)', () => {
  const env = ambiente();
  const e = c(env, 'estado', '', '');
  assert.equal(e.autorizar, '');
  assert.equal(e.apiLigada, true);
  assert.equal(e.versao.versao, '2.7.0');
  assert.deepEqual(e.versao.novidades, ['Instalador']);
  assert.equal(e.alvo, null);
});

test('sonda: escreve num projeto que não existe; 404 sem acesso = ligada, 403 usersettings = desligada', () => {
  const ligada = ambiente();
  assert.equal(ligada.ctx.apiLigada_(), true);
  const g = ligada.chamadas.filter((x) => x.host === 'google');
  assert.equal(g.length, 1);
  assert.equal(g[0].metodo, 'PUT');
  assert.match(g[0].url, /^https:\/\/script\.googleapis\.com\/v1\/projects\/[A-Za-z0-9_-]{57}\/content$/);
  assert.deepEqual(g[0].corpo.files.map((f) => f.name), ['appsscript']);
  assert.equal(g[0].sonda, true);
  const desligada = ambiente({ apiLigada: false });
  assert.equal(desligada.ctx.apiLigada_(), false);
  // 404 também vale como ligada.
  const outra = ambiente();
  outra.falhas.push({ casar: () => true, codigo: 404, vezes: 1 });
  assert.equal(outra.ctx.apiLigada_(), true);
});

test('estado: API desligada (403 usersettings), mesmo com scriptId, não lê o alvo', () => {
  const env = ambiente({ apiLigada: false });
  const e = c(env, 'estado', ID, '');
  assert.equal(e.apiLigada, false);
  assert.equal(e.versao.versao, '2.7.0');
  assert.equal(e.alvo, null);
  assert.equal(e.alvoErro, undefined);
});

test('estado: com scriptId lê o alvo e as implantações de app da Web com versão', () => {
  const env = ambiente();
  instalacao(env);
  const e = c(env, 'estado', ID, IMPL_A);
  assert.equal(e.apiLigada, true);
  assert.deepEqual(e.alvo, {
    titulo: 'Finanças', versaoAtual: '2.6.2', ehFinancas: true,
    implantacoes: [
      { id: IMPL_A, url: 'https://script.google.com/macros/s/AAA/exec', versaoNumero: 3 },
      { id: IMPL_B, url: 'https://script.google.com/macros/s/BBB/exec', versaoNumero: 2 },
    ],
    copia: null,
  });
});

test('estado: projeto que não existe vira alvoErro, e outro projeto não é Finanças', () => {
  const env = ambiente();
  const inexistente = 'B'.repeat(57); // formato de scriptId válido, mas não existe
  assert.match(c(env, 'estado', inexistente, '').alvoErro, /Não encontrei o projeto/);
  env.projeto(ID, { arquivos: [{ name: 'Código', type: 'SERVER_JS', source: 'var VERSAO_APP = "1";' }] });
  assert.equal(c(env, 'estado', ID, '').alvo.ehFinancas, false);
});

/* ---------------- instalar ---------------- */

test('instalar: caminho feliz, na ordem e com os corpos certos', () => {
  const env = ambiente();
  const r = c(env, 'instalar', { nome: '  Minhas   contas  ' });
  const g = env.escritas();
  assert.deepEqual(g.map((x) => x.metodo + ' ' + x.url.replace('https://script.googleapis.com/v1/', '')), [
    'POST https://www.googleapis.com/drive/v3/files?fields=id,webViewLink',
    'POST projects',
    `PUT projects/${r.scriptId}/content`,
    `POST projects/${r.scriptId}/versions`,
    `POST projects/${r.scriptId}/deployments`,
  ]);
  assert.deepEqual(g[0].corpo, { name: 'Minhas contas', mimeType: 'application/vnd.google-apps.spreadsheet', appProperties: { financasInstalador: '1' } });
  assert.deepEqual(g[1].corpo, { title: 'Finanças', parentId: env.planilhas[0].id });
  assert.deepEqual(g[2].corpo.files.map((f) => f.name), ['Codigo', 'Index', 'Estilos', 'App', 'appsscript']);
  assert.deepEqual(g[3].corpo, { description: 'Finanças 2.7.0' });
  assert.deepEqual(g[4].corpo, { versionNumber: 1, manifestFileName: 'appsscript', description: 'Finanças 2.7.0' });
  assert.ok(g.every((x) => !x.auth || x.auth === 'Bearer token-falso'));
  assert.equal(r.versao, '2.7.0');
  assert.equal(r.planilhaUrl, `https://docs.google.com/spreadsheets/d/${env.planilhas[0].id}/edit`);
  assert.match(r.appUrl, /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/);
  assert.equal(r.editorUrl, `https://script.google.com/home/projects/${r.scriptId}/edit`);
});

test('instalar: nome vazio vira "Finanças" e nome longo é cortado em 80', () => {
  const env = ambiente();
  env.ctx.instalar({ nome: '   ' });
  env.ctx.instalar({ nome: 'x'.repeat(200) });
  assert.equal(env.planilhas[0].name, 'Finanças');
  assert.equal(env.planilhas[1].name.length, 80);
});

// Planilha como o criarPlanilha a deixa: com o marcador e recém-criada (ou `extra` por cima).
const planilhaDaInstalacao = (id, name, extra = {}) => ({
  id, name, createdTime: new Date().toISOString(), appProperties: { financasInstalador: '1' }, ...extra,
});
const FINANCAS = "// bsdesenv-financas\nvar VERSAO_APP = '2.6.2';\n";
const pedidoCriarProjeto = (r) => r.metodo === 'POST' && r.url === 'https://script.googleapis.com/v1/projects';
const patches = (env) => env.chamadas.filter((x) => x.metodo === 'PATCH');

test('instalar: falha no meio manda a planilha para a lixeira e diz que nada ficou', () => {
  const env = ambiente();
  env.falhas.push({ casar: pedidoCriarProjeto, codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.instalar({}), (e) => {
    assert.equal(e.message, 'A instalação não terminou: O Google está ocupado; tente de novo em instantes. Nada ficou no seu Drive.');
    return true;
  });
  const p = patches(env);
  assert.equal(p.length, 1);
  assert.equal(p[0].url, `https://www.googleapis.com/drive/v3/files/${env.planilhas[0].id}`);
  assert.deepEqual(p[0].corpo, { trashed: true });
  assert.equal(env.planilhas[0].trashed, true);
});

test('instalar: falha tardia (PUT do código) também limpa a planilha', () => {
  const env = ambiente();
  env.falhas.push({ casar: (r) => r.metodo === 'PUT' && r.url.endsWith('/content') && !r.sonda, codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.instalar({}), /Nada ficou no seu Drive\./);
  assert.equal(env.planilhas[0].trashed, true);
});

test('instalar: se a lixeira também falhar, a mensagem cita a planilha pelo nome', () => {
  const env = ambiente();
  env.falhas.push({ casar: pedidoCriarProjeto, codigo: 500, vezes: 1 });
  env.falhas.push({ casar: (r) => r.metodo === 'PATCH', codigo: 500, vezes: -1 });
  assert.throws(() => env.ctx.instalar({ nome: 'Minhas contas' }), (e) => {
    assert.match(e.message, /^A instalação não terminou: O Google está ocupado/);
    assert.match(e.message, /Apague a planilha "Minhas contas" que ficou no seu Drive e tente de novo\.$/);
    assert.doesNotMatch(e.message, /Nada ficou/);
    return true;
  });
  assert.ok(!env.planilhas[0].trashed);
});

test('instalar: sem autorização falha antes de baixar ou criar qualquer coisa', () => {
  const env = ambiente({ autorizado: false });
  assert.throws(() => env.ctx.instalar({}), /Falta autorizar o instalador\. Recarregue a página e marque todas as permissões\./);
  assert.equal(env.chamadas.length, 0);
  assert.equal(env.planilhas.length, 0);
});

test('instalar: permissão desmarcada (sem drive.file) falha antes de criar a planilha', () => {
  const semDrive = ESCOPOS_INSTALADOR.filter((e) => !e.endsWith('/drive.file'));
  const env = ambiente({ escopos: semDrive });
  assert.throws(() => env.ctx.instalar({}), /Falta autorizar o instalador/);
  assert.equal(env.planilhas.length, 0);
  assert.equal(env.escritas().length, 0);
});

test('instalar: com a API desligada manda ligar e não cria nada no Drive', () => {
  const env = ambiente({ apiLigada: false });
  assert.throws(() => env.ctx.instalar({}), /Ligue a API do Apps Script em script\.google\.com\/home\/usersettings e tente de novo\./);
  assert.equal(env.planilhas.length, 0);
  assert.equal(env.escritas().length, 0);
  assert.ok(!env.chamadas.some((x) => x.host !== 'google'), 'nem baixou arquivos do GitHub');
});

/* ---------------- atualizar ---------------- */

test('atualizar: projeto que não é Finanças é recusado sem nenhuma escrita', () => {
  const env = ambiente();
  instalacao(env, { codigo: 'function doGet() {}\nvar VERSAO_APP = "x";' });
  assert.throws(() => env.ctx.atualizar(ID, IMPL_A, '2.7.0'), /não parece ser o Finanças; nada foi alterado/);
  assert.equal(env.escritas().length, 0);
  // Tem "VERSAO_APP" certo mas não cita bsdesenv-financas: também recusa.
  instalacao(env, { codigo: "var VERSAO_APP = '9.9.9';" });
  assert.throws(() => env.ctx.atualizar(ID, IMPL_A, ''), /não parece ser o Finanças/);
  assert.equal(env.escritas().length, 0);
});

test('atualizar: id inválido é recusado antes de qualquer chamada', () => {
  const env = ambiente();
  assert.throws(() => env.ctx.atualizar('../x', '', ''), /inválido/);
  assert.equal(env.chamadas.length, 0);
});

test('atualizar: sem autorização ou com a API desligada falha sem escrever nada', () => {
  const sem = ambiente({ autorizado: false });
  instalacao(sem);
  assert.throws(() => sem.ctx.atualizar(ID, IMPL_A, '2.7.0'), /Falta autorizar o instalador/);
  assert.equal(sem.chamadas.length, 0);
  const off = ambiente({ apiLigada: false });
  instalacao(off);
  assert.throws(() => off.ctx.atualizar(ID, IMPL_A, '2.7.0'), /Ligue a API do Apps Script/);
  assert.equal(off.escritas().length, 0);
  assert.ok(!off.chamadas.some((x) => x.host !== 'google'));
});

test('atualizar: já na versão mais recente não escreve nada', () => {
  const env = ambiente();
  instalacao(env, { versao: '2.7.0' });
  assert.deepEqual(c(env, 'atualizar', ID, IMPL_A, '2.7.0'), { jaAtual: true, versaoAtual: '2.7.0' });
  instalacao(env, { versao: '2.10.0' });
  assert.equal(c(env, 'atualizar', ID, '', '').jaAtual, true);
  assert.equal(env.escritas().length, 0);
});

test('atualizar: versaoEsperada diferente da publicada é recusada', () => {
  const env = ambiente();
  instalacao(env);
  assert.throws(() => env.ctx.atualizar(ID, IMPL_A, '2.6.9'), /Recarregue a página/);
  assert.equal(env.escritas().length, 0);
});

test('atualizar: caminho feliz com cópia, troca de Código por Codigo, extras e só a implantação pedida', () => {
  const env = ambiente();
  const p = instalacao(env);
  const r = c(env, 'atualizar', ID, IMPL_B, '2.7.0');
  assert.deepEqual(r, {
    versaoAnterior: '2.6.2', versaoNova: '2.7.0', copiaSeguranca: 1,
    implantacoes: ['https://script.google.com/macros/s/BBB/exec'], extrasMantidos: ['Extra'],
  });
  const g = env.escritas();
  assert.deepEqual(g.map((x) => x.metodo + ' ' + x.url.replace(/^.*projects\/[^/]+\//, '')), [
    'POST versions', 'PUT content', 'POST versions', `PUT deployments/${IMPL_B}`,
  ]);
  assert.equal(g[0].corpo.description, 'Cópia antes de atualizar para 2.7.0');
  assert.deepEqual(g[2].corpo, { description: 'Finanças 2.7.0' });
  assert.deepEqual(g[3].corpo, { deploymentConfig: { scriptId: ID, versionNumber: 2, manifestFileName: 'appsscript', description: 'Finanças 2.7.0' } });
  // A cópia guarda o estado antigo; o projeto novo tem Codigo (sem acento), extras intactos.
  assert.ok(p.versions[0].files.some((f) => f.name === 'Código'));
  const nomes = p.files.map((f) => f.name);
  assert.deepEqual(nomes, ['Codigo', 'Index', 'Estilos', 'App', 'appsscript', 'Extra']);
  assert.ok(!nomes.includes('Código'));
  assert.equal(p.files.find((f) => f.name === 'Extra').source, 'meu arquivo');
  assert.match(p.files[0].source, /VERSAO_APP = '2.7.0'/);
  // Só a B mudou; a A continua na versão 3.
  assert.equal(p.deployments.find((d) => d.deploymentId === IMPL_B).deploymentConfig.versionNumber, 2);
  assert.equal(p.deployments.find((d) => d.deploymentId === IMPL_A).deploymentConfig.versionNumber, 3);
});

test('atualizar: sem implantacaoId atualiza todas as de app da Web com versão (não a HEAD)', () => {
  const env = ambiente();
  const p = instalacao(env);
  const r = c(env, 'atualizar', ID, '', '');
  assert.equal(r.implantacoes.length, 2);
  const puts = env.escritas().filter((x) => x.url.includes('/deployments/'));
  assert.deepEqual(puts.map((x) => x.url.split('/').pop()), [IMPL_A, IMPL_B]);
  assert.ok(p.deployments.filter((d) => d.deploymentId !== 'HEAD').every((d) => d.deploymentConfig.versionNumber === 2));
  assert.equal(p.deployments[0].deploymentConfig.versionNumber, undefined);
});

test('atualizar: sem app da Web publicado, explica e não altera nada', () => {
  const env = ambiente();
  const p = instalacao(env);
  p.deployments = [p.deployments[0]];
  assert.throws(() => env.ctx.atualizar(ID, '', ''), /publique uma vez pelo editor/i);
  assert.equal(env.escritas().length, 0);
});

test('atualizar: hash errado não escreve nada', () => {
  const env = ambiente();
  instalacao(env);
  env.arquivosGit['v2.7.0']['src/Index.html'] = 'adulterado';
  assert.throws(() => env.ctx.atualizar(ID, '', ''), /não confere/);
  assert.equal(env.escritas().length, 0);
});

/* ---------------- etapas da instalação ---------------- */

const PLANILHA = 'PLANILHA' + '0'.repeat(14);
const nomes = (env) => env.escritas().map((x) => x.metodo + ' ' + x.url.replace('https://script.googleapis.com/v1/', ''));

test('etapas: prepararInstalacao confere os arquivos e não escreve nada', () => {
  const env = ambiente();
  assert.deepEqual(c(env, 'prepararInstalacao'), { versao: '2.7.0', arquivos: 5 });
  assert.equal(env.escritas().length, 0);
  const sem = ambiente({ autorizado: false });
  assert.throws(() => sem.ctx.prepararInstalacao(), /Falta autorizar/);
  const ruim = ambiente();
  ruim.arquivosGit['v2.7.0']['src/App.html'] = 'adulterado';
  assert.throws(() => ruim.ctx.prepararInstalacao(), /não confere/);
});

test('etapas: criarPlanilha limpa o nome e devolve id, url e nome', () => {
  const env = ambiente();
  const r = c(env, 'criarPlanilha', '  Minhas   contas ');
  assert.deepEqual(r, { planilhaId: env.planilhas[0].id, planilhaUrl: `https://docs.google.com/spreadsheets/d/${env.planilhas[0].id}/edit`, nome: 'Minhas contas' });
  assert.deepEqual(env.escritas().map((x) => x.corpo), [{ name: 'Minhas contas', mimeType: 'application/vnd.google-apps.spreadsheet', appProperties: { financasInstalador: '1' } }]);
  assert.equal(c(env, 'criarPlanilha', '').nome, 'Finanças');
});

test('etapas: criarProjeto cria o projeto vinculado e escreve o código conferido', () => {
  const env = ambiente();
  const r = c(env, 'criarProjeto', PLANILHA, '2.7.0');
  assert.match(r.scriptId, /^SCRIPTNOVO/);
  const g = env.escritas();
  assert.deepEqual(g.map((x) => x.metodo), ['POST', 'PUT']);
  assert.deepEqual(g[0].corpo, { title: 'Finanças', parentId: PLANILHA });
  assert.deepEqual(g[1].corpo.files.map((f) => f.name), ['Codigo', 'Index', 'Estilos', 'App', 'appsscript']);
  assert.match(g[1].corpo.files[0].source, /VERSAO_APP = '2.7.0'/);
  // Baixou e conferiu antes de escrever: o PUT vem depois do download.
  const iPut = env.chamadas.findIndex((x) => x.metodo === 'PUT' && !x.sonda);
  assert.ok(env.chamadas.slice(0, iPut).some((x) => x.host === 'raw' && x.url.endsWith('/src/Codigo.gs')));
});

test('etapas: criarProjeto valida argumentos antes de qualquer chamada', () => {
  const env = ambiente();
  assert.throws(() => env.ctx.criarProjeto('../x', '2.7.0'), /planilha inválido/);
  assert.throws(() => env.ctx.criarProjeto(PLANILHA, '2.7'), /Versão inválida/);
  assert.throws(() => env.ctx.criarProjeto(PLANILHA, ''), /Versão inválida/);
  assert.equal(env.chamadas.length, 0);
});

test('etapas: criarProjeto recusa se saiu outra versão ou o hash não bate, e limpa a planilha', () => {
  const env = ambiente();
  env.planilhas.push(planilhaDaInstalacao(PLANILHA, 'X'));
  assert.throws(() => env.ctx.criarProjeto(PLANILHA, '2.6.0'), /A instalação não terminou: Saiu outra versão.*Nada ficou no seu Drive\./);
  assert.equal(env.planilhas[0].trashed, true);
  env.planilhas[0].trashed = false;
  env.arquivosGit['v2.7.0']['src/Index.html'] = 'adulterado';
  assert.throws(() => env.ctx.criarProjeto(PLANILHA, '2.7.0'), /não confere/);
  assert.equal(env.escritas().filter((x) => x.metodo === 'PUT' && x.url.endsWith('/content')).length, 0);
});

test('etapas: criarProjeto com falha manda a planilha para a lixeira', () => {
  const env = ambiente();
  env.planilhas.push(planilhaDaInstalacao(PLANILHA, 'Minhas contas'));
  env.falhas.push({ casar: pedidoCriarProjeto, codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.criarProjeto(PLANILHA, '2.7.0'), (e) => {
    assert.equal(e.message, 'A instalação não terminou: O Google está ocupado; tente de novo em instantes. Nada ficou no seu Drive.');
    return true;
  });
  assert.equal(patches(env).length, 1);
  assert.deepEqual(patches(env)[0].corpo, { trashed: true });
  assert.equal(env.planilhas[0].trashed, true);
});

test('etapas: criarProjeto com falha e lixeira falhando cita o nome da planilha', () => {
  const env = ambiente();
  env.planilhas.push(planilhaDaInstalacao(PLANILHA, 'Minhas contas'));
  env.falhas.push({ casar: pedidoCriarProjeto, codigo: 500, vezes: 1 });
  env.falhas.push({ casar: (r) => r.metodo === 'PATCH', codigo: 500, vezes: -1 });
  assert.throws(() => env.ctx.criarProjeto(PLANILHA, '2.7.0'), /Apague a planilha "Minhas contas" que ficou no seu Drive e tente de novo\.$/);
  assert.ok(!env.planilhas[0].trashed);
});

test('etapas: publicarApp cria a versão e a implantação e devolve os endereços', () => {
  const env = ambiente();
  const p = env.projeto(ID, { arquivos: [{ name: 'Codigo', type: 'SERVER_JS', source: FINANCAS }] });
  const r = c(env, 'publicarApp', PLANILHA, ID, '2.7.0');
  assert.deepEqual(nomes(env), [`POST projects/${ID}/versions`, `POST projects/${ID}/deployments`]);
  const g = env.escritas();
  assert.deepEqual(g[0].corpo, { description: 'Finanças 2.7.0' });
  assert.deepEqual(g[1].corpo, { versionNumber: 1, manifestFileName: 'appsscript', description: 'Finanças 2.7.0' });
  assert.equal(p.deployments.length, 1);
  assert.equal(r.versao, '2.7.0');
  assert.equal(r.planilhaUrl, `https://docs.google.com/spreadsheets/d/${PLANILHA}/edit`);
  assert.equal(r.editorUrl, `https://script.google.com/home/projects/${ID}/edit`);
  assert.equal(r.scriptId, ID);
  assert.match(r.appUrl, /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/);
});

test('etapas: publicarApp com falha manda a planilha para a lixeira', () => {
  const env = ambiente();
  env.projeto(ID, { arquivos: [{ name: 'Codigo', type: 'SERVER_JS', source: FINANCAS }] });
  env.planilhas.push(planilhaDaInstalacao(PLANILHA, 'X'));
  env.falhas.push({ casar: (r) => r.url.endsWith('/deployments') && r.metodo === 'POST', codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.publicarApp(PLANILHA, ID, '2.7.0'), /^Error: A instalação não terminou: O Google está ocupado; tente de novo em instantes\. Nada ficou no seu Drive\.$/);
  assert.equal(env.planilhas[0].trashed, true);
  assert.throws(() => env.ctx.publicarApp(PLANILHA, '../x', '2.7.0'), /projeto inválido/);
});

test('etapas: desfazerInstalacao manda a planilha para a lixeira e informa se limpou', () => {
  const env = ambiente();
  env.planilhas.push(planilhaDaInstalacao(PLANILHA, 'X'));
  assert.deepEqual(c(env, 'desfazerInstalacao', PLANILHA), { limpou: true });
  assert.equal(patches(env)[0].url, `https://www.googleapis.com/drive/v3/files/${PLANILHA}`);
  assert.deepEqual(patches(env)[0].corpo, { trashed: true });
  assert.equal(env.planilhas[0].trashed, true);
  env.falhas.push({ casar: (r) => r.metodo === 'PATCH', codigo: 500, vezes: -1 });
  assert.deepEqual(c(env, 'desfazerInstalacao', PLANILHA), { limpou: false });
  assert.throws(() => env.ctx.desfazerInstalacao('curto'), /planilha inválido/);
});

test('etapas: desfazerInstalacao recusa planilha sem marcador e planilha antiga', () => {
  const env = ambiente();
  env.planilhas.push({ id: PLANILHA, name: 'Dados antigos', createdTime: new Date().toISOString() });
  assert.deepEqual(c(env, 'desfazerInstalacao', PLANILHA), { limpou: false });
  env.planilhas[0].appProperties = { financasInstalador: '1' };
  env.planilhas[0].createdTime = new Date(Date.now() - 61 * 60 * 1000).toISOString();
  assert.deepEqual(c(env, 'desfazerInstalacao', PLANILHA), { limpou: false });
  assert.equal(patches(env).length, 0);
  assert.ok(!env.planilhas[0].trashed);
  env.planilhas[0].createdTime = new Date(Date.now() - 59 * 60 * 1000).toISOString();
  assert.deepEqual(c(env, 'desfazerInstalacao', PLANILHA), { limpou: true });
});

test('etapas: criarProjeto com falha não manda à lixeira planilha sem marcador, nem manda apagá-la', () => {
  const env = ambiente();
  env.planilhas.push({ id: PLANILHA, name: 'Dados antigos', createdTime: new Date().toISOString() });
  env.falhas.push({ casar: pedidoCriarProjeto, codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.criarProjeto(PLANILHA, '2.7.0'), (e) => {
    assert.match(e.message, /^A instalação não terminou: O Google está ocupado.*O instalador não mexeu nessa planilha\. Tente de novo\.$/);
    return SEM_APAGAR(e);
  });
  assert.equal(patches(env).length, 0);
  assert.ok(!env.planilhas[0].trashed);
});

test('etapas: publicarApp recusa projeto que não é o Finanças, sem criar versão', () => {
  const env = ambiente();
  env.projeto(ID, { arquivos: [{ name: 'Codigo', type: 'SERVER_JS', source: 'x' }] });
  env.planilhas.push(planilhaDaInstalacao(PLANILHA, 'X'));
  assert.throws(() => env.ctx.publicarApp(PLANILHA, ID, '2.7.0'), /não parece ser o Finanças; nada foi alterado/);
  assert.ok(!env.escritas().some((x) => x.url.includes('/versions') || x.url.includes('/deployments')));
});

/* ---------------- etapas da atualização ---------------- */

test('etapas: prepararAtualizacao devolve o que vai mudar e não escreve nada', () => {
  const env = ambiente();
  instalacao(env);
  assert.deepEqual(c(env, 'prepararAtualizacao', ID, IMPL_A, '2.7.0'), { jaAtual: false, versaoAtual: '2.6.2', versaoNova: '2.7.0', arquivos: 5 });
  assert.equal(env.escritas().length, 0);
});

test('etapas: prepararAtualizacao com jaAtual não baixa os arquivos nem escreve', () => {
  const env = ambiente();
  instalacao(env, { versao: '2.7.0' });
  assert.deepEqual(c(env, 'prepararAtualizacao', ID, '', '2.7.0'), { jaAtual: true, versaoAtual: '2.7.0' });
  assert.equal(env.escritas().length, 0);
  assert.ok(!env.chamadas.some((x) => x.url.endsWith('/src/Codigo.gs')));
});

test('etapas: prepararAtualizacao valida argumentos e recusa versão que saiu', () => {
  const env = ambiente();
  instalacao(env);
  assert.throws(() => env.ctx.prepararAtualizacao('../x', '', ''), /projeto inválido/);
  assert.throws(() => env.ctx.prepararAtualizacao(ID, '../x', ''), /implantação inválido/);
  assert.throws(() => env.ctx.prepararAtualizacao(ID, '', '2.7'), /Versão inválida/);
  assert.equal(env.chamadas.length, 0);
  assert.throws(() => env.ctx.prepararAtualizacao(ID, '', '2.6.9'), /Saiu outra versão/);
});

test('etapas: guardarCopia, trocarCodigo e publicarAtualizacao escrevem uma coisa cada, na ordem', () => {
  const env = ambiente();
  const p = instalacao(env);
  assert.deepEqual(c(env, 'guardarCopia', ID, '2.7.0'), { copiaSeguranca: 1 });
  assert.deepEqual(env.escritas().map((x) => x.corpo), [{ description: 'Cópia antes de atualizar para 2.7.0' }]);
  assert.throws(() => env.ctx.publicarAtualizacao(ID, IMPL_B, '2.7.0'), /não está na versão 2\.7\.0; nada foi publicado/);
  assert.deepEqual(c(env, 'trocarCodigo', ID, '2.7.0'), { extrasMantidos: ['Extra'] });
  assert.deepEqual(p.files.map((f) => f.name), ['Codigo', 'Index', 'Estilos', 'App', 'appsscript', 'Extra']);
  assert.deepEqual(c(env, 'publicarAtualizacao', ID, IMPL_B, '2.7.0'), { versaoNova: '2.7.0', implantacoes: ['https://script.google.com/macros/s/BBB/exec'] });
  assert.equal(p.deployments.find((d) => d.deploymentId === IMPL_B).deploymentConfig.versionNumber, 2);
  assert.equal(p.deployments.find((d) => d.deploymentId === IMPL_A).deploymentConfig.versionNumber, 3);
});

test('etapas: publicarAtualizacao recusa arquivo do manifesto editado e aceita só extras', () => {
  const env = ambiente();
  const p = instalacao(env);
  env.ctx.trocarCodigo(ID, '2.7.0');
  p.files.push({ name: 'Outro', type: 'HTML', source: 'mais um extra' });
  p.files.find((f) => f.name === 'Extra').source = 'extra editado';
  assert.deepEqual(c(env, 'publicarAtualizacao', ID, IMPL_B, '2.7.0'), { versaoNova: '2.7.0', implantacoes: ['https://script.google.com/macros/s/BBB/exec'] });
  p.files.find((f) => f.name === 'Index').source += '<script>editado</script>';
  const escritas = env.escritas().length;
  assert.throws(() => env.ctx.publicarAtualizacao(ID, IMPL_B, '2.7.0'), /^Error: O código do projeto não confere com a versão 2\.7\.0; nada foi publicado\. Tente atualizar de novo\.$/);
  assert.equal(env.escritas().length, escritas);
  p.files = p.files.filter((f) => f.name !== 'Index');
  assert.throws(() => env.ctx.publicarAtualizacao(ID, IMPL_B, '2.7.0'), /não confere com a versão 2\.7\.0/);
});

test('etapas: trocarCodigo confere o hash logo antes do PUT e a versão recebida', () => {
  const env = ambiente();
  instalacao(env);
  assert.throws(() => env.ctx.trocarCodigo(ID, '2.6.9'), /Saiu outra versão/);
  env.arquivosGit['v2.7.0']['src/App.html'] = 'adulterado';
  assert.throws(() => env.ctx.trocarCodigo(ID, '2.7.0'), /não confere/);
  assert.equal(env.escritas().length, 0);
  assert.throws(() => env.ctx.trocarCodigo(ID, ''), /Versão inválida/);
});

test('etapas: guardarCopia e trocarCodigo recusam projeto que não é o Finanças', () => {
  const env = ambiente();
  instalacao(env, { codigo: 'function doGet() {}' });
  assert.throws(() => env.ctx.guardarCopia(ID, '2.7.0'), /não parece ser o Finanças/);
  assert.throws(() => env.ctx.trocarCodigo(ID, '2.7.0'), /não parece ser o Finanças/);
  assert.equal(env.escritas().length, 0);
});

/* ---------------- caminho B protegido (marca em qualquer arquivo, código repetido, nomes repetidos, acesso) ---------------- */

const codigoDa = (versao, resto = '') => `// bsdesenv-financas\nvar VERSAO_APP = '${versao}';\n${resto}`;

test('caminho B: a marca vale em qualquer arquivo de servidor, como "Code" do editor em inglês', () => {
  const env = ambiente();
  const p = instalacao(env);
  p.files.find((f) => f.name === 'Código').name = 'Code';
  assert.equal(c(env, 'estado', ID, IMPL_B).alvo.versaoAtual, '2.6.2');
  const r = c(env, 'atualizar', ID, IMPL_B, '2.7.0');
  assert.equal(r.versaoNova, '2.7.0');
  assert.deepEqual(r.codigoAntigoRemovido, ['Code']);
  assert.deepEqual(p.files.map((f) => f.name), ['Codigo', 'Index', 'Estilos', 'App', 'appsscript', 'Extra']);
});

test('caminho B: com cópias de versões diferentes vale a mais antiga, e a atualização apaga a repetida', () => {
  const env = ambiente();
  const p = instalacao(env, { versao: '2.7.0' });
  p.files.push({ name: 'Codigo2', type: 'SERVER_JS', source: codigoDa('2.5.0', 'function antiga() {}\n') });
  assert.equal(c(env, 'estado', ID, IMPL_B).alvo.versaoAtual, '2.5.0');
  assert.deepEqual(c(env, 'prepararAtualizacao', ID, IMPL_B, '2.7.0'), { jaAtual: false, versaoAtual: '2.5.0', versaoNova: '2.7.0', arquivos: 5 });
});

test('caminho B: código antigo repetido em outro arquivo sai no PUT, a cópia o guarda e o resto da pessoa fica', () => {
  const env = ambiente();
  const p = instalacao(env);
  p.files.push({ name: 'Codigo2', type: 'SERVER_JS', source: codigoDa('2.6.2', 'function carregar() {}\n') });
  p.files.push({ name: 'Code', type: 'SERVER_JS', source: codigoDa('2.6.2') });
  p.files.push({ name: 'MinhasContas', type: 'SERVER_JS', source: 'function minhaSoma_(a, b) { return a + b; }\n' });
  const r = c(env, 'atualizar', ID, IMPL_B, '2.7.0');
  assert.deepEqual(r.codigoAntigoRemovido, ['Codigo2', 'Code']);
  assert.deepEqual(r.extrasMantidos, ['Extra', 'MinhasContas']);
  assert.deepEqual(p.files.map((f) => f.name), ['Codigo', 'Index', 'Estilos', 'App', 'appsscript', 'Extra', 'MinhasContas']);
  assert.ok(p.versions[0].files.some((f) => f.name === 'Codigo2'), 'a cópia de segurança deveria guardar o código repetido');
  assert.ok(p.versions[0].files.some((f) => f.name === 'Code'));
});

for (const [tipo, fonte] of [
  ['function', 'function VERSAO_APP() { return 1; }\n'],
  ['var', "// meu\nvar VERSAO_APP = 'minha';\n"],
  ['let', 'let VERSAO_APP = 1;\n'],
  ['const', 'const VERSAO_APP = 1, OUTRA = 2;\n'],
  ['function sem ponto e vírgula antes', 'var a = 1\nfunction VERSAO_APP() {}\n'],
]) {
  test(`caminho B: arquivo da pessoa com ${tipo} de nome do código novo é recusado sem escrever nada`, () => {
    const env = ambiente();
    const p = instalacao(env);
    p.files.push({ name: 'Meu Arquivo', type: 'SERVER_JS', source: fonte });
    const antes = JSON.stringify(p);
    const re = /^Error: O arquivo "Meu Arquivo" do seu projeto declara "VERSAO_APP", nome que o código novo do Finanças também usa\. Nada foi alterado: renomeie ou apague essa declaração no editor do Apps Script e tente de novo\.$/;
    assert.throws(() => env.ctx.atualizar(ID, IMPL_B, '2.7.0'), re);
    assert.throws(() => env.ctx.prepararAtualizacao(ID, IMPL_B, '2.7.0'), re);
    assert.throws(() => env.ctx.trocarCodigo(ID, '2.7.0'), re);
    assert.equal(env.escritas().length, 0);
    assert.equal(p.versions.length, 0);
    assert.equal(JSON.stringify(p), antes);
  });
}

test('caminho B: nome repetido que aparece depois do preparo é recusado no trocarCodigo, sem PUT', () => {
  const env = ambiente();
  const p = instalacao(env);
  c(env, 'prepararAtualizacao', ID, IMPL_B, '2.7.0');
  c(env, 'guardarCopia', ID, '2.7.0');
  p.files.push({ name: 'Depois', type: 'SERVER_JS', source: 'const VERSAO_APP = 1;\n' });
  assert.throws(() => env.ctx.trocarCodigo(ID, '2.7.0'), /arquivo "Depois".*"VERSAO_APP".*Nada foi alterado/);
  assert.deepEqual(env.escritas().map((x) => x.metodo + ' ' + x.url.replace(/^.*projects\/[^/]+\//, '')), ['POST versions']);
  assert.ok(p.files.some((f) => f.name === 'Código'));
});

test('caminho B: nome parecido, comentário, string e função interna não contam como repetidos', () => {
  const env = ambiente();
  const p = instalacao(env);
  p.files.push({ name: 'Seguro', type: 'SERVER_JS', source: "// var VERSAO_APP = 1;\nvar texto = 'const VERSAO_APP = 2';\nfunction minha() { var VERSAO_APP = 3; return obj.function; }\nvar VERSAO_APP2 = 4;\n" });
  assert.deepEqual(c(env, 'atualizar', ID, IMPL_B, '2.7.0').extrasMantidos, ['Extra', 'Seguro']);
});

test('nomesDeTopo_: function, var, let, const e class no topo; nada de dentro de chaves, strings, regex ou comentários', () => {
  const env = ambiente();
  const fonte = [
    "var a = 1, b = [1, 2], c = { x: 1, y: 2 };",
    "const d = function (q, r) { var interna; }",
    "let e = `x ${ f({ a: 1 }) } y`",
    "function g() {} // function h",
    "/* var i */ var re = /[/]x/g, k = 3 / 2;",
    "class K {}",
    "x = function foo() {}; obj.var = 1; var s = 'const t';",
  ].join('\n');
  assert.deepEqual(plano(env.ctx.nomesDeTopo_(fonte)), ['a', 'b', 'c', 'd', 'e', 'g', 're', 'k', 'K', 's']);
});

test('nomesDeTopo_: o código real do app dá os mesmos nomes de function e var que o grep', () => {
  const env = ambiente();
  for (const f of fs.readdirSync(new URL('../src', import.meta.url)).filter((x) => x.endsWith('.gs'))) {
    const src = fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
    const esperado = [...src.matchAll(/^(?:function\s+(\w+)|(?:var|let|const)\s+(\w+))/gm)].map((m) => m[1] || m[2]);
    assert.deepEqual(plano(env.ctx.nomesDeTopo_(src)), esperado, f);
  }
});

const webAcesso = (id, versao, url, acesso) => ({
  ...web(id, versao, url),
  entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url, entryPointConfig: { access: acesso, executeAs: 'USER_DEPLOYING' } } }],
});

test('caminho B: avisa quando o acesso do app não é "Somente eu", sem bloquear', () => {
  const env = ambiente();
  const p = instalacao(env);
  p.deployments[2] = webAcesso(IMPL_B, 2, 'https://script.google.com/macros/s/BBB/exec', 'ANYONE_ANONYMOUS');
  const aviso = 'O acesso do app da Web estava em "Qualquer pessoa", não em "Somente eu". O código novo declara "Somente eu": confira em Implantar › Gerenciar implantações › ✏️ › Quem pode acessar.';
  assert.deepEqual(c(env, 'prepararAtualizacao', ID, IMPL_B, '2.7.0'), { jaAtual: false, versaoAtual: '2.6.2', versaoNova: '2.7.0', arquivos: 5, avisos: [aviso] });
  const r = c(env, 'atualizar', ID, IMPL_B, '2.7.0');
  assert.deepEqual(r.avisos, [aviso]);
  assert.equal(r.versaoNova, '2.7.0');
  assert.equal(env.projetos[ID].deployments.find((d) => d.deploymentId === IMPL_B).deploymentConfig.versionNumber, 2);
});

test('caminho B: com acesso "Somente eu" (ou sem o dado na resposta) não há aviso', () => {
  const env = ambiente();
  const p = instalacao(env);
  p.deployments[2] = webAcesso(IMPL_B, 2, 'https://script.google.com/macros/s/BBB/exec', 'MYSELF');
  assert.equal(c(env, 'prepararAtualizacao', ID, IMPL_B, '2.7.0').avisos, undefined);
  assert.equal(c(env, 'atualizar', ID, IMPL_B, '2.7.0').avisos, undefined);
  const outro = ambiente();
  instalacao(outro);
  assert.equal(c(outro, 'atualizar', ID, IMPL_B, '2.7.0').avisos, undefined);
});

test('caminho B: o aviso de acesso só olha as implantações que serão atualizadas', () => {
  const env = ambiente();
  const p = instalacao(env);
  p.deployments[1] = webAcesso(IMPL_A, 3, 'https://script.google.com/macros/s/AAA/exec', 'DOMAIN');
  assert.equal(c(env, 'prepararAtualizacao', ID, IMPL_B, '2.7.0').avisos, undefined);
  assert.match(c(env, 'prepararAtualizacao', ID, '', '2.7.0').avisos[0], /"Qualquer pessoa da sua organização"/);
});

/* ---------------- voltar ---------------- */

test('voltarVersao: repõe o conteúdo da cópia e aponta a implantação para ela', () => {
  const env = ambiente();
  const p = instalacao(env);
  const antes = plano(p.files);
  c(env, 'atualizar', ID, IMPL_B, '2.7.0'); // versão 1 = cópia, versão 2 = nova
  assert.equal(c(env, 'estado', ID, IMPL_B).alvo.versaoAtual, '2.7.0');
  env.chamadas.length = 0;
  const r = c(env, 'voltarVersao', ID, IMPL_B, 1);
  assert.deepEqual(r, { versaoAtual: '2.6.2', implantacoes: ['https://script.google.com/macros/s/BBB/exec'] });
  assert.deepEqual(nomes(env), [`PUT projects/${ID}/content`, `PUT projects/${ID}/deployments/${IMPL_B}`]);
  const g = env.escritas();
  assert.deepEqual(g[0].corpo.files, antes);
  assert.deepEqual(g[1].corpo, { deploymentConfig: { scriptId: ID, versionNumber: 1, manifestFileName: 'appsscript', description: 'Finanças 2.6.2' } });
  assert.deepEqual(p.files, antes);
  assert.equal(p.deployments.find((d) => d.deploymentId === IMPL_B).deploymentConfig.versionNumber, 1);
  // Depois de voltar, o estado mostra a versão antiga (e o app oferece atualizar de novo).
  assert.equal(c(env, 'estado', ID, IMPL_B).alvo.versaoAtual, '2.6.2');
});

test('voltarVersao: recusa versão que não é cópia e não escreve nada', () => {
  const env = ambiente();
  instalacao(env);
  c(env, 'atualizar', ID, IMPL_B, '2.7.0'); // versão 2 = "Finanças 2.7.0"
  env.chamadas.length = 0;
  assert.throws(() => env.ctx.voltarVersao(ID, IMPL_B, 2), /Só dá para voltar para uma cópia/);
  assert.throws(() => env.ctx.voltarVersao(ID, IMPL_B, 9), /Só dá para voltar para uma cópia/);
  assert.throws(() => env.ctx.voltarVersao(ID, IMPL_B, 'x'), /Número de versão inválido/);
  assert.throws(() => env.ctx.voltarVersao(ID, IMPL_B, 0), /Número de versão inválido/);
  assert.throws(() => env.ctx.voltarVersao('../x', IMPL_B, 1), /projeto inválido/);
  assert.equal(env.escritas().length, 0);
});

test('voltarVersao: recusa projeto que não é o Finanças e cópia cujo conteúdo não é o Finanças', () => {
  const env = ambiente();
  const p = instalacao(env, { codigo: 'function doGet() {}' });
  assert.throws(() => env.ctx.voltarVersao(ID, IMPL_A, 1), /não parece ser o Finanças/);
  const env2 = ambiente();
  const p2 = instalacao(env2);
  p2.versions.push({ descricao: 'Cópia antes de atualizar para 2.7.0', files: [{ name: 'Codigo', type: 'SERVER_JS', source: 'function doGet() {}' }] });
  assert.throws(() => env2.ctx.voltarVersao(ID, IMPL_A, 1), /Essa cópia não parece ser o Finanças/);
  assert.equal(env.escritas().length + env2.escritas().length, 0);
  assert.ok(p);
});

test('voltarVersao: sem app da Web publicado explica e não altera nada', () => {
  const env = ambiente();
  const p = instalacao(env);
  c(env, 'atualizar', ID, '', '2.7.0');
  p.deployments = [p.deployments[0]];
  env.chamadas.length = 0;
  assert.throws(() => env.ctx.voltarVersao(ID, '', 1), /publique uma vez pelo editor/i);
  assert.equal(env.escritas().length, 0);
});

/* ---------------- estado com cópia ---------------- */

test('estado: alvo.copia é a cópia de maior número, mesmo em outra página', () => {
  const env = ambiente();
  const p = instalacao(env);
  const copia = (n) => ({ descricao: 'Cópia antes de atualizar para 2.' + n + '.0', files: plano(p.files) });
  p.versions.push(copia(1), { descricao: 'Finanças 2.1.0', files: [] }, copia(3), { descricao: 'Finanças 2.3.0', files: [] });
  for (let i = 0; i < 60; i++) p.versions.push({ descricao: 'Finanças 2.4.' + i, files: [] }); // empurra para a 2ª página
  const e = c(env, 'estado', ID, IMPL_A);
  assert.deepEqual(e.alvo.copia, { numero: 3, descricao: 'Cópia antes de atualizar para 2.3.0' });
  assert.ok(env.chamadas.some((x) => x.url.includes('pageToken=')), 'percorreu a segunda página');
});

test('estado: falha ao listar as versões deixa copia = null sem derrubar o estado', () => {
  const env = ambiente();
  instalacao(env);
  env.falhas.push({ casar: (r) => r.metodo === 'GET' && r.url.includes('/versions'), codigo: 500, vezes: -1 });
  const e = c(env, 'estado', ID, IMPL_A);
  assert.equal(e.alvoErro, undefined);
  assert.equal(e.alvo.copia, null);
  assert.equal(e.alvo.versaoAtual, '2.6.2');
});

/* ---------------- caminho A: "Já uso o Finanças" (app novo na planilha da pessoa) ---------- */

const MINHA = 'MINHAPLANILHA' + '1'.repeat(10);   // planilha da pessoa, que o instalador não criou
const OUTRA = 'OUTRAPLANILHA' + '2'.repeat(10);
const LINK = (id) => `https://docs.google.com/spreadsheets/d/${id}/edit?usp=sharing`;
const pedidoPutCodigo = (r) => r.metodo === 'PUT' && r.url.endsWith('/content') && !r.sonda;
const escritasDrive = (env) => env.chamadas.filter((x) => x.url.startsWith('https://www.googleapis.com/drive/') && x.metodo !== 'GET');
const memoriaA = (env) => JSON.parse(env.propsUsuario.CAMINHO_A || '{}');
const SEM_APAGAR = (e) => { assert.doesNotMatch(e.message, /apague|lixeira/i); return true; };

test('?atualizar=1: o doGet repassa só o valor 1', () => {
  const env = ambiente();
  env.ctx.doGet({ parameter: { atualizar: '1' } });
  assert.equal(env.ultimaPagina.valores.atualizar, '1');
  env.ctx.doGet({ parameter: { atualizar: 'sim' } });
  assert.equal(env.ultimaPagina.valores.atualizar, '');
  env.ctx.doGet({ parameter: { atualizar: '1', script: ID } });
  assert.deepEqual(plano(env.ultimaPagina.valores), { script: ID, implantacao: '', atualizar: '1' });
});

test('página: ?atualizar=1 vira MODO_A, e o padrão do link é o mesmo do servidor', () => {
  const env = ambiente();
  const html = fs.readFileSync(new URL('../instalador/Index.html', import.meta.url), 'utf8');
  assert.match(html, /data-atualizar="<\?= atualizar \?>"/);
  assert.match(html, /MODO_A = document\.body\.getAttribute\('data-atualizar'\) === '1'/);
  assert.equal(/var RE_LINK_PLANILHA = (\/\^[^\n]+\/);/.exec(html)?.[1], String(env.ctx.RE_LINK_PLANILHA));
  for (const texto of ['Já uso o Finanças', 'Link da planilha (ou só o ID)', 'Criar o app novo', 'Manter o endereço atual (no computador)']) {
    assert.ok(html.includes(texto), texto);
  }
});

test('caminho A: aceita o link da planilha em várias formas e só o ID', () => {
  const env = ambiente();
  const f = (t) => env.ctx.idDaPlanilha_(t);
  assert.equal(f(LINK(MINHA)), MINHA);
  assert.equal(f(`  https://docs.google.com/spreadsheets/d/${MINHA}/edit#gid=0 \n`), MINHA);
  assert.equal(f(`https://docs.google.com/spreadsheets/d/${MINHA}`), MINHA);
  assert.equal(f(`https://docs.google.com/spreadsheets/d/${MINHA}?usp=drivesdk`), MINHA);
  assert.equal(f(`https://docs.google.com/spreadsheets/u/1/d/${MINHA}/edit`), MINHA);
  assert.equal(f(MINHA), MINHA);
  assert.equal(env.chamadas.length, 0);
});

test('caminho A: link inválido é recusado antes de qualquer chamada, com orientação', () => {
  const env = ambiente();
  for (const ruim of ['', '   ', 'curto', 'https://example.com/spreadsheets/d/' + MINHA, 'http://docs.google.com/spreadsheets/d/' + MINHA,
    `https://docs.google.com/document/d/${MINHA}/edit`, 'https://docs.google.com/spreadsheets/d/curto/edit', '"><script>', null]) {
    assert.throws(() => env.ctx.conferirPlanilha(ruim), /Não achei o link de uma planilha nesse texto\. No app Planilhas, abra a planilha e toque em ⋮ › Compartilhar › Copiar link\./, String(ruim));
  }
  assert.throws(() => env.ctx.conferirPlanilha(`https://script.google.com/home/projects/${ID}/edit`), /endereço do editor do Apps Script.*Manter o endereço atual/);
  assert.equal(env.chamadas.length, 0);
  assert.deepEqual(memoriaA(env), {});
});

test('caminho A: conferirPlanilha confere versão e hashes, não escreve no Google e marca a planilha como da pessoa', () => {
  const env = ambiente();
  const r = c(env, 'conferirPlanilha', LINK(MINHA));
  assert.deepEqual(r, { planilhaId: MINHA, planilhaUrl: `https://docs.google.com/spreadsheets/d/${MINHA}/edit`, versao: '2.7.0', arquivos: 5, reaproveita: false });
  assert.equal(env.escritas().length, 0);
  assert.equal(escritasDrive(env).length, 0);
  assert.deepEqual(memoriaA(env), { [MINHA]: '' });
  assert.ok(env.chamadas.some((x) => x.host === 'raw' && x.url.endsWith('/src/Codigo.gs')), 'baixou e conferiu o código');
});

test('caminho A: conferirPlanilha recusa o que não é planilha (nada é escrito)', () => {
  const env = ambiente();
  env.planilhas.push({ id: MINHA, name: 'Contrato', mimeType: 'application/vnd.google-apps.document', createdTime: '2020-01-01T00:00:00Z' });
  assert.throws(() => env.ctx.conferirPlanilha(MINHA), /não é de uma planilha do Google/);
  env.planilhas.push({ id: OUTRA, name: 'Velha', mimeType: 'application/vnd.google-apps.spreadsheet', trashed: true, createdTime: '2020-01-01T00:00:00Z' });
  assert.throws(() => env.ctx.conferirPlanilha(OUTRA), /está na lixeira/);
  assert.equal(env.escritas().length, 0);
  assert.equal(escritasDrive(env).length, 0);
  assert.deepEqual(memoriaA(env), {});
});

test('caminho A: sem autorização, sem API ou com hash errado, recusa sem escrever nem marcar', () => {
  const sem = ambiente({ autorizado: false });
  assert.throws(() => sem.ctx.conferirPlanilha(MINHA), /Falta autorizar/);
  const off = ambiente({ apiLigada: false });
  assert.throws(() => off.ctx.conferirPlanilha(MINHA), /Ligue a API do Apps Script/);
  const ruim = ambiente();
  ruim.arquivosGit['v2.7.0']['src/App.html'] = 'adulterado';
  assert.throws(() => ruim.ctx.conferirPlanilha(MINHA), /não confere/);
  for (const env of [sem, off, ruim]) {
    assert.equal(env.escritas().length, 0);
    assert.deepEqual(memoriaA(env), {});
  }
});

test('caminho A: caminho feliz liga o app novo à planilha da pessoa e não toca nela', () => {
  const env = ambiente();
  c(env, 'conferirPlanilha', MINHA);
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  assert.equal(proj.reaproveitado, undefined);
  assert.match(proj.scriptId, /^SCRIPTNOVO/);
  const pub = c(env, 'publicarApp', MINHA, proj.scriptId, '2.7.0', true);
  assert.equal(pub.versao, '2.7.0');
  assert.match(pub.appUrl, /^https:\/\/script\.google\.com\/macros\/s\/NOVA\d+\/exec$/);
  assert.equal(pub.planilhaUrl, `https://docs.google.com/spreadsheets/d/${MINHA}/edit`);
  assert.deepEqual(nomes(env), [
    'POST projects', `PUT projects/${proj.scriptId}/content`, `POST projects/${proj.scriptId}/versions`, `POST projects/${proj.scriptId}/deployments`,
  ]);
  assert.equal(env.chamadas.find((x) => x.metodo === 'POST' && x.url.endsWith('/projects')).corpo.parentId, MINHA);
  assert.equal(escritasDrive(env).length, 0, 'nenhuma escrita no Drive: a planilha da pessoa fica como está');
  assert.deepEqual(memoriaA(env), { [MINHA]: proj.scriptId });
  assert.equal(env.projetos[proj.scriptId].files.find((f) => f.name === 'Codigo').source.includes("VERSAO_APP = '2.7.0'"), true);
});

test('caminho A: a instalação nova (sem o terceiro argumento) não grava memória nenhuma', () => {
  const env = ambiente();
  c(env, 'instalar', {});
  assert.deepEqual(env.propsUsuario, {});
});

test('caminho A: falha no publicar não manda a planilha para a lixeira nem manda apagá-la', () => {
  const env = ambiente();
  // pior caso: a planilha tem o marcador do instalador e foi criada agora (a pessoa instalou e logo usou "Já uso")
  env.planilhas.push(planilhaDaInstalacao(MINHA, 'Minhas contas'));
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  env.falhas.push({ casar: (r) => r.metodo === 'POST' && r.url.endsWith('/versions'), codigo: 500, vezes: -1 });
  assert.throws(() => env.ctx.publicarApp(MINHA, proj.scriptId, '2.7.0', true), (e) => {
    assert.equal(e.message, 'A atualização não terminou: O Google está ocupado; tente de novo em instantes. Sua planilha e seus dados continuam como estavam. Tente de novo: o instalador reaproveita o que já criou.');
    return SEM_APAGAR(e);
  });
  assert.equal(patches(env).length, 0);
  assert.ok(!env.planilhas[0].trashed);
  assert.equal(escritasDrive(env).length, 0);
});

test('caminho A: falha ao criar o projeto, com lixeira que funcionaria, também poupa a planilha', () => {
  const env = ambiente();
  env.planilhas.push(planilhaDaInstalacao(MINHA, 'Minhas contas'));
  env.falhas.push({ casar: pedidoCriarProjeto, codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.criarProjeto(MINHA, '2.7.0', true), /^Error: A atualização não terminou: O Google está ocupado.*continuam como estavam\./);
  assert.throws(() => env.ctx.criarProjeto(MINHA, '2.6.0', true), SEM_APAGAR); // saiu outra versão
  assert.equal(patches(env).length, 0);
  assert.ok(!env.planilhas[0].trashed);
});

test('caminho A: depois de marcada, nem a lixeira_, nem desfazerInstalacao, nem a falha da instalação comum tocam na planilha', () => {
  const env = ambiente();
  env.planilhas.push(planilhaDaInstalacao(MINHA, 'Minhas contas'));
  c(env, 'conferirPlanilha', MINHA);
  assert.equal(env.ctx.lixeira_(MINHA), false);
  assert.deepEqual(c(env, 'desfazerInstalacao', MINHA), { limpou: false });
  // chamada sem o terceiro argumento (como a da instalação nova), com a planilha já marcada
  env.falhas.push({ casar: pedidoCriarProjeto, codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.criarProjeto(MINHA, '2.7.0'), (e) => SEM_APAGAR(e) && /continuam como estavam/.test(e.message));
  assert.equal(patches(env).length, 0);
  assert.ok(!env.planilhas[0].trashed);
});

test('caminho A: o projeto órfão de uma tentativa que falhou no envio é reaproveitado, sem criar outro', () => {
  const env = ambiente();
  c(env, 'conferirPlanilha', MINHA);
  env.falhas.push({ casar: pedidoPutCodigo, codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.criarProjeto(MINHA, '2.7.0', true), /A atualização não terminou/);
  const orfao = Object.values(memoriaA(env))[0];
  assert.match(orfao, /^SCRIPTNOVO/);
  assert.equal(c(env, 'conferirPlanilha', MINHA).reaproveita, true);
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  assert.deepEqual(proj, { scriptId: orfao, reaproveitado: true });
  const pub = c(env, 'publicarApp', MINHA, orfao, '2.7.0', true);
  assert.equal(pub.versao, '2.7.0');
  assert.equal(env.chamadas.filter(pedidoCriarProjeto).length, 1, 'um só projeto criado');
  assert.equal(Object.keys(env.projetos).length, 1);
  assert.equal(env.projetos[orfao].deployments.length, 1);
  assert.equal(env.projetos[orfao].files.length, 5, 'o código foi enviado na segunda tentativa');
});

test('caminho A: falha no publicar e nova tentativa reaproveitam o projeto e publicam uma vez só', () => {
  const env = ambiente();
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  env.falhas.push({ casar: (r) => r.metodo === 'POST' && r.url.endsWith('/deployments'), codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.publicarApp(MINHA, proj.scriptId, '2.7.0', true), SEM_APAGAR);
  const deNovo = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  assert.deepEqual(deNovo, { scriptId: proj.scriptId, reaproveitado: true });
  c(env, 'publicarApp', MINHA, proj.scriptId, '2.7.0', true);
  assert.equal(env.chamadas.filter(pedidoCriarProjeto).length, 1);
  assert.equal(env.projetos[proj.scriptId].deployments.length, 1);
});

test('caminho A: se o projeto da tentativa anterior sumiu, cria outro; erro passageiro não cria duplicata', () => {
  const env = ambiente();
  const a = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  env.falhas.push({ casar: (r) => r.metodo === 'GET' && r.url.endsWith('/projects/' + a.scriptId), codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.criarProjeto(MINHA, '2.7.0', true), /A atualização não terminou/);
  assert.equal(env.chamadas.filter(pedidoCriarProjeto).length, 1, 'erro 500 ao procurar não cria outro');
  delete env.projetos[a.scriptId];
  const b = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  assert.notEqual(b.scriptId, a.scriptId);
  assert.equal(b.reaproveitado, undefined);
  assert.deepEqual(memoriaA(env), { [MINHA]: b.scriptId });
});

test('caminho A: planilha que já tem app publicado devolve o endereço que existe, sem mexer em nada', () => {
  const env = ambiente();
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  const primeira = c(env, 'publicarApp', MINHA, proj.scriptId, '2.7.0', true);
  env.chamadas.length = 0;
  const deNovo = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  assert.deepEqual(deNovo, { scriptId: proj.scriptId, reaproveitado: true, jaPublicado: true });
  const pub = c(env, 'publicarApp', MINHA, proj.scriptId, '2.7.0', true);
  assert.equal(pub.appUrl, primeira.appUrl);
  assert.equal(pub.reaproveitado, true);
  assert.equal(env.escritas().length, 0);
  assert.equal(env.projetos[proj.scriptId].deployments.length, 1);
});

test('caminho A: publicarApp só aceita o projeto criado para aquela planilha', () => {
  const env = ambiente();
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  env.chamadas.length = 0;
  assert.throws(() => env.ctx.publicarApp(OUTRA, proj.scriptId, '2.7.0', true), /não foi criado para essa planilha; nada foi alterado/);
  assert.throws(() => env.ctx.publicarApp(MINHA, ID, '2.7.0', true), /não foi criado para essa planilha/);
  assert.equal(env.chamadas.length, 0);
});

test('caminho A: projeto que não é o Finanças (v1, sem VERSAO_APP) é recusado sem versão nem implantação', () => {
  const env = ambiente();
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  env.projetos[proj.scriptId].files = [{ name: 'Codigo', type: 'SERVER_JS', source: '// bsdesenv-financas v1\nfunction doGet() {}' }];
  env.chamadas.length = 0;
  assert.throws(() => env.ctx.publicarApp(MINHA, proj.scriptId, '2.7.0', true), /não parece ser o Finanças; nada foi alterado/);
  assert.equal(env.escritas().length, 0);
  assert.equal(env.projetos[proj.scriptId].versions.length, 0);
  assert.ok(!env.planilhas.some((p) => p.trashed));
});

test('caminho B continua igual: atualizar no lugar não consulta nem grava a memória do caminho A', () => {
  const env = ambiente();
  const p = instalacao(env);
  const r = c(env, 'atualizar', ID, IMPL_A, '2.7.0');
  assert.equal(r.versaoNova, '2.7.0');
  assert.equal(p.versions.length, 2);
  assert.deepEqual(env.propsUsuario, {});
  assert.equal(escritasDrive(env).length, 0);
  assert.ok(!env.chamadas.some((x) => x.metodo === 'POST' && x.url.endsWith('/projects')), 'nenhum projeto novo');
});

test('caminho B continua protegido: v1 e projeto alheio são recusados sem escrever', () => {
  const env = ambiente();
  instalacao(env, { codigo: 'function doGet() {} // v1 sem VERSAO_APP' });
  assert.throws(() => env.ctx.atualizar(ID, IMPL_A, '2.7.0'), /não parece ser o Finanças; nada foi alterado/);
  assert.equal(env.escritas().length, 0);
  assert.deepEqual(env.propsUsuario, {});
});

test('caminho B continua igual: a instalação nova ainda manda para a lixeira a planilha que ela criou', () => {
  const env = ambiente();
  env.falhas.push({ casar: pedidoCriarProjeto, codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.instalar({ nome: 'X' }), /Nada ficou no seu Drive\./);
  assert.equal(env.planilhas[0].trashed, true);
  assert.deepEqual(env.propsUsuario, {});
});

test('caminho A: a memória guarda no máximo 40 planilhas, as mais recentes', () => {
  const env = ambiente();
  const id = (i) => 'PLANILHA_' + String(i).padStart(2, '0') + 'x'.repeat(12);
  for (let i = 0; i < 45; i++) env.ctx.marcarDaPessoa_(id(i));
  const mem = memoriaA(env);
  assert.equal(Object.keys(mem).length, 40);
  assert.ok(!(id(0) in mem));
  assert.ok(id(44) in mem);
  assert.ok(env.propsUsuario.CAMINHO_A.length < 9000, 'cabe no limite de 9 KB por valor');
});

/* ---------------- caminho A: lixeira só do instalador, reaproveitamento que atualiza, trava ---------------- */

test('caminho A: com a marca perdida, o daPessoa explícito ainda poupa a planilha (sem lixeira, sem "apague")', () => {
  const env = ambiente();
  env.planilhas.push(planilhaDaInstalacao(MINHA, 'Minhas contas'));
  // a marca some no meio da etapa (outra aba, propriedades apagadas): o erro chega com a memória vazia
  env.falhas.push({ casar: (r) => { if (pedidoCriarProjeto(r)) delete env.propsUsuario.CAMINHO_A; return pedidoCriarProjeto(r); }, codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.criarProjeto(MINHA, '2.7.0', true), (e) => /continuam como estavam/.test(e.message) && SEM_APAGAR(e));
  assert.deepEqual(memoriaA(env), {}, 'a marca realmente se perdeu');
  assert.equal(env.ctx.lixeira_(MINHA, true), false);
  assert.equal(env.ctx.falhaInstalacao_(new Error('x'), MINHA, true).message.includes('apague'), false);
  assert.equal(patches(env).length, 0);
  assert.ok(!env.planilhas[0].trashed);
  // sem o daPessoa e sem a marca, a planilha com o marcador recente seria da instalação: só aí a lixeira vale
  assert.equal(env.ctx.lixeira_(MINHA, false), true);
});

test('caminho A: depois da publicação com a marca perdida, publicarApp também poupa a planilha', () => {
  const env = ambiente();
  env.planilhas.push(planilhaDaInstalacao(MINHA, 'Minhas contas'));
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  env.falhas.push({ casar: (r) => r.metodo === 'POST' && r.url.endsWith('/versions'), codigo: 500, vezes: -1 });
  assert.throws(() => env.ctx.publicarApp(MINHA, proj.scriptId, '2.7.0', true), SEM_APAGAR);
  delete env.propsUsuario.CAMINHO_A;
  assert.equal(patches(env).length, 0);
  assert.ok(!env.planilhas[0].trashed);
});

test('lixeira: planilha do instalador criada há mais de uma hora recebe mensagem neutra, sem "apague" e sem PATCH', () => {
  const env = ambiente();
  env.planilhas.push(planilhaDaInstalacao(PLANILHA, 'Dados de ontem', { createdTime: new Date(Date.now() - 61 * 60 * 1000).toISOString() }));
  env.falhas.push({ casar: pedidoCriarProjeto, codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.criarProjeto(PLANILHA, '2.7.0'), (e) => /O instalador não mexeu nessa planilha\. Tente de novo\.$/.test(e.message) && SEM_APAGAR(e));
  assert.equal(patches(env).length, 0);
  assert.ok(!env.planilhas[0].trashed);
});

test('lixeira: sem poder conferir CAMINHO_A (trava ocupada), a planilha é poupada', () => {
  const env = ambiente();
  env.planilhas.push(planilhaDaInstalacao(PLANILHA, 'X'));
  env.travaUsuario.outraAba = true;
  assert.equal(env.ctx.lixeira_(PLANILHA, false), false);
  assert.deepEqual(c(env, 'desfazerInstalacao', PLANILHA), { limpou: false });
  assert.equal(patches(env).length, 0);
});

// Versão publicada mais nova: 2.8.0 entra no lugar da 2.7.0 como principal.
function publicarNova(env, versao = '2.8.0') {
  env.publicar('v' + versao, criarVersao(versao), true);
}
const versaoDoCodigo = (env, scriptId) => /VERSAO_APP = '([\d.]+)'/.exec(env.projetos[scriptId].files.find((f) => f.name === 'Codigo').source)[1];

test('caminho A: projeto reaproveitado em versão velha é atualizado e mantém o endereço', () => {
  const env = ambiente();
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  const primeira = c(env, 'publicarApp', MINHA, proj.scriptId, '2.7.0', true);
  env.projetos[proj.scriptId].files.push({ name: 'Notas', type: 'HTML', source: 'da pessoa' });
  publicarNova(env);
  assert.equal(c(env, 'conferirPlanilha', MINHA).reaproveita, true);
  const deNovo = c(env, 'criarProjeto', MINHA, '2.8.0', true);
  assert.deepEqual(deNovo, { scriptId: proj.scriptId, reaproveitado: true, jaPublicado: true, atualizado: true });
  const pub = c(env, 'publicarApp', MINHA, proj.scriptId, '2.8.0', true);
  assert.equal(pub.appUrl, primeira.appUrl, 'o endereço não muda');
  assert.equal(pub.versao, '2.8.0');
  const p = env.projetos[proj.scriptId];
  assert.equal(versaoDoCodigo(env, proj.scriptId), '2.8.0');
  assert.ok(p.files.some((f) => f.name === 'Notas'), 'o arquivo da pessoa fica');
  assert.equal(p.deployments.length, 1);
  assert.equal(p.deployments[0].deploymentConfig.versionNumber, p.versions.length, 'a implantação aponta para a versão nova');
  assert.ok(p.versions.some((v) => /^Cópia antes de atualizar para 2\.8\.0/.test(v.descricao)), 'cópia de segurança do que havia');
  assert.equal(env.chamadas.filter(pedidoCriarProjeto).length, 1, 'nenhum projeto novo');
  assert.equal(escritasDrive(env).length, 0);
});

test('caminho A: a atualização do projeto reaproveitado que caiu depois do envio do código termina na nova tentativa', () => {
  const env = ambiente();
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  c(env, 'publicarApp', MINHA, proj.scriptId, '2.7.0', true);
  publicarNova(env);
  env.falhas.push({ casar: (r) => r.metodo === 'PUT' && /\/deployments\//.test(r.url), codigo: 500, vezes: 1 });
  assert.throws(() => env.ctx.criarProjeto(MINHA, '2.8.0', true), SEM_APAGAR);
  assert.equal(versaoDoCodigo(env, proj.scriptId), '2.8.0', 'o código já estava novo');
  const deNovo = c(env, 'criarProjeto', MINHA, '2.8.0', true);
  assert.equal(deNovo.atualizado, true, 'o app ainda estava na versão velha');
  assert.equal(env.projetos[proj.scriptId].deployments[0].deploymentConfig.versionNumber, env.projetos[proj.scriptId].versions.length);
  assert.equal(c(env, 'criarProjeto', MINHA, '2.8.0', true).atualizado, undefined, 'agora está em dia');
});

test('caminho A: arquivo da pessoa que repete um nome do código novo recusa a atualização do reaproveitado, sem escrever', () => {
  const env = ambiente();
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  c(env, 'publicarApp', MINHA, proj.scriptId, '2.7.0', true);
  env.projetos[proj.scriptId].files.push({ name: 'Meu', type: 'SERVER_JS', source: 'var VERSAO_APP = 1;' });
  publicarNova(env);
  env.chamadas.length = 0;
  assert.throws(() => env.ctx.criarProjeto(MINHA, '2.8.0', true), (e) => /declara "VERSAO_APP"/.test(e.message) && !/Apague a planilha|lixeira/i.test(e.message));
  assert.equal(env.escritas().length, 0);
});

test('caminho A: trava de usuário cobre procurar, criar e lembrar o projeto, e é solta no fim e na falha', () => {
  const env = ambiente();
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  const escritas = env.chamadas.filter((x) => pedidoCriarProjeto(x) || pedidoPutCodigo(x));
  assert.equal(escritas.length, 2);
  assert.ok(escritas.every((x) => x.travada), 'criar e enviar acontecem com a trava pega');
  assert.ok(env.travaUsuario.pegou >= 2);
  assert.equal(env.travaUsuario.presa, false);
  const antes = env.chamadas.length;
  c(env, 'publicarApp', MINHA, proj.scriptId, '2.7.0', true);
  assert.ok(env.chamadas.slice(antes).filter((x) => x.metodo === 'POST' && x.url.endsWith('/deployments')).every((x) => x.travada), 'publicar também');
  assert.equal(env.travaUsuario.presa, false);
  env.falhas.push({ casar: (r) => r.metodo === 'POST' && r.url.endsWith('/versions'), codigo: 500, vezes: -1 });
  publicarNova(env);
  assert.throws(() => env.ctx.criarProjeto(MINHA, '2.8.0', true), /A atualização não terminou/);
  assert.equal(env.travaUsuario.presa, false, 'a falha solta a trava');
});

test('caminho A: com outra aba segurando a trava, nada é criado nem gravado e a mensagem é neutra', () => {
  const env = ambiente();
  env.travaUsuario.outraAba = true;
  assert.throws(() => env.ctx.criarProjeto(MINHA, '2.7.0', true), (e) => /Outra aba do instalador está mexendo nisso agora/.test(e.message) && SEM_APAGAR(e));
  assert.equal(env.chamadas.filter(pedidoCriarProjeto).length, 0);
  assert.deepEqual(env.propsUsuario, {});
  assert.throws(() => env.ctx.conferirPlanilha(MINHA), /Outra aba/);
  env.travaUsuario.outraAba = false;
  const proj = c(env, 'criarProjeto', MINHA, '2.7.0', true);
  env.travaUsuario.outraAba = true;
  assert.throws(() => env.ctx.publicarApp(MINHA, proj.scriptId, '2.7.0', true), SEM_APAGAR);
  assert.equal(env.projetos[proj.scriptId].deployments.length, 0);
});
