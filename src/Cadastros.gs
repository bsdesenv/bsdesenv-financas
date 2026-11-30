/* ================================================================
   Recorrências, cartões e importação
   ================================================================ */

/** Ano e mês no formato aaaamm (ex.: 202611), como número. */
function aaaamm_(v, nome) {
  var n = Number(v);
  if (v === null || v === undefined || v === '' || !isFinite(n) || Math.floor(n) !== n) throw new Error(nome + ' inválido: ' + v);
  var ano = Math.floor(n / 100);
  var mes = n % 100;
  if (ano < 1900 || ano > 2200 || mes < 1 || mes > 12) throw new Error(nome + ' inválido: ' + v);
  return n;
}

/** Sim/não vindo do app: vazio vale o padrão; 1, 0, true ou false. */
function flag_(v, padrao, nome) {
  if (v === null || v === undefined || v === '') return padrao;
  if (v === 1 || v === '1' || v === true) return 1;
  if (v === 0 || v === '0' || v === false) return 0;
  throw new Error(nome + ' inválido: ' + v);
}

/** Valida uma recorrência (cobrança mensal fixa) e devolve o registro pronto para a aba. */
function validarRec_(r, idsCategoria) {
  if (!r || typeof r !== 'object') throw new Error('recorrência vazia');
  var id = String(r.id);
  if (!RE_ID.test(id)) throw new Error('id de recorrência inválido');
  var descricao = texto_(r.descricao).trim().slice(0, 300);
  var valor = arred_(Number(r.valor));
  if (!isFinite(valor) || valor <= 0 || valor >= 1e9) throw new Error('valor inválido');
  var dia = (r.dia === null || r.dia === undefined || r.dia === '') ? null : inteiro_(r.dia, 1, 31, 'dia');
  var inicio = aaaamm_(r.inicio, 'início');
  var fim = (r.fim === null || r.fim === undefined || r.fim === '') ? null : aaaamm_(r.fim, 'fim');
  if (fim !== null && fim < inicio) throw new Error('fim anterior ao início');
  var ativa = flag_(r.ativa, 1, 'ativa');
  var automatico = flag_(r.automatico, 0, 'automático');
  var cid = String(r.categoriaId);
  if (!idsCategoria[cid]) throw new Error('categoria inexistente: ' + cid);
  return {
    id: id, categoriaId: cid, descricao: descricao, valor: valor, dia: dia,
    inicio: inicio, fim: fim, ativa: ativa, automatico: automatico,
  };
}

function salvarRec_(m, r) {
  var novo = validarRec_(r, mapaIds_(m.cats));
  var i = indice_(m.rec, 'id', novo.id);
  if (i >= 0) m.rec[i] = novo; else m.rec.push(novo);
  m.sujo.recorrencias = true;
}

/** Apaga a recorrência e as marcas "pular" dela. Id que não existe não é erro. */
function apagarRec_(m, id) {
  id = String(id);
  var i = indice_(m.rec, 'id', id);
  if (i >= 0) {
    m.rec.splice(i, 1);
    m.sujo.recorrencias = true;
  }
  apagarPulares_(m, [id]);
}

/** Valida um cartão de crédito e devolve o registro pronto para a aba. */
function validarCartao_(c) {
  if (!c || typeof c !== 'object') throw new Error('cartão vazio');
  var id = String(c.id);
  if (!/^k[a-z0-9]{10}$/.test(id)) throw new Error('id de cartão inválido');
  var nome = texto_(c.nome).trim().slice(0, 60);
  if (!nome) throw new Error('nome do cartão obrigatório');
  var fechamento = inteiro_(c.fechamento, 1, 31, 'fechamento');
  var vencimento = inteiro_(c.vencimento, 1, 31, 'vencimento');
  var limite = (c.limite === null || c.limite === undefined || c.limite === '') ? null : arred_(Number(c.limite));
  if (limite !== null && (!isFinite(limite) || limite <= 0 || limite >= 1e10)) throw new Error('limite inválido');
  var ativo = flag_(c.ativo, 1, 'ativo');
  return { id: id, nome: nome, fechamento: fechamento, vencimento: vencimento, limite: limite, ativo: ativo };
}

function salvarCartao_(m, c) {
  var novo = validarCartao_(c);
  var i = indice_(m.cartoes, 'id', novo.id);
  if (i >= 0) m.cartoes[i] = novo; else m.cartoes.push(novo);
  m.sujo.cartoes = true;
}

