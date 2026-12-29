/**
 * OPM 專題卡：2027 Outlook — 4 家/組券商精選名單（UBS / J.P. Morgan / Jefferies / Morgan Stanley Themes）
 * Spec: 1080×1350、全英文、M=60、無斜紋水印、OPM 字標右上、眉題頂對齊、統一頁腳。
 * 真實公司 logo 從阿澤提供之 4 張參考圖擷取正規化（assets/2027-outlook-brokers/badges/）。
 * 稀疏小組（≤4 股）合併為同一行內的分段橙色標題 + 個股磚格；空模組直接剔除。
 * 全卡統一固定列網格（5 列或 6 列），常規面板與合併面板共用同一組列座標。
 *
 * 用法：
 *   NODE_PATH=./node_modules node scripts/build_2027_outlook_brokers.js
 *   CARD=<stem> PREVIEW=1 NODE_PATH=./node_modules node scripts/build_2027_outlook_brokers.js
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { pushFooter } = require('./lib/disclaimer');
const { textWidth } = require('./lib/fontwidths');

const BASE = path.join(__dirname, '..');
const W = 1080, H = 1350, M = 60, CW = W - M * 2;
const FONT = 'MiSans';
const C = {
  bg: '#FFFFFF', ink: '#0B1220', gray: '#5C6675', dim: '#98A2B3',
  line: '#E4E7EC', orange: '#F1541E', panel: '#F7F8FA', white: '#FFFFFF',
};
const FONT_FILES = ['Regular', 'Medium', 'Bold'].map((w) =>
  path.join(BASE, 'assets', 'fonts', `MiSans-${w}.ttf`));
const OPM_BUF = fs.readFileSync(path.join(BASE, 'assets', 'opm-logo.png'));
const OPM_URI = 'data:image/png;base64,' + OPM_BUF.toString('base64');
const OPM_W = OPM_BUF.readUInt32BE(16), OPM_H = OPM_BUF.readUInt32BE(20);
const BADGE_DIR = path.join(BASE, 'assets', '2027-outlook-brokers', 'badges');

/* 每張卡統一固定列數（全卡所有個股磚格對齊同一組列座標） */
const COLS = {
  '2027-outlook-ubs-picks-20261229': 5,
  '2027-outlook-jpmorgan-top55-20261229': 6,
  '2027-outlook-jefferies-core-20261229': 5,
  '2027-outlook-morgan-stanley-themes-20261229': 6,
};
const SMALL_MAX = 4;   // ≤4 隻的組別進入合併行

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tw = (s, size, weight = 400) => textWidth(s, size, weight);
function fitText(s, size, weight, maxW, minSize = 9) {
  let out = size;
  while (out > minSize && tw(s, out, weight) > maxW) out -= 0.5;
  return out;
}
function t(x, y, s, { size = 24, weight = 400, fill = C.ink, anchor = 'start', ls = 0 } = {}) {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${esc(s)}</text>`;
}
const rrect = (x, y, w, h, r, fill) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;

const badgeCache = new Map();
function badgeURI(tk) {
  if (badgeCache.has(tk)) return badgeCache.get(tk);
  const f = path.join(BADGE_DIR, tk + '.png');
  if (!fs.existsSync(f)) throw new Error('Missing real logo: ' + tk);
  const uri = 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
  badgeCache.set(tk, uri);
  return uri;
}

/* 把稀疏小組打包成合併行，保持原分組先後；每行不超過固定列數 */
function packPanels(D, cols) {
  const groups = D.groups.map((g, idx) => ({ ...g, idx })).filter((g) => g.stocks.length > 0);
  const bins = [];
  for (const g of groups.filter((g) => g.stocks.length <= SMALL_MAX)
    .sort((a, b) => b.stocks.length - a.stocks.length || a.idx - b.idx)) {
    let bin = bins.find((b) => b.total + g.stocks.length <= cols);
    if (!bin) { bin = { blocks: [], total: 0 }; bins.push(bin); }
    bin.blocks.push(g);
    bin.total += g.stocks.length;
  }
  const groupToBin = new Map();
  bins.forEach((b, i) => b.blocks.forEach((g) => groupToBin.set(g.idx, i)));

  const panels = [], emitted = new Set();
  for (const g of groups) {
    if (g.stocks.length > SMALL_MAX) {
      const rows = Math.ceil(g.stocks.length / cols);
      panels.push({ kind: 'solo', sector: g.sector, stocks: g.stocks, rows });
    } else {
      const bi = groupToBin.get(g.idx);
      if (emitted.has(bi)) continue;
      emitted.add(bi);
      const blocks = bins[bi].blocks.slice().sort((a, b) => a.idx - b.idx)
        .map((x) => ({ sector: x.sector, stocks: x.stocks }));
      panels.push({ kind: 'compact', blocks, rows: 1 });
    }
  }
  return panels;
}

function grade(P) {
  if (P <= 5) return { HDR: 40, gPad: 24, panelGap: 34, gRow: 24 };
  if (P <= 6) return { HDR: 32, gPad: 18, panelGap: 26, gRow: 18 };
  return { HDR: 26, gPad: 13, panelGap: 18, gRow: 12 };
}

function build(D) {
  const COL = COLS[D.stem];
  const panels = packPanels(D, COL);
  const P = panels.length;
  const R = panels.reduce((a, p) => a + p.rows, 0);
  const TOP = 294, BOT = H - 134, AVAIL = BOT - TOP;
  const G = grade(P);
  const { HDR, gPad, panelGap, gRow } = G;
  const TILE = (AVAIL - P * (HDR + 2 * gPad) - (R - P) * gRow - (P - 1) * panelGap) / R;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const logo = clamp(Math.round(TILE * 0.78), 30, 62);
  const tickerSize = clamp(Math.round(TILE * 0.48), 20, 36);
  const hdrSize = clamp(Math.round(HDR * 0.58), 15, 24);
  console.log(D.stem, { P, R, TILE: TILE.toFixed(1), logo, tickerSize, gRow, panelGap });

  const a = [];
  a.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  a.push(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);
  /* 全產線禁用斜紋水印 */

  /* ---- 右上 OPM 字標 ---- */
  const lh = 56, lw = Math.round(lh * OPM_W / OPM_H);
  a.push(`<image x="${W - M - lw}" y="42" width="${lw}" height="${lh}" href="${OPM_URI}" image-rendering="optimizeQuality"/>`);

  /* ---- 眉題跟右上 logo 頂對齊 ---- */
  a.push(t(M, 58, D.eyebrow, { size: 24, weight: 700, fill: C.orange, ls: 1.5 }));
  const s1 = fitText(D.title1, 58, 700, CW, 38);
  const s2 = fitText(D.title2, 58, 700, CW, 38);
  a.push(t(M, 154, D.title1, { size: s1, weight: 700, fill: C.ink, ls: -1.2 }));
  a.push(t(M, 214, D.title2, { size: s2, weight: 700, fill: C.orange, ls: -1.2 }));
  a.push(rrect(M, 256, CW, 4, 2, C.orange));

  const padX = 14;
  const colW = (CW - padX * 2) / COL;
  const cellX = (c) => M + padX + c * colW;
  let y = TOP;

  function drawStock(st, x, cellW, cy) {
    const lg = Math.min(logo, cellW - 16);
    const tx = x + lg + 9;
    const room = cellW - lg - 16;
    const ts = fitText(st.ticker, tickerSize, 700, room, 14);
    a.push(`<circle cx="${x + lg / 2}" cy="${cy}" r="${lg / 2}" fill="${C.white}" stroke="${C.line}" stroke-width="1"/>`);
    a.push(`<image x="${x}" y="${cy - lg / 2}" width="${lg}" height="${lg}" href="${badgeURI(st.ticker)}" preserveAspectRatio="xMidYMid meet" image-rendering="optimizeQuality"/>`);
    a.push(t(tx, cy + ts * 0.35, st.ticker, { size: ts, weight: 700, fill: C.ink, ls: -0.3 }));
  }

  panels.forEach((p, pi) => {
    const h = HDR + 2 * gPad + p.rows * TILE + (p.rows - 1) * gRow;
    a.push(rrect(M, y, CW, h, 14, C.panel));
    if (p.kind === 'solo') {
      a.push(rrect(M, y, CW, HDR, 14, C.orange));
      a.push(`<rect x="${M}" y="${y + HDR - 14}" width="${CW}" height="14" fill="${C.orange}"/>`);
      const hs = fitText(p.sector, hdrSize, 700, CW - 44, 13);
      a.push(t(M + 22, y + HDR / 2 + hs * 0.36, p.sector, { size: hs, weight: 700, fill: C.white, ls: 0.2 }));

      p.stocks.forEach((st, i) => {
        const row = Math.floor(i / COL), col = i % COL;
        const x = cellX(col);
        const cy = y + HDR + gPad + TILE / 2 + row * (TILE + gRow);
        drawStock(st, x, colW, cy);
      });
    } else {
      /* 合併行：每個小組佔整數個固定列；標題條與股票格均落在同一列網格上 */
      const segGap = 10;
      let startCol = 0;
      p.blocks.forEach((b) => {
        const bw = b.stocks.length * colW;
        const sx = cellX(startCol);
        a.push(rrect(sx, y, bw - segGap, HDR, 10, C.orange));
        const hs = fitText(b.sector, Math.min(hdrSize, 18), 700, bw - segGap - 20, 10.5);
        a.push(t(sx + 10, y + HDR / 2 + hs * 0.36, b.sector,
          { size: hs, weight: 700, fill: C.white, ls: 0.1 }));
        const cy = y + HDR + gPad + TILE / 2;
        b.stocks.forEach((st, si) => drawStock(st, cellX(startCol + si), colW, cy));
        startCol += b.stocks.length;
      });
    }
    y += h + panelGap;
  });

  pushFooter(t, a, { M, W, H, C, meta: '2027 Outlook · Broker stock lists', handle: '@onepagemarket' });
  a.push('</svg>');
  return a.join('\n');
}

const PREVIEW = process.env.PREVIEW === '1';
const stems = process.env.CARD ? [process.env.CARD] : Object.keys(COLS);
const outDir = path.join(BASE, 'out', PREVIEW ? '_preview' : '');
fs.mkdirSync(outDir, { recursive: true });

for (const stem of stems) {
  const D = JSON.parse(fs.readFileSync(path.join(BASE, 'data', stem + '.json'), 'utf8'));
  const svg = build(D);
  fs.writeFileSync(path.join(outDir, stem + '.svg'), svg);
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: W * (PREVIEW ? 1 : 2) },
    font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: FONT },
  }).render().asPng();
  fs.writeFileSync(path.join(outDir, stem + '.png'), png);
  console.log('PNG ->', `out/${PREVIEW ? '_preview/' : ''}${stem}.png`, `(${(png.length / 1024).toFixed(0)} KB)`);
  if (!PREVIEW) {
    const genFile = path.join(BASE, 'out', 'gen-times.json');
    let genMap = {};
    try { genMap = JSON.parse(fs.readFileSync(genFile, 'utf8')); } catch (e) {}
    genMap[stem + '.png'] = Math.floor(Date.now() / 1000);
    fs.writeFileSync(genFile, JSON.stringify(genMap));
  }
}
