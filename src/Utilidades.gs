/* ================================================================
   Utilidades
   ================================================================ */

function indice_(lista, campo, valor) {
  for (var i = 0; i < lista.length; i++) if (lista[i][campo] === valor) return i;
  return -1;
}

/** A categoria existe e é de renda? */
function ehRenda_(m, id) {
  var i = indice_(m.cats, 'id', id);
  return i >= 0 && m.cats[i].grupo === 'renda';
}

function diasNoMes_(ano, mes) {
  if (mes === 2) {
    var bissexto = (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
    return bissexto ? 29 : 28;
  }
  return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1];
}

function inteiro_(v, min, max, nome) {
  var n = Number(v);
  if (!isFinite(n) || Math.floor(n) !== n || n < min || n > max) throw new Error(nome + ' inválido: ' + v);
  return n;
}

function arred_(v) {
  return Math.round(v * 100) / 100;
}

function texto_(v) {
  if (v === null || v === undefined) return '';
  var s = String(v);
  return s.charAt(0) === "'" ? s.slice(1) : s;
}

/** Id de cor válido, em minúsculas; vazio quando não está em CORES. */
function corValida_(valor) {
  var v = texto_(valor).trim().toLowerCase();
  return CORES.indexOf(v) >= 0 ? v : '';
}

/** Texto que começa com = + - @ viraria fórmula na planilha: o apóstrofo força texto. */
function celulaTexto_(v) {
  var s = texto_(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

/** Número tolerante a texto: "1.234,56", "1.500", "12.5", "R$ 89,90". */
function num_(v) {
  if (typeof v === 'number') return v;
  var t = String(v === null || v === undefined ? '' : v).trim().replace(/^R\$\s*/i, '').replace(/\s/g, '');
  if (!t) return 0;
  if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  var n = parseFloat(t);
  return isNaN(n) ? 0 : n;
}
