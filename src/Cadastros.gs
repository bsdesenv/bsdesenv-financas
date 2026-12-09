/* ================================================================
   Recorrências, cartões, caixinha e importação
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
  if (m.cfg.categoriaResgate && novo.categoriaId === m.cfg.categoriaResgate) {
    throw new Error('a categoria do resgate da caixinha não tem recorrência');
  }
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

/** Valida uma entrada da caixinha; só valor positivo (o resgate é um lançamento na categoria técnica). */
function validarCaixinha_(e) {
  if (!e || typeof e !== 'object') throw new Error('movimento da caixinha vazio');
  var id = String(e.id);
  if (!RE_ID.test(id)) throw new Error('id de movimento da caixinha inválido');
  var ano = inteiro_(e.ano, 1900, 2200, 'ano');
  var mes = inteiro_(e.mes, 1, 12, 'mês');
  var dia = (e.dia === null || e.dia === undefined || e.dia === '') ? null : inteiro_(e.dia, 1, 31, 'dia');
  if (dia !== null && dia > diasNoMes_(ano, mes)) throw new Error('dia inválido para o mês: ' + dia);
  var valor = arred_(Number(e.valor));
  if (isFinite(valor) && valor < 0) throw new Error('a caixinha só aceita entrada positiva');
  if (!isFinite(valor) || valor === 0 || Math.abs(valor) >= 1e9) throw new Error('valor inválido');
  return {
    id: id, ano: ano, mes: mes, dia: dia,
    descricao: texto_(e.descricao).trim().slice(0, 300), valor: valor,
  };
}

/**
 * Saldo corrido da caixinha: nenhum ponto abaixo de zero, na ordem (ano, mes, dia, peso, id).
 * Peso 0 = entrada de fora; 1 = resgate; 2 = sobra (id cAAAAMM), no dia 32 do mês de origem (ano e mês vêm do id, não dos campos).
 * Dia vazio conta como 0 (antes do dia 1). Conta em centavos.
 * `resgates` são lançamentos da categoria de resgate; resgate com valor não positivo reprova.
 */
function saldoCorridoOk_(caixinha, resgates) {
  for (var i = 0; i < resgates.length; i++) {
    if (!(Number(resgates[i].valor) > 0)) return false;
  }
  return menorSaldoCaixinha_(caixinha, resgates) >= 0;
}

/**
 * Menor ponto do saldo corrido, em centavos (0 se nunca fica abaixo). Resgate com valor não positivo
 * é ignorado: o app antigo (2.x) aceita e deixa na planilha.
 */
function menorSaldoCaixinha_(caixinha, resgates) {
  var itens = [];
  var i;
  for (i = 0; i < caixinha.length; i++) {
    var c = caixinha[i];
    var origem = /^c(\d{4})(\d{2})$/.exec(String(c.id));
    var sobra = Boolean(origem);
    itens.push({ ano: sobra ? Number(origem[1]) : Number(c.ano), mes: sobra ? Number(origem[2]) : Number(c.mes), dia: sobra ? 32 : (Number(c.dia) || 0), peso: sobra ? 2 : 0, id: String(c.id), cent: Math.round(Number(c.valor) * 100) });
  }
  for (i = 0; i < resgates.length; i++) {
    var r = resgates[i];
    if (!(Number(r.valor) > 0)) continue;
    itens.push({ ano: Number(r.ano), mes: Number(r.mes), dia: Number(r.dia) || 0, peso: 1, id: String(r.id), cent: -Math.round(Number(r.valor) * 100) });
  }
  itens.sort(function (a, b) {
    if (a.ano !== b.ano) return a.ano - b.ano;
    if (a.mes !== b.mes) return a.mes - b.mes;
    if (a.dia !== b.dia) return a.dia - b.dia;
    if (a.peso !== b.peso) return a.peso - b.peso;
    return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
  });
  var saldo = 0;
  var menor = 0;
  for (i = 0; i < itens.length; i++) {
    saldo += itens[i].cent;
    if (saldo < menor) menor = saldo;
  }
  return menor;
}

/**
 * A mudança é aceita se o saldo fica em ordem ou, quando o app antigo já o deixou negativo, se não piora.
 * `antes` e `depois` são pares { caixinha, resgates }.
 */
function caixinhaAceita_(antes, depois) {
  if (saldoCorridoOk_(depois.caixinha, depois.resgates)) return true;
  return menorSaldoCaixinha_(depois.caixinha, depois.resgates) >= menorSaldoCaixinha_(antes.caixinha, antes.resgates);
}

/** Lançamentos da categoria de resgate (todos os anos); lista vazia se a categoria não existe na config. */
function resgatesCaixinha_(lanc, categoriaResgate) {
  if (!categoriaResgate) return [];
  return lanc.filter(function (l) { return l.categoriaId === categoriaResgate; });
}

/** Cópia da lista com o item novo no lugar do de mesmo id (ou no fim). */
function listaCom_(lista, novo) {
  var out = lista.slice();
  var i = indice_(out, 'id', novo.id);
  if (i >= 0) out[i] = novo; else out.push(novo);
  return out;
}

