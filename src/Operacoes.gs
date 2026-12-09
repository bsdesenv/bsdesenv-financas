/* ================================================================
   Operações
   ================================================================ */

function aplicarOp_(m, op) {
  if (!op || typeof op !== 'object') throw new Error('operação vazia');
  switch (op.t) {
    case 'lanc': return salvarLanc_(m, op.l);
    case 'lanc-': return apagarLanc_(m, op.id);
    case 'cat': return salvarCat_(m, op.c);
    case 'cat-': return apagarCat_(m, op.id);
    case 'orc': return salvarOrc_(m, op);
    case 'rec': return salvarRec_(m, op.r);
    case 'rec-': return apagarRec_(m, op.id);
    case 'cartao': return salvarCartao_(m, op.c);
    case 'cartao-': return apagarCartao_(m, op.id);
    case 'caixinha': return salvarCaixinha_(m, op.e);
    case 'caixinha-': return apagarCaixinha_(m, op.id);
    case 'cfg': return salvarCfg_(m, op.k, op.v);
    case 'importar': return importar_(m, op);
    default: throw new Error('operação desconhecida: ' + op.t);
  }
}

function validarLanc_(l, ano, idsCategoria) {
  if (!l || typeof l !== 'object') throw new Error('lançamento vazio');
  var id = String(l.id);
  if (!RE_ID.test(id)) throw new Error('id de lançamento inválido');
  var a = inteiro_(ano, 1900, 2200, 'ano');
  var mes = inteiro_(l.mes, 1, 12, 'mês');
  var dia = (l.dia === null || l.dia === undefined || l.dia === '') ? null : inteiro_(l.dia, 1, 31, 'dia');
  if (dia !== null && dia > diasNoMes_(a, mes)) throw new Error('dia inválido para o mês: ' + dia);
  var cid = String(l.categoriaId);
  if (!idsCategoria[cid]) throw new Error('categoria inexistente: ' + cid);
  var valor = arred_(Number(l.valor));
  if (!isFinite(valor) || valor === 0 || Math.abs(valor) >= 1e9) throw new Error('valor inválido');
  return {
    id: id, ano: String(a), mes: mes, dia: dia, categoriaId: cid,
    descricao: texto_(l.descricao).trim().slice(0, 300), valor: valor,
  };
}

function mapaIds_(cats) {
  var ids = {};
  cats.forEach(function (c) { ids[c.id] = true; });
  return ids;
}

/**
 * Vínculo do guardado confirmado da meta: entrada g<idDoLançamento> na caixinha.
 * Só um lançamento novo na categoria de economia cria; um vínculo existente acompanha a edição
 * e sai quando a categoria muda, o valor fica ≤ 0 ou o lançamento é apagado.
 */
function idGuardadoCaixinha_(idLanc) { return 'g' + String(idLanc); }
function ehGuardadoCaixinha_(id) { return /^g/.test(String(id)); }
function entradaGuardadoCaixinha_(l) {
  return {
    id: idGuardadoCaixinha_(l.id), ano: Number(l.ano), mes: Number(l.mes),
    dia: (l.dia === null || l.dia === undefined || l.dia === '') ? null : Number(l.dia),
    descricao: texto_(l.descricao).trim() || 'Guardado da meta', valor: Number(l.valor),
  };
}
function aplicarGuardadoCaixinha_(caixinha, gid, antes, depois) {
  var lista = (caixinha || []).slice();
  var id = String((antes && antes.id) || (depois && depois.id) || '');
  if (!id) return lista;
  var chave = idGuardadoCaixinha_(id);
  var i = indice_(lista, 'id', chave);
  var tinha = i >= 0;
  var novo = null;
  if (depois) {
    var positiva = Number(depois.valor) > 0;
    if (tinha) {
      if (antes && String(antes.categoriaId) === String(depois.categoriaId) && positiva) novo = entradaGuardadoCaixinha_(depois);
    } else if (!antes && gid && String(depois.categoriaId) === String(gid) && positiva) {
      novo = entradaGuardadoCaixinha_(depois);
    }
  }
  if (novo) {
    if (tinha) lista[i] = novo; else lista.push(novo);
  } else if (tinha) {
    lista.splice(i, 1);
  }
  return lista;
}
/** Aplica a lista nova da caixinha e recusa se o saldo corrido ficaria negativo. */
function sincronizarGuardadoCaixinha_(m, antes, depois) {
  var gid = m.cfg.categoriaGuardar || '';
  var nova = aplicarGuardadoCaixinha_(m.caixinha, gid, antes, depois);
  var rs = resgatesCaixinha_(m.lanc, m.cfg.categoriaResgate);
  if (!caixinhaAceita_({ caixinha: m.caixinha, resgates: rs }, { caixinha: nova, resgates: rs })) {
    throw new Error('a caixinha não tem saldo para essa alteração; ajuste os resgates antes');
  }
  if (JSON.stringify(nova) !== JSON.stringify(m.caixinha)) {
    m.caixinha = nova;
    m.sujo.caixinha = true;
  }
}

