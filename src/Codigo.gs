/** @OnlyCurrentDoc */
/**
 * bsdesenv-financas — servidor (Google Apps Script).
 *
 * A planilha é a fonte da verdade. O app envia operações (salvar, apagar), não a
 * base inteira; o servidor as aplica dentro de uma trava, sobre o que a planilha
 * tem naquele momento.
 *
 * Detalhes: docs/ARQUITETURA.md (Dados, Sincronização, Segurança).
 */

var VERSAO_APP = '3.7.12';
var ICONE_URL = 'https://raw.githubusercontent.com/bsdesenv/bsdesenv-financas/main/docs/img/icone-192.png';

var CABECALHOS = {
  lancamentos: ['id', 'ano', 'mes', 'dia', 'categoriaId', 'descricao', 'valor'],
  categorias: ['id', 'nome', 'grupo', 'ordem'],
  orcamento: ['ano', 'categoriaId', 'mes', 'valor'],
  config: ['chave', 'valor'],
  recorrencias: ['id', 'categoriaId', 'descricao', 'valor', 'dia', 'inicio', 'fim', 'ativa', 'automatico'],
  cartoes: ['id', 'nome', 'fechamento', 'vencimento', 'limite', 'ativo'],
  caixinha: ['id', 'ano', 'mes', 'dia', 'descricao', 'valor'],
};
var GRUPOS = ['fixo', 'variavel', 'renda'];
var TEMAS = ['auto', 'claro', 'escuro'];
var RE_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,59}$/;
var MAX_OPS = 500;

/* ================================================================
   Página
   ================================================================ */

/** Serve o app. Os parâmetros da URL (atalhos) são lidos no navegador. */
function doGet() {
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('Finanças')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content')
    .addMetaTag('mobile-web-app-capable', 'yes')
    .addMetaTag('apple-mobile-web-app-capable', 'yes')
    .setFaviconUrl(ICONE_URL);
}

/** Usado pelo Index.html para juntar os arquivos de estilo e de script. */
function incluir(nome) {
  return HtmlService.createHtmlOutputFromFile(nome).getContent();
}

/* ================================================================
   API chamada pelo app (google.script.run)
   ================================================================ */

/** Tudo o que o app precisa para abrir, como texto JSON. */
function carregar() {
  return JSON.stringify(paraCliente_(lerModelo_()));
}

/** Versão do código publicado agora: o app aberto compara com a que carregou e percebe a atualização. */
function versaoServidor() { return VERSAO_APP; }

/** Consulta barata: só a revisão atual, para o app saber se há novidade. */
function estado() {
  return { revisao: Number(lerConfig_().revisao) || 0 };
}

/**
 * Aplica uma lista de operações e devolve a nova revisão.
 * Se o app estava desatualizado (outra aba ou aparelho gravou antes), ou se
 * alguma operação foi recusada, devolve também os dados completos para o app
 * se realinhar.
 */
function sincronizar(revisaoCliente, opsTexto) {
  var ops = JSON.parse(opsTexto || '[]');
  if (!Array.isArray(ops)) throw new Error('Formato inválido: era esperada uma lista de operações.');
  if (ops.length > MAX_OPS) throw new Error('Muitas operações de uma vez (máximo ' + MAX_OPS + ').');

  var trava = LockService.getScriptLock();
  trava.waitLock(25000);
  try {
    var m = lerModelo_();
    var revAntes = Number(m.cfg.revisao) || 0;
    var rejeitadas = [];
    var aplicadas = 0;
    var importou = false;
    var importacao = null;

    ops.forEach(function (op, i) {
      try {
        var ret = aplicarOp_(m, op);
        aplicadas++;
        if (op && op.t === 'importar') { importou = true; importacao = ret || null; }
      } catch (e) {
        rejeitadas.push({ i: i, motivo: String((e && e.message) || e) });
      }
    });

    if (aplicadas) {
      m.cfg.revisao = String(revAntes + 1);
      m.cfg.atualizadoEm = new Date().toISOString();
      m.sujo.config = true;
      gravarModelo_(m);
    }

    var resposta = { revisao: Number(m.cfg.revisao) || 0, aplicadas: aplicadas, rejeitadas: rejeitadas };
    if (importacao) resposta.importacao = importacao;
    if (Number(revisaoCliente) !== revAntes || rejeitadas.length || importou) {
      resposta.dados = JSON.stringify(paraCliente_(m));
    }
    return JSON.stringify(resposta);
  } finally {
    trava.releaseLock();
  }
}

/**
 * Gatilho simples: edição feita à mão nas abas de dados aumenta a revisão,
 * para o app aberto perceber e recarregar.
 */
function onEdit(e) {
  try {
    var nome = e && e.range && e.range.getSheet().getName();
    if (!nome || !CABECALHOS[nome] || nome === 'config') return;
    var cfg = lerConfig_();
    cfg.revisao = String((Number(cfg.revisao) || 0) + 1);
    escreverConfig_(cfg);
  } catch (err) {
    // gatilho simples não tem onde avisar; o app recarrega na próxima abertura
  }
}