/** Apaga o cartão sem lançamentos. Com lançamentos, recusa: nada some em massa. */
function apagarCartao_(m, id) {
  id = String(id);
  var prefixo = id + '_';
  if (m.lanc.some(function (l) { return l.id.indexOf(prefixo) === 0; })) {
    throw new Error('O cartão tem lançamentos; arquive em vez de apagar.');
  }
  var i = indice_(m.cartoes, 'id', id);
  if (i >= 0) {
    m.cartoes.splice(i, 1);
    m.sujo.cartoes = true;
  }
}
/**
 * Importa um backup JSON (formato da versão 1 ou 2).
 * modo "substituir" troca tudo; "mesclar" acrescenta e atualiza pelo id.
 * Devolve um resumo do que foi aceito e do que foi ignorado (com motivos).
 */
function importar_(m, op) {
  if (op.confirmado !== true) throw new Error('a importação precisa ser confirmada');
  var d = op.dados;
  if (!d || !Array.isArray(d.categorias) || !d.anos || typeof d.anos !== 'object') {
    throw new Error('arquivo sem categorias ou anos');
  }
  var mesclar = op.modo === 'mesclar';

  var resumo = {
    categorias: { aceitas: 0, ignoradas: 0 },
    lancamentos: { aceitos: 0, ignorados: 0 },
    planos: { aceitos: 0, ignorados: 0 },
    recorrencias: { aceitas: 0, ignoradas: 0 },
    cartoes: { aceitas: 0, ignoradas: 0 },
    motivos: [],
  };
  function motivo_(texto) { if (resumo.motivos.length < 5) resumo.motivos.push(texto); }
  function msg_(e) { return String((e && e.message) || e); }

  var cats = [];
  d.categorias.forEach(function (c, i) {
    try {
      cats.push(validarCat_(c, i + 1));
      resumo.categorias.aceitas++;
    } catch (e) {
      resumo.categorias.ignoradas++;
      motivo_('categoria ' + ((c && typeof c === 'object' && c.id !== undefined) ? c.id : '#' + (i + 1)) + ': ' + msg_(e));
    }
  });
  if (!cats.length) throw new Error('o arquivo não tem categorias válidas');

  var ids = mapaIds_(mesclar ? m.cats.concat(cats) : cats);
  var lanc = [];
  var orc = [];
  Object.keys(d.anos).forEach(function (a) {
    var bloco = d.anos[a] || {};
    (bloco.lancamentos || []).forEach(function (l) {
      try {
        var item = Object.assign({}, l);
        if (!RE_ID.test(String(item.id))) item.id = 'i' + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
        lanc.push(validarLanc_(item, a, ids));
        resumo.lancamentos.aceitos++;
      } catch (e) {
        resumo.lancamentos.ignorados++;
        motivo_('lançamento ' + ((l && typeof l === 'object') ? l.id : '?') + ' (' + a + '): ' + msg_(e));
      }
    });
    var o = bloco.orcamento || {};
    Object.keys(o).forEach(function (cid) {
      if (!o[cid] || typeof o[cid] !== 'object') return;
      Object.keys(o[cid]).forEach(function (mes) {
        var rotulo = 'plano ' + cid + ' ' + a + '/' + mes;
        function ignora_(porque) { resumo.planos.ignorados++; motivo_(rotulo + ': ' + porque); }
        var bruto = o[cid][mes];
        if (bruto === null || bruto === undefined || bruto === '' || Number(bruto) === 0) return;
        var v = arred_(Number(bruto));
        var nMes = Number(mes);
        if (!ids[cid]) return ignora_('categoria inexistente');
        if (!(nMes >= 1 && nMes <= 12) || Math.floor(nMes) !== nMes) return ignora_('mês inválido');
        if (!isFinite(v) || v < 0 || v >= 1e9) return ignora_('valor inválido');
        orc.push({ ano: String(Number(a)), categoriaId: cid, mes: nMes, valor: v });
        resumo.planos.aceitos++;
      });
    });
  });

  var recs = [];
  (Array.isArray(d.recorrencias) ? d.recorrencias : []).forEach(function (r, i) {
    try {
      var rec = validarRec_(r, ids);
      var j = indice_(recs, 'id', rec.id);
      if (j >= 0) recs[j] = rec; else recs.push(rec);
      resumo.recorrencias.aceitas++;
    } catch (e) {
      resumo.recorrencias.ignoradas++;
      motivo_('recorrência ' + ((r && typeof r === 'object' && r.id !== undefined) ? r.id : '#' + (i + 1)) + ': ' + msg_(e));
    }
  });

  var cartoes = [];
  (Array.isArray(d.cartoes) ? d.cartoes : []).forEach(function (c, i) {
    try {
      var cartao = validarCartao_(c);
      var k = indice_(cartoes, 'id', cartao.id);
      if (k >= 0) cartoes[k] = cartao; else cartoes.push(cartao);
      resumo.cartoes.aceitas++;
    } catch (e) {
      resumo.cartoes.ignoradas++;
      motivo_('cartão ' + ((c && typeof c === 'object' && c.id !== undefined) ? c.id : '#' + (i + 1)) + ': ' + msg_(e));
    }
  });

  if (mesclar) {
    cats.forEach(function (c) {
      var i = indice_(m.cats, 'id', c.id);
      if (i >= 0) m.cats[i] = c; else m.cats.push(c);
    });
    lanc.forEach(function (l) {
      var i = indice_(m.lanc, 'id', l.id);
      if (i >= 0) m.lanc[i] = l; else m.lanc.push(l);
    });
    orc.forEach(function (o) { salvarOrc_(m, { ano: o.ano, categoriaId: o.categoriaId, mes: o.mes, valor: o.valor }); });
    recs.forEach(function (r) {
      var i = indice_(m.rec, 'id', r.id);
      if (i >= 0) m.rec[i] = r; else m.rec.push(r);
    });
    cartoes.forEach(function (c) {
      var i = indice_(m.cartoes, 'id', c.id);
      if (i >= 0) m.cartoes[i] = c; else m.cartoes.push(c);
    });
  } else {
    m.cats = cats;
    m.lanc = lanc;
    m.orc = orc;
    m.rec = recs;
    m.cartoes = cartoes;
    Object.keys(m.cfg).forEach(function (k) { if (ehMarca_(k) || ehFechado_(k) || ehPular_(k)) delete m.cfg[k]; });
  }
  var fechados = d.config && d.config.fechados;
  if (fechados && typeof fechados === 'object') {
    Object.keys(fechados).forEach(function (k) {
      var chave = 'fechado:' + k;
      var vf = valorFechado_(fechados[k]);
      if (!chaveFechadoOk_(chave) || vf === null) return motivo_('fechamento ' + k + ': inválido');
      if (mesclar && m.cfg[chave] !== undefined) return;
      m.cfg[chave] = vf;
    });
  }
  var marcas = d.config && d.config.marcas;
  if (marcas && typeof marcas === 'object') {
    var idsFinais = mapaIds_(m.cats);
    var idsRecFinais = m.rec.map(function (r) { return r.id; });
    Object.keys(marcas).forEach(function (k) {
      if (String(marcas[k]) !== '1') return;
      var mc = lerMarca_(k);
      var mp = lerPular_(k);
      if (mc && idsFinais[mc.categoriaId]) m.cfg[k] = '1';
      else if (mp && idsRecFinais.indexOf(mp.recId) >= 0) m.cfg[k] = '1';
    });
  }
  var guardar = d.config && texto_(d.config.categoriaGuardar).trim();
  var cGuardar = guardar ? m.cats[indice_(m.cats, 'id', guardar)] : null;
  var guardarOk = !!cGuardar && cGuardar.grupo !== 'renda';
  if (mesclar) {
    if (!m.cfg.categoriaGuardar && guardarOk) m.cfg.categoriaGuardar = guardar;
  } else if (guardarOk) {
    m.cfg.categoriaGuardar = guardar;
  } else if (m.cfg.categoriaGuardar && indice_(m.cats, 'id', m.cfg.categoriaGuardar) < 0) {
    delete m.cfg.categoriaGuardar;
  }
  var sobra = d.config && texto_(d.config.categoriaSobra).trim();
  if (sobra && ehRenda_(m, sobra) && (!mesclar || !m.cfg.categoriaSobra)) {
    m.cfg.categoriaSobra = sobra;
  } else if (m.cfg.categoriaSobra && !ehRenda_(m, m.cfg.categoriaSobra)) {
    delete m.cfg.categoriaSobra;
  }
  var nome = texto_(d.nome || d.titular).trim();
  var nomeAtual = m.cfg.nome || m.cfg.titular;
  if (nome && (!mesclar || !nomeAtual)) m.cfg.nome = nome.slice(0, 60);
  var tema = d.config && d.config.tema;
  if (!mesclar && TEMAS.indexOf(tema) >= 0) m.cfg.tema = tema;
  m.sujo.categorias = m.sujo.lancamentos = m.sujo.orcamento = m.sujo.recorrencias = m.sujo.cartoes = m.sujo.config = true;
  return resumo;
}
