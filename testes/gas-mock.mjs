/**
 * Imitação mínima das APIs do Google Apps Script usadas pelo src/Codigo.gs,
 * para rodar o servidor de verdade dentro do Node (testes e harness do navegador).
 *
 * A planilha falsa imita o que importa do Google Sheets:
 *  - texto que parece número vira número ao ser gravado;
 *  - texto que começa com "=" vira fórmula (aqui marcado como "#FORMULA#...");
 *  - texto que começa com apóstrofo é guardado como texto, sem o apóstrofo.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SRC = path.join(RAIZ, 'src');

/** Arquivos do servidor na mesma ordem em que o projeto Apps Script os carrega. */
export const ARQUIVOS_SERVIDOR = ['Codigo.gs', 'Dados.gs', 'Operacoes.gs', 'Cadastros.gs', 'Utilidades.gs'];

function comoSheets(v) {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'string') return v;
  if (v.startsWith('=')) return '#FORMULA#' + v;
  if (v.startsWith("'")) return v.slice(1);
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v;
}

export function criarPlanilha(abasIniciais = {}) {
  const abas = new Map();

  /** Contadores de custo: leituras e gravações feitas pelo servidor (não mudam o comportamento). */
  const contagem = { leituras: 0, gravacoes: 0, linhasLidas: 0, linhasGravadas: 0, abasGravadas: {} };
  const zerarContagem = () => {
    contagem.leituras = contagem.gravacoes = contagem.linhasLidas = contagem.linhasGravadas = 0;
    for (const nome of Object.keys(contagem.abasGravadas)) delete contagem.abasGravadas[nome];
  };
  /** Conta uma gravação de `linhas` linhas na aba `a` (setValues e clearContent). */
  const contar = (a, linhas) => {
    contagem.gravacoes++;
    contagem.linhasGravadas += linhas;
    contagem.abasGravadas[a.nome] = (contagem.abasGravadas[a.nome] || 0) + 1;
  };

  for (const [nome, linhas] of Object.entries(abasIniciais)) {
    abas.set(nome, { nome, dados: linhas.map((l) => l.map(comoSheets)) });
  }

  function faixa(a, r, c, nr, nc) {
    const f = {
      getValues: () => {
        contagem.leituras++;
        contagem.linhasLidas += nr;
        return Array.from({ length: nr }, (_, i) =>
          Array.from({ length: nc }, (_, j) => {
            const v = (a.dados[r - 1 + i] || [])[c - 1 + j];
            return v === undefined || v === null ? '' : v;
          }));
      },
      setValues: (m) => {
        if (m.length !== nr || m.some((l) => l.length !== nc)) throw new Error(`setValues: dimensões ${m.length}x${m[0]?.length} ≠ ${nr}x${nc}`);
        contar(a, nr);
        m.forEach((l, i) => {
          const linha = a.dados[r - 1 + i] || (a.dados[r - 1 + i] = []);
          l.forEach((v, j) => { linha[c - 1 + j] = comoSheets(v); });
        });
        return f;
      },
      clearContent: () => {
        contar(a, nr);
        for (let i = 0; i < nr; i++) {
          const linha = a.dados[r - 1 + i];
          if (linha) for (let j = 0; j < nc; j++) linha[c - 1 + j] = '';
        }
        return f;
      },
      setFontWeight: () => f,
      setNumberFormat: () => f,
      getSheet: () => folha(a),
    };
    return f;
  }

  function folha(a) {
    return {
      getName: () => a.nome,
      getLastRow: () => {
        let n = a.dados.length;
        while (n > 0 && (a.dados[n - 1] || []).every((v) => v === '' || v === null || v === undefined)) n--;
        return n;
      },
      getRange: (r, c, nr = 1, nc = 1) => faixa(a, r, c, nr, nc),
      setFrozenRows: () => {},
      appendRow: (l) => { a.dados.push(l.map(comoSheets)); },
    };
  }

  /** Cópias feitas por Spreadsheet.copy e falhas a injetar (`falhas.copia`, `falhas.trava`, `falhas.cache`: texto do erro). */
  const copias = [];
  const falhas = { copia: null, trava: null, cache: null };
  /** Ordem de `flush` e de trava solta, para o teste conferir a gravação antes de soltar. */
  const eventos = [];
  /** Cache do script: put/get com validade em segundos. `avancoMs` adianta o relógio do cache para expirar a marca. */
  const cache = { itens: new Map(), avancoMs: 0, agora: () => Date.now() + cache.avancoMs };
  const ss = {
    getSheets: () => [...abas.values()].map(folha),
    getSpreadsheetTimeZone: () => 'America/Sao_Paulo',
    copy: (nome) => {
      if (falhas.copia) throw new Error(falhas.copia);
      const id = 'copia-' + (copias.length + 1);
      copias.push({ nome, id, abas: [...abas.entries()].map(([n, a]) => [n, a.dados.map((l) => [...l])]) });
      return { getId: () => id, getName: () => nome };
    },
    getSheetByName: (n) => (abas.has(n) ? folha(abas.get(n)) : null),
    insertSheet: (n) => { abas.set(n, { nome: n, dados: [] }); return folha(abas.get(n)); },
    getId: () => 'planilha-de-teste',
    getName: () => 'Finanças (teste)',
    getUrl: () => 'https://docs.google.com/spreadsheets/d/planilha-de-teste/edit',
  };

  /** Linhas de dados (sem cabeçalho) de uma aba, para conferência nos testes. */
  const ler = (nome) => {
    const a = abas.get(nome);
    if (!a) return [];
    const n = folha(a).getLastRow();
    return a.dados.slice(1, n);
  };
  return { ss, abas, ler, contagem, zerarContagem, copias, falhas, eventos, cache };
}

