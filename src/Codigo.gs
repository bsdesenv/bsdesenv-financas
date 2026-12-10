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

var VERSAO_APP = '3.11.4';
// Mesmo endereço de URL_INSTALADOR em TelaPlanilhaAjustes.html (um teste cobra a igualdade).
var URL_INSTALADOR = 'https://script.google.com/macros/s/AKfycbwjAGEw8zZ_ju1NImYSjU539npZRQPM48cl-tgJLugXVe0gxE0lkx_gKmEi3DIL6wFzZA/exec';
var URL_AJUDA_RECUPERACAO = 'https://github.com/bsdesenv/bsdesenv-financas/blob/main/docs/ATUALIZAR.md#se-o-app-não-abrir-depois-de-atualizar';
var ICONE_URL = 'https://raw.githubusercontent.com/bsdesenv/bsdesenv-financas/main/docs/img/icone-192.png';
var ICONES_BASE = 'https://raw.githubusercontent.com/bsdesenv/bsdesenv-financas/main/docs/img/';
var CORES = ['azul', 'verde', 'dourado', 'laranja', 'rosa'];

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

/** Servido pelo doGet: o azul continua no arquivo atual; as outras cores têm um PNG por instalação. */
function iconeDaCor_(cor) {
  return cor && cor !== 'azul' ? ICONES_BASE + 'icone-' + cor + '-192.png' : ICONE_URL;
}

/** Cor da página: a salva na planilha vence o parâmetro da URL, que vence o azul. */
function corDaPagina_(e) {
  var daUrl = e && e.parameter ? e.parameter.cor : '';
  return corValida_(corSalva_()) || corValida_(daUrl) || 'azul';
}

/** Serve o app. Os parâmetros da URL (atalhos) são lidos no navegador. Se montar a página falhar, devolve a página de recuperação. */
function doGet(e) {
  try {
    return HtmlService.createTemplateFromFile('Index').evaluate()
      .setTitle('Finanças')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content')
      .addMetaTag('mobile-web-app-capable', 'yes')
      .addMetaTag('apple-mobile-web-app-capable', 'yes')
      .setFaviconUrl(iconeDaCor_(corDaPagina_(e)));
  } catch (erro) {
    console.error('doGet falhou: ' + (erro && erro.stack ? erro.stack : erro));
    return paginaRecuperacao_(erro);
  }
}

/** Escapa texto para HTML (o erro vem do Apps Script e vai para a página). */
function escaparHtml_(texto) {
  return String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Página mínima, sem script, para quando o app não monta: aponta o instalador com o ID deste projeto. */
function paginaRecuperacao_(erro) {
  var instalador = URL_INSTALADOR + '?script=' + encodeURIComponent(ScriptApp.getScriptId());
  var detalhe = escaparHtml_(erro && erro.message ? erro.message : erro);
  var html = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>Finanças</title>' +
    '<style>body{font-family:system-ui,sans-serif;max-width:32rem;margin:2rem auto;padding:0 1rem;line-height:1.5;color:#1b1b1b}' +
    '.botao{display:inline-block;padding:.75rem 1.25rem;border-radius:.5rem;background:#1a73e8;color:#fff;text-decoration:none;font-weight:600}' +
    'details{margin-top:1.5rem;word-break:break-word}</style></head>' +
    '<body data-recuperacao="1"><h1>Finanças</h1>' +
    '<p>O app não conseguiu abrir. Seus dados na planilha estão intactos.</p>' +
    '<p>Use o instalador para corrigir: ele reinstala o código do app sem mexer na planilha.</p>' +
    '<p><a class="botao" href="' + escaparHtml_(instalador) + '" target="_blank" rel="noopener">Corrigir pelo instalador</a></p>' +
    '<p><a href="' + URL_AJUDA_RECUPERACAO + '" target="_blank" rel="noopener">Ver o passo a passo</a></p>' +
    '<details><summary>Detalhe do erro</summary><pre>' + detalhe + '</pre></details>' +
    '</body></html>';
  return HtmlService.createHtmlOutput(html).setTitle('Finanças').setFaviconUrl(ICONE_URL);
}

/** Usado pelo Index.html para juntar os arquivos de estilo e de script. */
function incluir(nome) {
  return HtmlService.createHtmlOutputFromFile(nome).getContent();
}

/* ================================================================
   API chamada pelo app (google.script.run)
   ================================================================ */

/**
 * Tudo o que o app precisa para abrir, como texto JSON. Antes de ler, garante a cópia da versão;
 * com a cópia falha, devolve `somenteLeitura` (o motivo) e `copiaAgora` quando acabou de copiar.
 */
function carregar() {
  var g = garantirCopia_(true);
  var dados = paraCliente_(lerModelo_(g.cfg));
  if (g.leitura) dados.somenteLeitura = g.motivo;
  if (g.agora || (!g.leitura && copiaRecente_())) dados.copiaAgora = true;
  return JSON.stringify(dados);
}

/** Versão do código publicado agora: o app aberto compara com a que carregou e percebe a atualização. */
function versaoServidor() { return VERSAO_APP; }

/** Consulta barata: só a revisão atual, para o app saber se há novidade. */
function estado() {
  var g = garantirCopia_(false);
  var r = { revisao: Number((g.cfg || lerConfig_()).revisao) || 0 };
  if (g.leitura) r.somenteLeitura = g.motivo;
  return r;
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
    var g = garantirCopia_(true);
    if (g.leitura) throw new Error(g.motivo);
    var m = lerModelo_(g.cfg);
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
