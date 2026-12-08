// Contrato das paletas por instalação em src/Estilos.html.
// A tabela abaixo é a fonte da verdade: se o CSS divergir dela, o teste falha.
// Roda no Node puro, sem Chrome: lê o arquivo e confere os blocos de token.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ } from './gerar-versao.mjs';

const CSS = readFileSync(join(RAIZ, 'src/Estilos.html'), 'utf8');

// acento/fraco/forte do claro e do escuro, marca e herói (iguais nos dois temas)
const PALETAS = {
  azul: {
    claro: { acento: '#4338CA', fraco: '#EEF0FF', forte: '#3730A3' },
    escuro: { acento: '#8585FF', fraco: '#1E2648', forte: '#B4B4FF' },
    marca2: '#7C3AED', marca3: '#4F46E5',
    heroi: { a: '#4653E2', meio: '#2F38AA', b: '#242B84', centro: '#1B2166' },
  },
  verde: {
    claro: { acento: '#047857', fraco: '#ECFDF5', forte: '#065F46' },
    escuro: { acento: '#34D399', fraco: '#0B2A22', forte: '#6EE7B7' },
    marca2: '#0F766E', marca3: '#047857',
    heroi: { a: '#0F766E', meio: '#0B5A4A', b: '#064E3B', centro: '#053A2C' },
  },
  dourado: {
    claro: { acento: '#854D0E', fraco: '#FEFCE8', forte: '#713F12' },
    escuro: { acento: '#FDE047', fraco: '#2A260C', forte: '#FEF08A' },
    marca2: '#A16207', marca3: '#854D0E',
    heroi: { a: '#A16207', meio: '#854D0E', b: '#713F12', centro: '#422006' },
  },
  laranja: {
    claro: { acento: '#C2410C', fraco: '#FFF7ED', forte: '#9A3412' },
    escuro: { acento: '#FB923C', fraco: '#2B1A0D', forte: '#FDBA74' },
    marca2: '#C2410C', marca3: '#9A3412',
    heroi: { a: '#C2410C', meio: '#9A3412', b: '#7C2D12', centro: '#5C1A0A' },
  },
  rosa: {
    claro: { acento: '#BE185D', fraco: '#FDF2F8', forte: '#9D174D' },
    escuro: { acento: '#F472B6', fraco: '#2B1520', forte: '#F9A8D4' },
    marca2: '#DB2777', marca3: '#BE185D',
    heroi: { a: '#DB2777', meio: '#BE185D', b: '#831843', centro: '#6B1235' },
  },
};

/** `--prop: valor; --outra: valor` vira um objeto. */
function declaracoes(corpo) {
  const props = Object.create(null);
  for (const item of corpo.split(';')) {
    const doisPontos = item.indexOf(':');
    if (doisPontos < 0) continue;
    const nome = item.slice(0, doisPontos).trim();
    if (nome) props[nome] = item.slice(doisPontos + 1).trim();
  }
  return props;
}

/** Declarações do bloco cujo seletor é exatamente `seletor` (espaço até a chave). */
function bloco(seletor) {
  const escapado = seletor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const achado = CSS.match(new RegExp(escapado + '\\s*\\{([^}]*)\\}'));
  assert.ok(achado, `bloco ${seletor} não encontrado em src/Estilos.html`);
  return declaracoes(achado[1]);
}

function confereTema(decl, tema, paleta, toast, rotulo) {
  assert.equal(decl['--acento'], tema.acento, `--acento ${rotulo}`);
  assert.equal(decl['--acento-fraco'], tema.fraco, `--acento-fraco ${rotulo}`);
  assert.equal(decl['--acento-forte'], tema.forte, `--acento-forte ${rotulo}`);
  assert.equal(decl['--marca-2'], paleta.marca2, `--marca-2 ${rotulo}`);
  assert.equal(decl['--marca-3'], paleta.marca3, `--marca-3 ${rotulo}`);
  assert.equal(decl['--heroi-a'], paleta.heroi.a, `--heroi-a ${rotulo}`);
  assert.equal(decl['--heroi-meio'], paleta.heroi.meio, `--heroi-meio ${rotulo}`);
  assert.equal(decl['--heroi-b'], paleta.heroi.b, `--heroi-b ${rotulo}`);
  assert.equal(decl['--heroi-centro'], paleta.heroi.centro, `--heroi-centro ${rotulo}`);
  assert.equal(decl['--toast-acao'], toast, `--toast-acao ${rotulo}`);
}

test('o azul continua nos tokens padrão, nos dois temas', () => {
  const claro = bloco(':root');
  const azul = PALETAS.azul;
  confereTema(claro, azul.claro, azul, azul.escuro.acento, 'azul claro');
  assert.equal(claro['--gasto'], 'var(--acento)', '--gasto deve seguir o acento');

  for (const seletor of [':root:not([data-tema="claro"])', ':root[data-tema="escuro"]']) {
    const escuro = bloco(seletor);
    assert.equal(escuro['--acento'], azul.escuro.acento, `--acento ${seletor}`);
    assert.equal(escuro['--acento-fraco'], azul.escuro.fraco, `--acento-fraco ${seletor}`);
    assert.equal(escuro['--acento-forte'], azul.escuro.forte, `--acento-forte ${seletor}`);
    // no azul o herói e a marca valem os do :root, sem sobrescrita no escuro
    for (const prop of ['--marca-2', '--marca-3', '--heroi-a', '--heroi-meio', '--heroi-b', '--heroi-centro']) {
      assert.equal(escuro[prop], undefined, `${prop} não deve ser redefinido em ${seletor}`);
    }
    assert.equal(escuro['--gasto'], undefined, `--gasto não deve ser redefinido em ${seletor}`);
    assert.equal(escuro['--toast-acao'], azul.claro.forte, `--toast-acao ${seletor}`);
  }
});