function salvarLanc_(m, l) {
  var novo = validarLanc_(l, l && l.ano, mapaIds_(m.cats));
  var cr = m.cfg.categoriaResgate;
  if (cr && novo.categoriaId === cr) {
    if (!(novo.valor > 0)) throw new Error('o resgate da caixinha precisa ser positivo');
    if (!caixinhaAceita_({ caixinha: m.caixinha, resgates: resgatesCaixinha_(m.lanc, cr) }, { caixinha: m.caixinha, resgates: resgatesCaixinha_(listaCom_(m.lanc, novo), cr) })) {
      throw new Error('o resgate deixaria o saldo da caixinha negativo em alguma data');
    }
  }
  if (m.cfg.categoriaGuardar && novo.categoriaId === m.cfg.categoriaGuardar && !(novo.valor > 0)) {
    throw new Error('a categoria de economia não aceita valor negativo; use o resgate da caixinha');
  }
  var i = indice_(m.lanc, 'id', novo.id);
  var antes = i >= 0 ? m.lanc[i] : null;
  sincronizarGuardadoCaixinha_(m, antes, novo);
  if (i >= 0) m.lanc[i] = novo; else m.lanc.push(novo);
  m.sujo.lancamentos = true;
}

function apagarLanc_(m, id) {
  var i = indice_(m.lanc, 'id', String(id));
  if (i < 0) return;
  var antes = m.lanc[i];
  sincronizarGuardadoCaixinha_(m, antes, null);
  m.lanc.splice(i, 1);
  m.sujo.lancamentos = true;
}

function validarCat_(c, ordemPadrao) {
  if (!c || typeof c !== 'object') throw new Error('categoria vazia');
  var id = String(c.id);
  if (!RE_ID.test(id)) throw new Error('id de categoria inválido');
  var nome = texto_(c.nome).trim().slice(0, 60);
  if (!nome) throw new Error('nome de categoria vazio');
  var grupo = String(c.grupo);
  if (GRUPOS.indexOf(grupo) < 0) throw new Error('grupo inválido: ' + grupo);
  var ordem = Number(c.ordem);
  return { id: id, nome: nome, grupo: grupo, ordem: isFinite(ordem) ? ordem : ordemPadrao };
}

function salvarCat_(m, c) {
  var maior = m.cats.reduce(function (mx, x) { return Math.max(mx, x.ordem); }, 0);
  var nova = validarCat_(c, maior + 1);
  var i = indice_(m.cats, 'id', nova.id);
  if (i >= 0 && m.cats[i].grupo !== nova.grupo) {
    var antes = m.cats[i].grupo;
    if (nova.grupo === 'renda' && m.cfg.categoriaGuardar === nova.id) {
      throw new Error('a categoria de economia não pode virar renda');
    }
    if (nova.grupo !== 'renda' && m.cfg.categoriaSobra === nova.id) {
      throw new Error('a categoria da sobra transportada precisa ser de renda');
    }
    if (nova.grupo !== 'renda' && m.cfg.categoriaResgate === nova.id) {
      throw new Error('a categoria do resgate da caixinha precisa ser de renda');
    }
    if ((antes === 'renda') !== (nova.grupo === 'renda')) {
      var usada = m.lanc.some(function (l) { return l.categoriaId === nova.id; });
      if (usada) throw new Error('a categoria tem lançamentos e não pode mudar entre renda e gasto');
    }
  }
  if (i >= 0) m.cats[i] = nova; else m.cats.push(nova);
  m.sujo.categorias = true;
}

function apagarCat_(m, id) {
  id = String(id);
  var usada = m.lanc.some(function (l) { return l.categoriaId === id; });
  if (m.cfg.categoriaGuardar && m.cfg.categoriaGuardar === id) throw new Error('a categoria de economia não pode ser apagada');
  if (m.cfg.categoriaSobra && m.cfg.categoriaSobra === id) throw new Error('a categoria da sobra transportada não pode ser apagada');
  if (m.cfg.categoriaResgate && m.cfg.categoriaResgate === id) throw new Error('a categoria do resgate da caixinha não pode ser apagada');
  if (usada) throw new Error('a categoria tem lançamentos e não pode ser apagada');
  var recsCat = m.rec.filter(function (r) { return r.categoriaId === id; });
  if (recsCat.length) {
    m.rec = m.rec.filter(function (r) { return r.categoriaId !== id; });
    m.sujo.recorrencias = true;
    apagarPulares_(m, recsCat.map(function (r) { return r.id; }));
  }
  var i = indice_(m.cats, 'id', id);
  if (i < 0) return;
  m.cats.splice(i, 1);
  m.sujo.categorias = true;
  var antes = m.orc.length;
  m.orc = m.orc.filter(function (o) { return o.categoriaId !== id; });
  if (m.orc.length !== antes) m.sujo.orcamento = true;
}

