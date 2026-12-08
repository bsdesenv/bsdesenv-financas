/**
 * Gera os PNGs de ícone das cores novas (192x192) em docs/img/.
 * O azul continua em icone-192.png, regerado pelo bloco do `testes/e2e.mjs --prints`.
 *
 *   node testes/gerar-icones.mjs          gera os quatro PNGs
 *   node testes/gerar-icones.mjs --check  confere os arquivos sem abrir o navegador
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IMG = path.join(RAIZ, 'docs', 'img');
const CORES = {
  verde: { fundo: '#047857', barra: '#6EE7B7' },
  dourado: { fundo: '#854D0E', barra: '#FDE047' },
  laranja: { fundo: '#C2410C', barra: '#FDBA74' },
  rosa: { fundo: '#BE185D', barra: '#F9A8D4' },
};
const arquivo = (id) => path.join(IMG, 'icone-' + id + '-192.png');

function html({ fundo, barra }) {
  return '<body style="margin:0;background:transparent"><div style="width:192px;height:192px;border-radius:44px;background:' + fundo + ';display:flex;align-items:flex-end;justify-content:center;gap:16px;padding-bottom:44px;box-sizing:border-box"><i style="width:26px;height:50px;border-radius:8px;background:' + barra + '"></i><i style="width:26px;height:88px;border-radius:8px;background:#fff"></i><i style="width:26px;height:34px;border-radius:8px;background:' + barra + '"></i></div></body>';
}

function confere() {
  for (const id of Object.keys(CORES)) {
    const p = arquivo(id);
    if (!fs.existsSync(p)) throw new Error('falta ' + p);
    const b = fs.readFileSync(p);
    const png = b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const largura = b.readUInt32BE(16);
    const altura = b.readUInt32BE(20);
    if (!png || largura !== 192 || altura !== 192) {
      throw new Error('ícone inválido: ' + p + ' (' + largura + 'x' + altura + ')');
    }
    console.log('ok ' + path.relative(RAIZ, p));
  }
}

if (process.argv.includes('--check')) {
  confere();
} else {
  const mod = process.env.PUPPETEER_MODULE ? await import(process.env.PUPPETEER_MODULE) : await import('puppeteer');
  const puppeteer = mod.puppeteer || mod.default || mod;
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    headless: true,
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 192, height: 192, deviceScaleFactor: 1 });
  for (const [id, cor] of Object.entries(CORES)) {
    await page.setContent(html(cor));
    await page.screenshot({ path: arquivo(id), omitBackground: true });
    console.log('gerado ' + path.relative(RAIZ, arquivo(id)));
  }
  await browser.close();
  confere();
}