function salvarCaixinha_(m, e) {
  var novo = validarCaixinha_(e);
  if (ehGuardadoCaixinha_(novo.id)) throw new Error('o guardado da meta acompanha o lançamento e não pode ser editado na caixinha');
  var rs = resgatesCaixinha_(m.lanc, m.cfg.categoriaResgate);
  if (!caixinhaAceita_({ caixinha: m.caixinha, resgates: rs }, { caixinha: listaCom_(m.caixinha, novo), resgates: rs })) {
    throw new Error('o saldo da caixinha não pode ficar negativo em nenhuma data');
  }
  var i = indice_(m.caixinha, 'id', novo.id);
  if (i >= 0) m.caixinha[i] = novo; else m.caixinha.push(novo);
  m.sujo.caixinha = true;
}

/** Apaga a entrada; recusa se o saldo corrido ficaria negativo sem ela. Id que não existe não é erro. */
function apagarCaixinha_(m, id) {
  id = String(id);
  if (ehGuardadoCaixinha_(id)) throw new Error('o guardado da meta acompanha o lançamento e não pode ser apagado na caixinha');
  var i = indice_(m.caixinha, 'id', id);
  if (i < 0) return;
  var resto = m.caixinha.filter(function (c) { return c.id !== id; });
  var rs = resgatesCaixinha_(m.lanc, m.cfg.categoriaResgate);
  if (!caixinhaAceita_({ caixinha: m.caixinha, resgates: rs }, { caixinha: resto, resgates: rs })) {
    throw new Error('apagar deixaria o saldo da caixinha negativo em alguma data');
  }
  m.caixinha.splice(i, 1);
  m.sujo.caixinha = true;
}

/** Cópia da lista base com os itens novos no lugar dos de mesmo id (ou no fim). */
function listaMescla_(base, novos) {
  var out = base.slice();
  novos.forEach(function (n) {
    var i = indice_(out, 'id', n.id);
    if (i >= 0) out[i] = n; else out.push(n);
  });
  return out;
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
    caixinha: { aceitos: 0, ignorados: 0 },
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
  var catsFinais = mesclar ? listaMescla_(m.cats, cats) : cats;
  var rendaFinal_ = function (id) {
    var k = indice_(catsFinais, 'id', id);
    return k >= 0 && catsFinais[k].grupo === 'renda';
  };
  var resgateImp = d.config && texto_(d.config.categoriaResgate).trim();
  var resgateFinal = m.cfg.categoriaResgate || '';
  if (resgateImp && rendaFinal_(resgateImp) && (!mesclar || !resgateFinal)) {
    resgateFinal = resgateImp;
  } else if (resgateFinal && !rendaFinal_(resgateFinal)) {
    resgateFinal = '';
  }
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
        if (cid === resgateFinal) return ignora_('a categoria do resgate da caixinha não tem plano');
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
      if (rec.categoriaId === resgateFinal) throw new Error('a categoria do resgate da caixinha não tem recorrência');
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

  var caixinha = [];
  (Array.isArray(d.caixinha) ? d.caixinha : []).forEach(function (x, i) {
    try {
      var mov = validarCaixinha_(x);
      var j = indice_(caixinha, 'id', mov.id);
      if (j >= 0) caixinha[j] = mov; else caixinha.push(mov);
      resumo.caixinha.aceitos++;
    } catch (e) {
      resumo.caixinha.ignorados++;
      motivo_('movimento da caixinha ' + ((x && typeof x === 'object' && x.id !== undefined) ? x.id : '#' + (i + 1)) + ': ' + msg_(e));
    }
  });
  var cxFinal = mesclar ? listaMescla_(m.caixinha, caixinha) : caixinha;
  var lancFinal = mesclar ? listaMescla_(m.lanc, lanc) : lanc;
  var resgatesFinal = resgatesCaixinha_(lancFinal, resgateFinal);
  if (resgatesFinal.some(function (l) { return !(l.valor > 0); })) {
    throw new Error('o backup tem resgate da caixinha com valor negativo');
  }
  if (!saldoCorridoOk_(cxFinal, resgatesFinal)) {
    throw new Error('a caixinha do backup deixaria o saldo negativo em alguma data');
  }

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
    caixinha.forEach(function (x) {
      var i = indice_(m.caixinha, 'id', x.id);
      if (i >= 0) m.caixinha[i] = x; else m.caixinha.push(x);
    });
  } else {
    m.cats = cats;
    m.lanc = lanc;
    m.orc = orc;
    m.rec = recs;
    m.cartoes = cartoes;
    m.caixinha = caixinha;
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
  if (resgateFinal) m.cfg.categoriaResgate = resgateFinal; else delete m.cfg.categoriaResgate;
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
  m.sujo.categorias = m.sujo.lancamentos = m.sujo.orcamento = m.sujo.recorrencias = m.sujo.cartoes = m.sujo.caixinha = m.sujo.config = true;
  return resumo;
}
