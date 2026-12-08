/* ================================================================
   Leitura e escrita das abas
   ================================================================ */

function planilha_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

/** Devolve a aba, criando-a com cabeçalho se ainda não existir. */
function aba_(nome) {
  var ss = planilha_();
  var aba = ss.getSheetByName(nome);
  if (!aba) {
    aba = ss.insertSheet(nome);
    aba.getRange(1, 1, 1, CABECALHOS[nome].length).setValues([CABECALHOS[nome]]).setFontWeight('bold');
    aba.setFrozenRows(1);
  }
  return aba;
}

/** Linhas de dados (sem o cabeçalho). */
function linhas_(nome) {
  return dadosAba_(aba_(nome), nome);
}

/** Como linhas_, mas para aba opcional: se ela não existe, devolve [] sem criá-la. */
function linhasOpcionais_(nome) {
  var aba = planilha_().getSheetByName(nome);
  return aba ? dadosAba_(aba, nome) : [];
}

function dadosAba_(aba, nome) {
  var ultima = aba.getLastRow();
  if (ultima < 2) return [];
  return aba.getRange(2, 1, ultima - 1, CABECALHOS[nome].length).getValues();
}

/**
 * Regrava os dados de uma aba numa única escrita e só depois limpa as linhas
 * que sobraram: nunca existe um momento em que a aba fica vazia.
 */
function escrever_(nome, matriz) {
  var aba = aba_(nome);
  var colunas = CABECALHOS[nome].length;
  var antes = Math.max(0, aba.getLastRow() - 1);
  if (matriz.length) aba.getRange(2, 1, matriz.length, colunas).setValues(matriz);
  if (antes > matriz.length) aba.getRange(2 + matriz.length, 1, antes - matriz.length, colunas).clearContent();
}

function lerConfig_() {
  var cfg = {};
  linhas_('config').forEach(function (l) {
    if (l[0] !== '' && l[0] !== null) cfg[String(l[0])] = texto_(l[1]);
  });
  return cfg;
}

/** Cor salva na config, sem criar a aba: o doGet é leitura pura. Falha vira vazio. */
function corSalva_() {
  try {
    var aba = planilha_().getSheetByName('config');
    if (!aba) return '';
    var ultima = aba.getLastRow();
    if (ultima < 2) return '';
    var linhas = aba.getRange(2, 1, ultima - 1, 2).getValues();
    for (var i = 0; i < linhas.length; i++) {
      if (String(linhas[i][0]) === 'cor') return String(linhas[i][1] || '');
    }
  } catch (e) { }
  return '';
}

function escreverConfig_(cfg) {
  escrever_('config', Object.keys(cfg).map(function (k) { return [k, celulaTexto_(cfg[k])]; }));
}

function lerModelo_() {
  var cats = linhas_('categorias')
    .filter(function (l) { return l[0] !== '' && l[0] !== null; })
    .map(function (l) {
      var grupo = String(l[2]);
      return {
        id: String(l[0]),
        nome: texto_(l[1]) || String(l[0]),
        grupo: GRUPOS.indexOf(grupo) >= 0 ? grupo : 'variavel',
        ordem: Number(l[3]) || 0,
      };
    });

  var lanc = linhas_('lancamentos')
    .filter(function (l) { return l[0] !== '' && l[0] !== null && l[1] !== '' && l[2] !== ''; })
    .map(function (l) {
      return {
        id: String(l[0]),
        ano: String(Number(l[1]) || l[1]),
        mes: Number(l[2]),
        dia: (l[3] === '' || l[3] === null) ? null : Number(l[3]),
        categoriaId: String(l[4]),
        descricao: texto_(l[5]),
        valor: arred_(num_(l[6])),
      };
    });

  var orc = linhas_('orcamento')
    .filter(function (l) { return l[1] !== '' && l[1] !== null; })
    .map(function (l) {
      return { ano: String(Number(l[0]) || l[0]), categoriaId: String(l[1]), mes: Number(l[2]), valor: arred_(num_(l[3])) };
    });

  var rec = linhasOpcionais_('recorrencias')
    .filter(function (l) { return l[0] !== '' && l[0] !== null; })
    .map(function (l) {
      return {
        id: String(l[0]),
        categoriaId: String(l[1]),
        descricao: texto_(l[2]),
        valor: arred_(num_(l[3])),
        dia: (l[4] === '' || l[4] === null) ? null : Number(l[4]),
        inicio: Number(l[5]),
        fim: (l[6] === '' || l[6] === null) ? null : Number(l[6]),
        ativa: flagLida_(l[7], 1),
        automatico: flagLida_(l[8], 0),
      };
    });

  var cartoes = linhasOpcionais_('cartoes')
    .filter(function (l) { return l[0] !== '' && l[0] !== null; })
    .map(function (l) {
      return {
        id: String(l[0]),
        nome: texto_(l[1]),
        fechamento: Number(l[2]),
        vencimento: Number(l[3]),
        limite: (l[4] === '' || l[4] === null) ? null : arred_(num_(l[4])),
        ativo: flagLida_(l[5], 1),
      };
    });

  var caixinha = linhasOpcionais_('caixinha')
    .filter(function (l) { return l[0] !== '' && l[0] !== null; })
    .map(function (l) {
      return {
        id: String(l[0]),
        ano: Number(l[1]),
        mes: Number(l[2]),
        dia: (l[3] === '' || l[3] === null) ? null : Number(l[3]),
        descricao: texto_(l[4]),
        valor: arred_(num_(l[5])),
      };
    });

  return { cfg: lerConfig_(), cats: cats, lanc: lanc, orc: orc, rec: rec, cartoes: cartoes, caixinha: caixinha, sujo: {} };
}

