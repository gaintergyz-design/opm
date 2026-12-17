/**
 * OPM 專題卡：Nvidia's eight 50%+ drawdowns · 1999 — 2026 · 1080×1350
 *
 * 數據：data/nvda-drawdowns-20261217.json（Yahoo NVDA 全歷史日線、拆股調整收盤價）
 *   口徑：收盤→收盤。Peak close → 首次收盤跌破 -50% → trough close → 首次收盤越過前高。
 *   7 次已完成 + 1 次進行中（2026-10-06 $239.24 → 2026-12-15 $119.22 = -50.2%）。
 *   Depth = trough/peak-1；Recovery = trough 谷底收盤日 → 首次收盤再超前高（由谷底起算，非由前高起算）。
 *
 * 🔴 M=60；眉題頂對齊右上 OPM 字標；圖表卡不加附註、不畫口徑說明，只留統一頁腳。
 * 🔴 行模組：模組內部間隙小且相等（gIn=10），模組之間間隙大且相等（gOut=pitch-rowInk）。
 *    1x 渲染後以 Python 掃描墨跡行帶驗證。
 *
 * 用法：
 *   PREVIEW=1 NODE_PATH=./node_modules node scripts/build_nvda_drawdowns.js
 *   NODE_PATH=./node_modules node scripts/build_nvda_drawdowns.js
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { pushFooter } = require('./lib/disclaimer');

const BASE = path.join(__dirname, '..');
const D = JSON.parse(fs.readFileSync(path.join(BASE, 'data', 'nvda-drawdowns-20261217.json'), 'utf8'));

const W = 1080, H = 1350, M = 60, CW = W - M * 2;
const FONT = 'MiSans';
const C = {
  bg: '#FFFFFF', ink: '#0B1220', gray: '#5C6675', dim: '#98A2B3', line: '#E4E7EC',
  orange: '#F1541E', orangeInk: '#D1400F',
};
const FONT_FILES = ['Regular', 'Medium', 'Bold'].map((w) => path.join(BASE, 'assets', 'fonts', `MiSans-${w}.ttf`));
const OPM_BUF = fs.readFileSync(path.join(BASE, 'assets', 'opm-logo.png'));
const OPM_URI = 'data:image/png;base64,' + OPM_BUF.toString('base64');
const OPM_W = OPM_BUF.readUInt32BE(16), OPM_H = OPM_BUF.readUInt32BE(20);

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function t(x, y, s, { size = 24, weight = 400, fill = C.ink, anchor = 'start', ls = 0 } = {}) {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${esc(s)}</text>`;
}
const rrect = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;

/* ---- 版面常量（1x 像素） ---- */
const COL = { idx: M, date: 112, depthR: 607, rec: 694 };
const HDR_Y = 310;                 // 欄頭 baseline
const ROW_TOP = 334, PITCH = 116;  // 首行墨跡頂 / 行距（gOut = 116 - 65 = 51）
/* 行模組（1x 實測墨跡）：primary asc24+desc7 → 可見間隙 gIn12 → secondary asc17+desc5
   = ROW_INK 65；模組之間 gOut 51（>gIn，分組清晰） */
const ASC_P = 24, DESC_P = 7, G_IN = 12, ASC_S = 17, DESC_S = 5;
const ROW_INK = ASC_P + DESC_P + G_IN + ASC_S + DESC_S;
const ASC_D = 40, ASC_R = 26;

function row(r, i, a) {
  const top = ROW_TOP + i * PITCH;
  const b1 = top + ASC_P;                                  // primary baseline（dates 30px）
  const b2 = top + ASC_P + DESC_P + G_IN + ASC_S;          // secondary baseline（22px）
  const bDepth = top + (ROW_INK - ASC_D) / 2 + ASC_D;      // depth 50px 垂直居中
  const bRec = top + ASC_R;                                // recovery primary 34px，與 dates 字頂對齊

  a.push(t(COL.idx, b1, r.n, { size: 24, weight: 700, fill: r.ongoing ? C.orange : C.dim, ls: 0.5 }));
  a.push(t(COL.date, b1, r.peak, { size: 30, weight: 700, fill: C.ink, ls: -0.3 }));
  a.push(t(COL.date, b2, r.trough, { size: 22, fill: C.gray }));
  a.push(t(COL.depthR, bDepth, r.depth, { size: 50, weight: 700, fill: C.orangeInk, anchor: 'end', ls: -0.8 }));
  a.push(t(COL.rec, bRec, r.recovery, { size: 34, weight: 700, fill: r.ongoing ? C.orange : C.ink, ls: -0.4 }));
  a.push(t(COL.rec, b2, r.recoverySub, { size: 22, fill: C.gray }));
}

function render() {
  const a = [];
  a.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  a.push(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);

  /* 右上 OPM 字標 */
  const lh = 56, lw = Math.round(lh * OPM_W / OPM_H);
  a.push(`<image x="${W - M - lw}" y="42" width="${lw}" height="${lh}" href="${OPM_URI}" image-rendering="optimizeQuality"/>`);

  /* 頭部 */
  a.push(t(M, 60, D.eyebrow, { size: 23, weight: 700, fill: C.orange, ls: 1.8 }));
  a.push(t(M, 146, D.title[0], { size: 58, weight: 700, fill: C.ink, ls: -1.2 }));
  a.push(t(M, 217, D.title[1], { size: 58, weight: 700, fill: C.ink, ls: -1.2 }));
  a.push(t(M, 252, D.subtitle, { size: 25, fill: C.gray }));
  a.push(rrect(M, 272, CW, 4, 2, C.orange));

  /* 欄頭 */
  a.push(t(COL.idx, HDR_Y, '#', { size: 19, weight: 700, fill: C.dim, ls: 1.2 }));
  a.push(t(COL.date, HDR_Y, 'PEAK \u2192 TROUGH', { size: 19, weight: 700, fill: C.dim, ls: 1.4 }));
  a.push(t(COL.depthR, HDR_Y, 'DEPTH', { size: 19, weight: 700, fill: C.dim, anchor: 'end', ls: 1.4 }));
  a.push(t(COL.rec, HDR_Y, 'TROUGH \u2192 NEW HIGH', { size: 19, weight: 700, fill: C.dim, ls: 1.4 }));

  /* 8 行 */
  D.rows.forEach((r, i) => row(r, i, a));

  pushFooter(t, a, { M, W, H, C, meta: D.meta, handle: '@onepagemarket' });
  a.push('</svg>');
  return a.join('\n');
}

if (require.main === module) {
  const svg = render();
  const outDir = path.join(BASE, 'out', process.env.PREVIEW ? '_preview' : '');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `${D.stem}.svg`), svg);
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: W * 2 },
    font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: FONT },
  }).render().asPng();
  const out = path.join(outDir, `${D.stem}.png`);
  fs.writeFileSync(out, png);
  console.log('PNG ->', out, `(${(png.length / 1024).toFixed(0)} KB)`);
  if (!process.env.PREVIEW) {
    fs.writeFileSync(path.join(outDir, `caption-${D.stem}.txt`), D.caption);
    const genFile = path.join(BASE, 'out', 'gen-times.json');
    let genMap = {};
    try { genMap = JSON.parse(fs.readFileSync(genFile, 'utf8')); } catch (e) {}
    genMap[`${D.stem}.png`] = Math.floor(Date.now() / 1000);
    fs.writeFileSync(genFile, JSON.stringify(genMap));
  }
}
module.exports = { render };