function salvarOrc_(m, op) {
  var ano = String(inteiro_(op.ano, 1900, 2200, 'ano'));
  var mes = inteiro_(op.mes, 1, 12, 'mês');
  var cid = String(op.categoriaId);
  if (!mapaIds_(m.cats)[cid]) throw new Error('categoria inexistente: ' + cid);
  if (m.cfg.categoriaResgate && cid === m.cfg.categoriaResgate) throw new Error('a categoria do resgate da caixinha não tem plano');
  var vazio = op.valor === null || op.valor === undefined || op.valor === '' || Number(op.valor) === 0;
  var valor = vazio ? 0 : arred_(Number(op.valor));
  if (!vazio && (!isFinite(valor) || valor < 0 || valor >= 1e9)) throw new Error('valor de plano inválido');

  var i = -1;
  for (var k = 0; k < m.orc.length; k++) {
    var o = m.orc[k];
    if (o.ano === ano && o.categoriaId === cid && o.mes === mes) { i = k; break; }
  }
  if (vazio) {
    if (i >= 0) m.orc.splice(i, 1);
  } else if (i >= 0) {
    m.orc[i].valor = valor;
  } else {
    m.orc.push({ ano: ano, categoriaId: cid, mes: mes, valor: valor });
  }
  m.sujo.orcamento = true;
}

/** Marca "encerrada": categoria dada como resolvida num mês (chave na aba config). */
var RE_MARCA = /^encerrada:(\d{4})-(0[1-9]|1[0-2]):([A-Za-z0-9][A-Za-z0-9_-]{0,59})$/;

/** A chave parece uma marca (mesmo que o formato esteja errado)? */
function ehMarca_(chave) {
  return typeof chave === 'string' && chave.indexOf('encerrada:') === 0;
}

/** Interpreta uma chave de marca: { ano, mes, categoriaId } ou null se não for válida. */
function lerMarca_(chave) {
  var r = RE_MARCA.exec(String(chave));
  if (!r) return null;
  var ano = Number(r[1]);
  if (ano < 1900 || ano > 2200) return null;
  return { ano: ano, mes: Number(r[2]), categoriaId: r[3] };
}

/** Marca "pular": esta recorrência não vem só neste mês (chave na aba config). */
var RE_PULAR = /^pular:(\d{4})-(0[1-9]|1[0-2]):([A-Za-z0-9][A-Za-z0-9_-]{0,59})$/;

/** A chave parece uma marca "pular" (mesmo que o formato esteja errado)? */
function ehPular_(chave) {
  return typeof chave === 'string' && chave.indexOf('pular:') === 0;
}

/** Interpreta uma chave "pular": { ano, mes, recId } ou null se não for válida. */
function lerPular_(chave) {
  var r = RE_PULAR.exec(String(chave));
  if (!r) return null;
  var ano = Number(r[1]);
  if (ano < 1900 || ano > 2200) return null;
  return { ano: ano, mes: Number(r[2]), recId: r[3] };
}

/** Todas as marcas presentes na configuração: { chave: '1' }. As "pular" só valem com a recorrência existente. */
function marcas_(cfg, recs) {
  var out = {};
  var idsRec = (recs || []).map(function (r) { return r.id; });
  Object.keys(cfg).forEach(function (k) {
    if (cfg[k] !== '1') return;
    if (ehMarca_(k) && lerMarca_(k)) out[k] = '1';
    else if (ehPular_(k) && lerPular_(k) && idsRec.indexOf(lerPular_(k).recId) >= 0) out[k] = '1';
  });
  return out;
}

/** Apaga as marcas "pular" das recorrências dadas (ids). */
function apagarPulares_(m, ids) {
  var apagou = false;
  Object.keys(m.cfg).forEach(function (k) {
    var p = ehPular_(k) ? lerPular_(k) : null;
    if (p && ids.indexOf(p.recId) >= 0) {
      delete m.cfg[k];
      apagou = true;
    }
  });
  if (apagou) m.sujo.config = true;
}

/** Fechamento do mês: chave "fechado:AAAA-MM", valor = sobra realizada (texto numérico). */
var RE_FECHADO = /^fechado:(\d{4})-(0[1-9]|1[0-2])$/;
var RE_VALOR_FECHADO = /^-?\d{1,9}(\.\d{1,2})?$/;

/** A chave parece um fechamento (mesmo que o formato esteja errado)? */
function ehFechado_(chave) {
  return typeof chave === 'string' && chave.indexOf('fechado:') === 0;
}