/** Sim/não da planilha: vazio vale o padrão; checkbox (true) e 1 valem 1. */
function flagLida_(v, padrao) {
  if (v === '' || v === null || v === undefined) return padrao;
  return (v === true || Number(v) === 1) ? 1 : 0;
}

function gravarModelo_(m) {
  if (m.sujo.categorias) {
    escrever_('categorias', m.cats.map(function (c) {
      return [c.id, celulaTexto_(c.nome), c.grupo, c.ordem];
    }));
  }
  if (m.sujo.lancamentos) {
    escrever_('lancamentos', m.lanc.map(function (l) {
      return [l.id, Number(l.ano), l.mes, l.dia === null ? '' : l.dia, l.categoriaId, celulaTexto_(l.descricao), l.valor];
    }));
  }
  if (m.sujo.orcamento) {
    escrever_('orcamento', m.orc.map(function (o) {
      return [Number(o.ano), o.categoriaId, o.mes, o.valor];
    }));
  }
  if (m.sujo.recorrencias) {
    escrever_('recorrencias', m.rec.map(function (r) {
      return [r.id, r.categoriaId, celulaTexto_(r.descricao), r.valor, r.dia === null ? '' : r.dia,
        r.inicio, r.fim === null ? '' : r.fim, r.ativa, r.automatico];
    }));
  }
  if (m.sujo.cartoes) {
    escrever_('cartoes', m.cartoes.map(function (c) {
      return [c.id, celulaTexto_(c.nome), c.fechamento, c.vencimento, c.limite === null ? '' : c.limite, c.ativo];
    }));
  }
  if (m.sujo.caixinha) {
    escrever_('caixinha', m.caixinha.map(function (c) {
      return [c.id, c.ano, c.mes, c.dia === null ? '' : c.dia, celulaTexto_(c.descricao), c.valor];
    }));
  }
  if (m.sujo.config) escreverConfig_(m.cfg);
  SpreadsheetApp.flush();
}

/** Identificador do projeto, para o app montar o link do editor ('' se não der). */
function idScript_() {
  try { return String(ScriptApp.getScriptId() || ''); } catch (e) { return ''; }
}

/** Endereço publicado do app, para o link "Recarregar" ('' se não der). */
function urlApp_() {
  try { return String(ScriptApp.getService().getUrl() || ''); } catch (e) { return ''; }
}

/** Formato que o app usa: lançamentos e planos agrupados por ano. */
function paraCliente_(m) {
  var anos = {};
  function ano_(a) {
    if (!anos[a]) anos[a] = { lancamentos: [], orcamento: {} };
    return anos[a];
  }
  m.lanc.forEach(function (l) {
    ano_(l.ano).lancamentos.push({
      id: l.id, mes: l.mes, dia: l.dia, categoriaId: l.categoriaId, descricao: l.descricao, valor: l.valor,
    });
  });
  m.orc.forEach(function (o) {
    var orc = ano_(o.ano).orcamento;
    if (!orc[o.categoriaId]) orc[o.categoriaId] = {};
    orc[o.categoriaId][String(o.mes)] = o.valor;
  });
  var ss = planilha_();
  return {
    versaoApp: VERSAO_APP,
    scriptId: idScript_(),
    urlApp: urlApp_(),
    planilha: { id: ss.getId(), nome: ss.getName(), url: ss.getUrl() },
    revisao: Number(m.cfg.revisao) || 0,
    nome: m.cfg.nome || m.cfg.titular || '',
    tema: TEMAS.indexOf(m.cfg.tema) >= 0 ? m.cfg.tema : 'auto',
    cor: corValida_(m.cfg.cor),
    marcas: marcas_(m.cfg, m.rec),
    fechados: fechados_(m.cfg),
    categoriaGuardar: m.cfg.categoriaGuardar || '',
    categoriaSobra: m.cfg.categoriaSobra || '',
    categoriaResgate: m.cfg.categoriaResgate || '',
    atualizadoEm: m.cfg.atualizadoEm || '',
    categorias: m.cats.slice().sort(function (a, b) { return a.ordem - b.ordem; }),
    recorrencias: m.rec.map(function (r) {
      return {
        id: r.id, categoriaId: r.categoriaId, descricao: r.descricao, valor: r.valor, dia: r.dia,
        inicio: r.inicio, fim: r.fim, ativa: r.ativa === 1, automatico: r.automatico === 1,
      };
    }),
    cartoes: m.cartoes.map(function (c) {
      return {
        id: c.id, nome: c.nome, fechamento: c.fechamento, vencimento: c.vencimento,
        limite: c.limite, ativo: c.ativo === 1,
      };
    }),
    caixinha: m.caixinha.map(function (c) {
      return { id: c.id, ano: c.ano, mes: c.mes, dia: c.dia, descricao: c.descricao, valor: c.valor };
    }),
    anos: anos,
  };
}
