/**
 * Imitação do Google e do GitHub para testar instalador/Codigo.gs no Node (sem rede).
 * Cada chamada de UrlFetchApp é registrada em `chamadas`. O Google falso guarda projetos,
 * versões e implantações de verdade, para os testes olharem o resultado e não só as chamadas.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const sha256 = (t) => crypto.createHash('sha256').update(t, 'utf8').digest('hex');
export const plano = (x) => JSON.parse(JSON.stringify(x));

const RAW = 'https://raw.githubusercontent.com/bsdesenv/bsdesenv-financas/';
const CDN = 'https://cdn.jsdelivr.net/gh/bsdesenv/bsdesenv-financas@';
const FONTES = { Codigo: 'SERVER_JS', Index: 'HTML', Estilos: 'HTML', App: 'HTML', appsscript: 'JSON' };

/** Os mesmos escopos do instalador/appsscript.json, para simular o consentimento granular. */
export const ESCOPOS_INSTALADOR = [
  'https://www.googleapis.com/auth/script.projects',
  'https://www.googleapis.com/auth/script.deployments',
  'https://www.googleapis.com/auth/script.external_request',
  'https://www.googleapis.com/auth/drive.file',
];
const URL_AUTORIZAR = 'https://accounts.google.com/autorizar-falso';

/** Monta uma versão publicada: { manifesto, arquivos: { caminho: texto } }. */
export function criarVersao(versao = '2.7.0', { novidades = ['Instalador'] } = {}) {
  const arquivos = {};
  const lista = Object.entries(FONTES).map(([nome, tipo]) => {
    const caminho = nome === 'Codigo' ? 'src/Codigo.gs' : nome === 'appsscript' ? 'src/appsscript.json' : `src/${nome}.html`;
    arquivos[caminho] = nome === 'Codigo' ? `// bsdesenv-financas\nvar VERSAO_APP = '${versao}';\n`
      : nome === 'appsscript' ? '{"runtimeVersion":"V8"}\n' : `<p>${nome} ${versao}</p>\n`;
    return { nome, tipo, caminho, editor: nome, bytes: arquivos[caminho].length, sha256: sha256(arquivos[caminho]) };
  });
  const manifesto = { app: 'bsdesenv-financas', versao, ref: 'v' + versao, data: '2026-11-24', novidades, arquivos: lista };
  return { manifesto, arquivos };
}

// ID do próprio projeto do instalador (scriptId real tem 57 caracteres).
export const ID_INSTALADOR = 'INSTALADOR' + '0'.repeat(47);
const MSG_USERSETTINGS = 'User has not enabled the Apps Script API. Enable it by visiting https://script.google.com/home/usersettings then retry.';