test('cada cor nova tem o trio de acento e a marca nos três contextos de tema', () => {
  for (const [id, paleta] of Object.entries(PALETAS)) {
    if (id === 'azul') continue;
    const rotulo = `[data-cor="${id}"]`;
    // claro usa o acento escuro no toast (claro sobre o toast escuro)
    confereTema(bloco(`:root[data-cor="${id}"]`), paleta.claro, paleta, paleta.escuro.acento, `${rotulo} claro`);
    // escuro pela mídia e escuro explícito usam o forte do claro no toast
    confereTema(
      bloco(`:root[data-cor="${id}"]:not([data-tema="claro"])`),
      paleta.escuro,
      paleta,
      paleta.claro.forte,
      `${rotulo} escuro (mídia)`,
    );
    confereTema(
      bloco(`:root[data-cor="${id}"][data-tema="escuro"]`),
      paleta.escuro,
      paleta,
      paleta.claro.forte,
      `${rotulo} escuro (data-tema)`,
    );
  }
});

test('os blocos escuros de [data-cor] vencem os seletores base de tema', () => {
  // Especificidade simplificada: :root e cada [atributo] valem um ponto de classe.
  const forca = (seletor) => (seletor.match(/\[[^\]]+\]|:root\b/g) || []).length;
  const bases = [':root:not([data-tema="claro"])', ':root[data-tema="escuro"]'];
  for (const base of bases) {
    assert.match(CSS, new RegExp(base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{'));
  }
  for (const id of Object.keys(PALETAS)) {
    if (id === 'azul') continue;
    const escuros = [
      `:root[data-cor="${id}"]:not([data-tema="claro"])`,
      `:root[data-cor="${id}"][data-tema="escuro"]`,
    ];
    for (const escuro of escuros) {
      assert.match(CSS, new RegExp(escuro.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{'));
      for (const base of bases) {
        assert.ok(
          forca(escuro) > forca(base),
          `${escuro} (${forca(escuro)}) precisa vencer ${base} (${forca(base)})`,
        );
      }
    }
  }
});

test('nenhum hex de marca antigo sobrou em componente fora dos blocos de token', () => {
  let componentes = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocosDeToken = [
    /:root\s*\{[^}]*\}/g,
    /:root:not\(\[data-tema="claro"\]\)\s*\{[^}]*\}/g,
    /:root\[data-tema="escuro"\]\s*\{[^}]*\}/g,
    /:root\[data-cor="[a-z]+"\]\s*\{[^}]*\}/g,
    /:root\[data-cor="[a-z]+"\]\[data-tema="escuro"\]\s*\{[^}]*\}/g,
    /:root\[data-cor="[a-z]+"\]:not\(\[data-tema="claro"\]\)\s*\{[^}]*\}/g,
  ];
  for (const regra of blocosDeToken) componentes = componentes.replace(regra, '');

  const antigos = ['#8B5CF6', '#5468FF', '#4F63E6', '#6D5CF6', '#A78BFA', '#7C5CFF', '%237c5cff'];
  const minusculo = componentes.toLowerCase();
  for (const hex of antigos) {
    assert.equal(minusculo.includes(hex.toLowerCase()), false, `${hex} não pode aparecer em declaração de componente`);
  }
});

test('o seletor de cor de Ajustes existe com as cinco bolinhas', () => {
  assert.match(CSS, /\.cor-opcao\s*\{/, 'falta o botão .cor-opcao');
  assert.match(CSS, /\.cor-opcao\[aria-pressed="true"\]\s*\{[^}]*var\(--acento\)/, '.cor-opcao marcado usa --acento');
  assert.match(CSS, /\.cor-opcao\[aria-pressed="true"\]\s*\{[^}]*var\(--acento-fraco\)/, '.cor-opcao marcado usa --acento-fraco');
  assert.match(CSS, /\.cor-bola\s*\{[^}]*width:\s*18px[^}]*height:\s*18px[^}]*border-radius:\s*50%/, '.cor-bola deve ter 18px e ser círculo');

  const bolinhas = [
    ['cor-azul', '#4338CA'],
    ['cor-verde', '#047857'],
    ['cor-dourado', '#854D0E'],
    ['cor-laranja', '#C2410C'],
    ['cor-rosa', '#BE185D'],
  ];
  for (const [classe, hex] of bolinhas) {
    assert.match(CSS, new RegExp(`\\.${classe}\\s*\\{[^}]*--cor-bola:\\s*${hex}`), `.${classe} deve usar ${hex}`);
  }
});