function avaliarTemplate(html, incluir) {
  return html.replace(/<\?!=\s*incluir\('(\w+)'\);?\s*\?>/g, (_, arq) => incluir(arq));
}

/** Carrega os arquivos do servidor num contexto isolado, com as APIs falsas. */
// opcoes.codigo: texto do servidor no lugar dos arquivos de src/.
// opcoes.html: { nome: texto } — só esses arquivos HTML existem, como num projeto instalado; os
//   outros dão o mesmo erro do Apps Script. Sem ele, lê de src/.
// opcoes.planilha: uma planilha de criarPlanilha já usada por outro servidor (versão anterior).
export function criarServidor(abasIniciais = {}, opcoes = {}) {
  const planilha = opcoes.planilha ?? criarPlanilha(abasIniciais);
  planilha.travas ??= [];
  const lerHtml = (n) => {
    if (!opcoes.html) return fs.readFileSync(path.join(SRC, n + '.html'), 'utf8');
    if (!Object.hasOwn(opcoes.html, n)) throw new Error(`Nenhum arquivo HTML com o nome ${n} foi encontrado.`);
    return opcoes.html[n];
  };
  const meta = [];
  const saida = (conteudo) => {
    const o = {
      getContent: () => conteudo,
      setTitle: (t) => { o.titulo = t; return o; },
      addMetaTag: (n, v) => { meta.push([n, v]); return o; },
      setFaviconUrl: (u) => { o.favicon = u; return o; },
      setXFrameOptionsMode: () => o,
    };
    return o;
  };
  const ctx = {
    console,
    SpreadsheetApp: { getActiveSpreadsheet: () => planilha.ss, flush: () => { planilha.eventos.push('flush'); } },
    CacheService: {
      getScriptCache: () => {
        const c = planilha.cache;
        return {
          put: (chave, valor, segundos) => {
            if (planilha.falhas.cache) throw new Error(planilha.falhas.cache);
            c.itens.set(chave, { valor: String(valor), ate: c.agora() + segundos * 1000 });
          },
          get: (chave) => {
            if (planilha.falhas.cache) throw new Error(planilha.falhas.cache);
            const i = c.itens.get(chave);
            if (!i) return null;
            if (c.agora() >= i.ate) { c.itens.delete(chave); return null; }
            return i.valor;
          },
        };
      },
    },
    LockService: {
      getScriptLock: () => ({ waitLock: () => {}, tryLock: () => true, releaseLock: () => {} }),
      getDocumentLock: () => {
        const trava = { presa: false };
        planilha.travas.push(trava);
        return {
          waitLock: () => { if (planilha.falhas.trava) throw new Error(planilha.falhas.trava); trava.presa = true; },
          releaseLock: () => { trava.presa = false; planilha.eventos.push('solta'); },
        };
      },
    },
    ScriptApp: {
      getScriptId: () => 'ID_DO_PROJETO_DE_TESTE',
      getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/ID_DA_IMPLANTACAO_DE_TESTE/exec' }),
    },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      formatDate: (d, _fuso, formato) => {
        const dois = (n) => String(n).padStart(2, '0');
        return formato === 'dd/MM/yyyy' ? `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}` : d.toISOString();
      },
    },
    HtmlService: {
      createHtmlOutput: (html) => saida(html),
      createHtmlOutputFromFile: (n) => saida(lerHtml(n)),
      createTemplateFromFile: (n) => {
        const html = lerHtml(n);
        return { evaluate: () => saida(avaliarTemplate(html, (arq) => ctx.incluir(arq))) };
      },
    },
  };
  vm.createContext(ctx);
  const codigo = opcoes.codigo ?? ARQUIVOS_SERVIDOR.map((nome) => fs.readFileSync(path.join(SRC, nome), 'utf8')).join('\n');
  vm.runInContext(codigo, ctx, { filename: 'Codigo.gs' });
  return { ctx, planilha, meta, contagem: planilha.contagem, zerarContagem: planilha.zerarContagem };
}

/** Converte um JSON de backup (v1 ou v2) em linhas de abas no formato da v1. */
export function abasDoBackup(d) {
  const lanc = [['id', 'ano', 'mes', 'dia', 'categoriaId', 'descricao', 'valor']];
  const orc = [['ano', 'categoriaId', 'mes', 'valor']];
  for (const [ano, bloco] of Object.entries(d.anos)) {
    for (const l of bloco.lancamentos || []) lanc.push([l.id, ano, l.mes, l.dia ?? '', l.categoriaId, l.descricao || '', l.valor]);
    for (const [cid, meses] of Object.entries(bloco.orcamento || {})) {
      for (const [mes, v] of Object.entries(meses)) orc.push([ano, cid, Number(mes), v]);
    }
  }
  return {
    lancamentos: lanc,
    categorias: [['id', 'nome', 'grupo', 'ordem'], ...d.categorias.map((c) => [c.id, c.nome, c.grupo, c.ordem])],
    orcamento: orc,
    config: [['chave', 'valor'], ['titular', d.titular || d.nome || ''], ['atualizadoEm', d.atualizadoEm || ''], ['versao', '1']],
  };
}