// codigoInstalador: texto de outro instalador/Codigo.gs (o publicado no Google, por exemplo).
export function criarAmbiente({ apiLigada = true, autorizado = true, escopos = null, props = {}, codigoInstalador = null } = {}) {
  const env = {
    chamadas: [],      // { host, metodo, url, corpo }
    esperas: 0,
    arquivosGit: {},   // ref -> { caminho: texto }
    falhas: [],        // { casar(req), codigo, corpo, vezes } — vencem as rotas normais
    projetos: {},      // scriptId -> { title, files, versions, deployments }
    apiLigada,
    autorizado,        // false: nenhum escopo concedido (ScriptApp pede autorização)
    escopos,           // lista: consentimento granular, só estes escopos foram marcados
    consultasAutorizacao: [], // cada lista de escopos passada a getAuthorizationInfo
    planilhas: [],
    props: { ...props },
    propsUsuario: {},  // PropertiesService.getUserProperties (por pessoa; o caminho A guarda aqui)
    travaUsuario: { presa: false, outraAba: false, pegou: 0 }, // LockService.getUserLock; outraAba: outra aba já a segura
  };
  let seq = 0;

  env.publicar = (ref, versao, principal = false) => {
    env.arquivosGit[ref] = { ...versao.arquivos, 'versao.json': JSON.stringify(versao.manifesto) };
    if (principal) env.arquivosGit.main = { 'versao.json': JSON.stringify(versao.manifesto) };
  };
  env.projeto = (id, { titulo = 'Finanças', arquivos, implantacoes } = {}) => {
    env.projetos[id] = { title: titulo, files: arquivos || [], versions: [], deployments: implantacoes || [] };
    return env.projetos[id];
  };
  env.escritas = () => env.chamadas.filter((c) => c.host === 'google' && c.metodo !== 'GET' && !c.sonda);

  const resp = (codigo, corpo) => ({
    getResponseCode: () => codigo,
    getContentText: () => (typeof corpo === 'string' ? corpo : JSON.stringify(corpo)),
  });

  function google(metodo, url, corpo) {
    if (url.startsWith('https://www.googleapis.com/drive/v3/files')) {
      if (metodo === 'PATCH') {
        const pl = env.planilhas.find((x) => x.id === url.split('/').pop());
        if (!pl) return resp(404, { error: { message: 'File not found' } });
        if (corpo.trashed) pl.trashed = true;
        return resp(200, { id: pl.id });
      }
      if (metodo === 'GET') {
        const pl = env.planilhas.find((x) => x.id === url.split('?')[0].split('/').pop());
        return pl ? resp(200, { name: pl.name, createdTime: pl.createdTime, appProperties: pl.appProperties, mimeType: pl.mimeType, trashed: !!pl.trashed }) : resp(404, { error: { message: 'File not found' } });
      }
      const id = 'PLANILHA' + String(++seq).padStart(14, '0');
      env.planilhas.push({ id, createdTime: new Date().toISOString(), ...corpo });
      return resp(200, { id, webViewLink: `https://docs.google.com/spreadsheets/d/${id}/edit` });
    }
    // Chave "API Google Apps Script" desligada: como no Google, só a escrita volta o 403 do
    // usersettings; leitura (GET) passa.
    if (!env.apiLigada && metodo !== 'GET') {
      return resp(403, { error: { code: 403, status: 'PERMISSION_DENIED', message: MSG_USERSETTINGS } });
    }
    const [rota, consulta = ''] = url.replace('https://script.googleapis.com/v1/', '').split('?');
    const query = Object.fromEntries(new URLSearchParams(consulta));
    const m = /^projects\/([^/]+)(?:\/(content|versions|deployments)(?:\/([^/]+))?)?$/.exec(rota);
    // Com a chave ligada, o próprio instalador existe mas a pessoa não tem acesso ao projeto dele.
    if (metodo === 'GET' && rota === 'projects/' + ID_INSTALADOR) {
      return resp(403, { error: { code: 403, status: 'PERMISSION_DENIED', message: 'The caller does not have permission' } });
    }
    if (metodo === 'POST' && rota === 'projects') {
      const id = 'SCRIPTNOVO' + String(++seq).padStart(14, '0');
      env.projeto(id, { titulo: corpo.title });
      env.projetos[id].parentId = corpo.parentId;
      return resp(200, { scriptId: id, title: corpo.title });
    }
    const p = m && env.projetos[m[1]];
    if (!p) return resp(404, { error: { message: 'Requested entity was not found.' } });
    const [, id, sub, depId] = m;
    if (!sub) return resp(200, { scriptId: id, title: p.title });
    if (sub === 'content') {
      if (metodo === 'PUT') p.files = plano(corpo.files);
      if (query.versionNumber) {
        const v = p.versions[Number(query.versionNumber) - 1];
        return v ? resp(200, { files: v.files }) : resp(404, { error: { message: 'Version not found' } });
      }
      return resp(200, { scriptId: id, files: p.files }); // resp já serializa: a resposta é uma cópia
    }
    if (sub === 'versions') {
      if (metodo === 'GET') {
        // Páginas de `pageSize` versões; o pageToken é o índice da próxima.
        const de = Number(query.pageToken || 0), tam = Number(query.pageSize || 50);
        const lista = p.versions.map((v, i) => ({ versionNumber: i + 1, description: v.descricao }));
        const pagina = { versions: lista.slice(de, de + tam) };
        if (de + tam < lista.length) pagina.nextPageToken = String(de + tam);
        return resp(200, pagina);
      }
      p.versions.push({ descricao: corpo.description, files: plano(p.files) });
      return resp(200, { scriptId: id, versionNumber: p.versions.length, description: corpo.description });
    }
    if (metodo === 'GET') return resp(200, { deployments: plano(p.deployments) });
    if (metodo === 'POST') {
      const d = {
        deploymentId: 'IMPL' + String(++seq).padStart(20, '0'),
        deploymentConfig: { scriptId: id, versionNumber: corpo.versionNumber, description: corpo.description },
        entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url: `https://script.google.com/macros/s/NOVA${seq}/exec` } }],
      };
      p.deployments.push(d);
      return resp(200, plano(d));
    }
    const d = p.deployments.find((x) => x.deploymentId === depId);
    if (!d) return resp(404, {});
    d.deploymentConfig = { ...d.deploymentConfig, versionNumber: corpo.deploymentConfig.versionNumber, description: corpo.deploymentConfig.description };
    return resp(200, plano(d));
  }

  function git(url) {
    const rawOuCdn = url.startsWith(RAW) ? url.slice(RAW.length) : url.slice(CDN.length);
    const barra = rawOuCdn.indexOf('/');
    const ref = url.startsWith(RAW) ? rawOuCdn.slice(0, barra) : rawOuCdn.slice(0, barra);
    const caminho = rawOuCdn.slice(barra + 1);
    const texto = (env.arquivosGit[ref] || {})[caminho];
    return texto === undefined ? resp(404, 'Not Found') : resp(200, texto);
  }

  function rotear(req) {
    const metodo = (req.method || 'get').toUpperCase();
    const url = req.url;
    const host = url.startsWith(RAW) ? 'raw' : url.startsWith(CDN) ? 'cdn' : 'google';
    const corpo = req.payload ? JSON.parse(req.payload) : undefined;
    // Sonda da chave da API: escrita num projeto que não existe. Não conta como escrita de verdade.
    const alvo = /^https:\/\/script\.googleapis\.com\/v1\/projects\/([^/]+)/.exec(url);
    const sonda = host === 'google' && metodo !== 'GET' && !!alvo && !env.projetos[alvo[1]];
    env.chamadas.push({ host, metodo, url, corpo, auth: req.headers && req.headers.Authorization, sonda, travada: env.travaUsuario.presa });
    for (const f of env.falhas) {
      if (f.vezes !== 0 && f.casar({ host, metodo, url, corpo, sonda })) {
        if (f.vezes > 0) f.vezes--;
        return resp(f.codigo, f.corpo === undefined ? {} : f.corpo);
      }
    }
    return host === 'google' ? google(metodo, url, corpo) : git(url);
  }

  const contexto = {
    console: { error() {}, log() {} },
    JSON, Array, Object, String, Number, RegExp, Error, Date, encodeURIComponent,
    UrlFetchApp: { fetch: (url, opcoes) => rotear({ ...opcoes, url }), fetchAll: (reqs) => reqs.map(rotear) },
    ScriptApp: {
      getOAuthToken: () => 'token-falso',
      getScriptId: () => ID_INSTALADOR,
      AuthMode: { FULL: 'FULL' },
      AuthorizationStatus: { REQUIRED: 'REQUIRED', NOT_REQUIRED: 'NOT_REQUIRED' },
      // Como no Google com consentimento granular: só os escopos passados são conferidos, e a
      // URL existe apenas quando falta algum deles.
      getAuthorizationInfo: (modo, pedidos) => {
        const lista = pedidos || ESCOPOS_INSTALADOR;
        const concedidos = env.escopos || (env.autorizado ? ESCOPOS_INSTALADOR : []);
        const faltam = lista.some((e) => !concedidos.includes(e));
        if (pedidos) env.consultasAutorizacao.push([...pedidos]);
        return {
          getAuthorizationStatus: () => (faltam ? 'REQUIRED' : 'NOT_REQUIRED'),
          getAuthorizationUrl: () => (faltam ? URL_AUTORIZAR : null),
          getAuthorizedScopes: () => lista.filter((e) => concedidos.includes(e)),
        };
      },
    },
    Utilities: {
      Charset: { UTF_8: 'UTF_8' },
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      // O Apps Script devolve bytes com sinal (-128..127), como aqui.
      computeDigest: (alg, texto) => Array.from(crypto.createHash('sha256').update(texto, 'utf8').digest()).map((b) => (b > 127 ? b - 256 : b)),
      sleep: () => { env.esperas++; },
    },
    LockService: {
      getUserLock: () => ({
        // Não reentrante, como a do Google: pegar duas vezes na mesma execução é defeito do código.
        waitLock: () => {
          if (env.travaUsuario.outraAba) throw new Error('Could not obtain lock after 30000 ms');
          if (env.travaUsuario.presa) throw new Error('trava pega duas vezes na mesma execução');
          env.travaUsuario.presa = true;
          env.travaUsuario.pegou++;
        },
        releaseLock: () => { env.travaUsuario.presa = false; },
      }),
    },
    PropertiesService: {
      getScriptProperties: () => ({ getProperty: (k) => (k in env.props ? env.props[k] : null) }),
      getUserProperties: () => ({
        getProperty: (k) => (k in env.propsUsuario ? env.propsUsuario[k] : null),
        setProperty: (k, v) => { env.propsUsuario[k] = String(v); },
      }),
    },
    HtmlService: {
      createHtmlOutputFromFile: (nome) => ({ getContent: () => `<script>/* ${nome} */</script>` }),
      createTemplateFromFile: (nome) => {
        const modelo = { nome };
        modelo.evaluate = () => {
          const saida = { nome, titulo: null, metas: {}, valores: { script: modelo.script, implantacao: modelo.implantacao, atualizar: modelo.atualizar }, ajustes: [] };
          saida.setTitle = (t) => { saida.titulo = t; return saida; };
          saida.addMetaTag = (k, v) => { saida.metas[k] = v; return saida; };
          saida.setFaviconUrl = (u) => { saida.favicon = u; return saida; };
          saida.setXFrameOptionsMode = (m) => { saida.ajustes.push('xframe:' + m); return saida; };
          env.ultimaPagina = saida;
          return saida;
        };
        return modelo;
      },
    },
  };
  vm.createContext(contexto);
  vm.runInContext(codigoInstalador ?? fs.readFileSync(path.join(RAIZ, 'instalador', 'Codigo.gs'), 'utf8'), contexto, { filename: 'instalador/Codigo.gs' });
  env.ctx = contexto;
  return env;
}