/** A chave é um fechamento válido (formato e ano entre 1900 e 2200)? */
function chaveFechadoOk_(chave) {
  var r = RE_FECHADO.exec(String(chave));
  if (!r) return false;
  var ano = Number(r[1]);
  return ano >= 1900 && ano <= 2200;
}

/** Valor do fechamento como texto válido, ou null. */
function valorFechado_(v) {
  if (typeof v === 'number' && isFinite(v)) v = String(v);
  if (typeof v !== 'string') return null;
  return RE_VALOR_FECHADO.test(v) ? v : null;
}

/** Todos os fechamentos válidos da configuração: { 'AAAA-MM': 'valor' }. */
function fechados_(cfg) {
  var out = {};
  Object.keys(cfg).forEach(function (k) {
    if (ehFechado_(k) && chaveFechadoOk_(k) && valorFechado_(cfg[k]) !== null) out[k.slice(8)] = cfg[k];
  });
  return out;
}

function salvarCfg_(m, chave, valor) {
  if (ehFechado_(chave)) {
    if (!chaveFechadoOk_(chave)) throw new Error('fechamento inválido: ' + chave);
    if (valor === '' || valor === null || valor === undefined) {
      delete m.cfg[chave];
    } else {
      var vf = valorFechado_(valor);
      if (vf === null) throw new Error('valor de fechamento inválido');
      m.cfg[chave] = vf;
    }
  } else if (ehMarca_(chave)) {
    var marca = lerMarca_(chave);
    if (!marca) throw new Error('marca inválida: ' + chave);
    var vazio = valor === '' || valor === null || valor === undefined || valor === false || valor === 0;
    if (vazio) {
      delete m.cfg[chave];
    } else if (valor === '1' || valor === true || valor === 1) {
      if (!mapaIds_(m.cats)[marca.categoriaId]) throw new Error('categoria inexistente: ' + marca.categoriaId);
      m.cfg[chave] = '1';
    } else {
      throw new Error('valor de marca inválido');
    }
  } else if (ehPular_(chave)) {
    var pular = lerPular_(chave);
    if (!pular) throw new Error('marca inválida: ' + chave);
    var vazioPular = valor === '' || valor === null || valor === undefined || valor === false || valor === 0;
    if (vazioPular) {
      delete m.cfg[chave];
    } else if (valor === '1' || valor === true || valor === 1) {
      if (indice_(m.rec, 'id', pular.recId) < 0) throw new Error('recorrência inexistente: ' + pular.recId);
      m.cfg[chave] = '1';
    } else {
      throw new Error('valor de marca inválido');
    }
  } else if (chave === 'nome') {
    m.cfg.nome = texto_(valor).trim().slice(0, 60);
  } else if (chave === 'categoriaGuardar') {
    var v = texto_(valor).trim();
    if (!v) {
      delete m.cfg.categoriaGuardar;
    } else {
      var ic = indice_(m.cats, 'id', v);
      if (ic < 0 || m.cats[ic].grupo === 'renda') throw new Error('categoria de economia inválida: ' + v);
      m.cfg.categoriaGuardar = v;
    }
  } else if (chave === 'categoriaSobra') {
    var vs = texto_(valor).trim();
    if (!vs) {
      delete m.cfg.categoriaSobra;
    } else {
      if (!ehRenda_(m, vs)) throw new Error('categoria da sobra inválida: ' + vs);
      m.cfg.categoriaSobra = vs;
    }
  } else if (chave === 'categoriaResgate') {
    var vr = texto_(valor).trim();
    if (!vr) {
      delete m.cfg.categoriaResgate;
    } else {
      if (!ehRenda_(m, vr)) throw new Error('categoria do resgate inválida: ' + vr);
      if (m.orc.some(function (o) { return o.categoriaId === vr; }) || m.rec.some(function (r) { return r.categoriaId === vr; })) {
        throw new Error('a categoria do resgate da caixinha não pode ter plano nem recorrência');
      }
      var resgatesNovos = resgatesCaixinha_(m.lanc, vr);
      if (resgatesNovos.some(function (l) { return !(l.valor > 0); })) throw new Error('a categoria tem lançamento negativo e não serve de resgate');
      if (!saldoCorridoOk_(m.caixinha, resgatesNovos)) throw new Error('os lançamentos da categoria deixariam o saldo da caixinha negativo em alguma data');
      m.cfg.categoriaResgate = vr;
    }
  } else if (chave === 'tema') {
    if (TEMAS.indexOf(valor) < 0) throw new Error('tema inválido');
    m.cfg.tema = valor;
  } else if (chave === 'cor') {
    var vcor = corValida_(valor);
    if (!vcor) throw new Error('cor inválida');
    m.cfg.cor = vcor;
  } else {
    throw new Error('configuração desconhecida: ' + chave);
  }
  m.sujo.config = true;
}
