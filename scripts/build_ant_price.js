/**
 * OPM 專題卡：$ANT（Anthropic）上市至今走勢圖 · 1080×1350
 *
 * 觸發：阿澤要求做 $ANT 上市至今走勢圖，OPM 格式，附他給的中文貼文。
 * 數據：Nasdaq 官方 historical API（api.nasdaq.com/api/quote/ANT/historical），
 *       IPO 2026-11-19 @ $83，7 個交易日（11/19~11/30），寫死在
 *       data/ant-price-20261201.json（禁止手改卡面數字）。
 * 亮點：11/24 收 $81.905 跌破發行價 → 11/30 收 $106.45，3 個交易日 +30%，重回百元。
 *
 * 🔴 遵守：全英文、$B/美元口徑、右上 OPM 字標、無手柄 pill、無斜紋水印、
 *         眉題與 logo 頂對齊、圖表卡不加附註、統一頁腳、resvg 顯式載入字體。
 *
 * 用法：
 *   NODE_PATH=./node_modules node scripts/build_ant_price.js
 *   PREVIEW=1 NODE_PATH=./node_modules node scripts/build_ant_price.js   # 寫 out/_preview/
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { pushFooter } = require('./lib/disclaimer');

const BASE = path.join(__dirname, '..');
const D = JSON.parse(fs.readFileSync(path.join(BASE, 'data', 'ant-price-20261201.json'), 'utf8'));
const W = 1080, H = 1350, M = 48, CW = W - M * 2;
const FONT = 'MiSans';
const C = {
  bg: '#FFFFFF', ink: '#0B1220', gray: '#5C6675', dim: '#98A2B3',
  line: '#E4E7EC', grid: '#EEF1F5',
  up: '#00A98C', upPale: '#00A98C', down: '#F1541E', orange: '#F1541E',
  soft: '#F6F8FA',
};

const FONT_FILES = ['Regular', 'Medium', 'Bold'].map((w) =>
  path.join(BASE, 'assets', 'fonts', `MiSans-${w}.ttf`));
const OPM_BUF = fs.readFileSync(path.join(BASE, 'assets', 'opm-logo.png'));
const OPM_URI = 'data:image/png;base64,' + OPM_BUF.toString('base64');
const OPM_W = OPM_BUF.readUInt32BE(16), OPM_H = OPM_BUF.readUInt32BE(20);

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const approx = (s, sz) => [...s].reduce((a, ch) =>
  a + (/[A-Z0-9$&'.,]/.test(ch) ? 0.66 : ch === ' ' ? 0.28 : /[a-z]/.test(ch) ? 0.54 : 0.6), 0) * sz;
const fit = (s, base, maxW) => Math.min(base, Math.floor(base * maxW / approx(s, base)));
function t(x, y, s, { size = 24, weight = 400, fill = C.ink, anchor = 'start', ls = 0 } = {}) {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${esc(s)}</text>`;
}
const rrect = (x, y, w, h, r, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;

/* ---- 繪圖幾何 ---- */
const PLOT_L = 150, PLOT_R = 985, PLOT_T = 300, PLOT_B = 1000;
const PMIN = 78, PMAX = 110;
const N = D.bars.length;
const X = (i) => PLOT_L + i * (PLOT_R - PLOT_L) / (N - 1);
const Y = (p) => PLOT_B - (p - PMIN) / (PMAX - PMIN) * (PLOT_B - PLOT_T);
const lowBar = D.bars.reduce((a, b) => b.close < a.close ? b : a, D.bars[0]);
const lastBar = D.bars[N - 1];
const rise = (lastBar.close / lowBar.close - 1) * 100;

/* ---- 畫布 ---- */
const defs = [], a = [];
a.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
a.push(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);
/* 無斜紋水印 */
defs.push(`<linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#00A98C" stop-opacity="0.20"/>
  <stop offset="1" stop-color="#00A98C" stop-opacity="0.01"/></linearGradient>`);

/* ---- 右上 OPM 字標 ---- */
const lh = 56, lw = Math.round(lh * OPM_W / OPM_H);
a.push(`<image x="${W - M - lw}" y="42" width="${lw}" height="${lh}" href="${OPM_URI}" image-rendering="optimizeQuality"/>`);

/* ---- 頭部：眉題與 logo 頂對齊 ---- */
const LOGO_Y = 42;
a.push(t(M, LOGO_Y + 22, 'ANTHROPIC  ·  NASDAQ: ANT', { size: 24, weight: 600, fill: C.orange, ls: 1.1 }));
const HEAD = "$ANT's first month";
a.push(t(M, 152, HEAD, { size: fit(HEAD, 76, CW - 8), weight: 700, ls: -1.4 }));
const SUB = 'IPO at $83 on Nov 19, broke issue price, then +30% in three sessions back above $100';
a.push(t(M, 198, SUB, { size: fit(SUB, 23, CW - 4), fill: C.gray }));
a.push(`<rect x="${M}" y="228" width="${CW}" height="4" rx="2" fill="${C.orange}"/>`);

/* ---- 網格線 + 價格刻度 ---- */
[80, 90, 100, 110].forEach((p) => {
  const y = Y(p);
  a.push(`<line x1="${PLOT_L}" y1="${y}" x2="${PLOT_R}" y2="${y}" stroke="${C.grid}" stroke-width="2"/>`);
  a.push(t(PLOT_L - 18, y + 7, `$${p}`, { size: 18, fill: C.dim, anchor: 'end' }));
});

/* ---- IPO 發行價基準線 ---- */
const ipoY = Y(D.ipo_price);
a.push(`<line x1="${PLOT_L}" y1="${ipoY}" x2="${PLOT_R}" y2="${ipoY}" stroke="${C.down}" stroke-width="2" stroke-dasharray="7 6" opacity="0.75"/>`);
a.push(t(PLOT_R, ipoY - 12, `IPO  $${D.ipo_price.toFixed(0)}`, { size: 18, weight: 600, fill: C.down, anchor: 'end' }));

/* ---- 面積填充 + 收盤價折線 ---- */
const pts = D.bars.map((b, i) => `${X(i).toFixed(1)},${Y(b.close).toFixed(1)}`).join(' ');
a.push(`<polygon points="${X(0)},${PLOT_B} ${pts} ${X(N - 1)},${PLOT_B}" fill="url(#area)"/>`);
a.push(`<polyline points="${pts}" fill="none" stroke="${C.up}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`);

/* ---- 數據點 ---- */
D.bars.forEach((b, i) => {
  const x = X(i), y = Y(b.close);
  const broke = b.close < D.ipo_price;
  const isLast = i === N - 1;
  if (isLast) {
    a.push(`<circle cx="${x}" cy="${y}" r="16" fill="${C.up}" opacity="0.16"/>`);
    a.push(`<circle cx="${x}" cy="${y}" r="9" fill="${C.up}" stroke="#FFFFFF" stroke-width="3"/>`);
  } else {
    a.push(`<circle cx="${x}" cy="${y}" r="6.5" fill="#FFFFFF" stroke="${broke ? C.down : C.up}" stroke-width="3.5"/>`);
  }
});

/* ---- 關鍵點標註（圖表本身，非附註）---- */
/* 首日（標註放點的右上方，避開 $100 網格線）*/
a.push(t(X(0) + 18, Y(D.bars[0].close) - 6, '$97.17', { size: 20, weight: 600, fill: C.gray }));
a.push(t(X(0) + 18, Y(D.bars[0].close) - 30, 'DEBUT CLOSE', { size: 13, weight: 500, fill: C.dim, ls: 0.6 }));
/* 破發低點 */
a.push(t(X(3), Y(lowBar.close) + 34, `$${lowBar.close.toFixed(2)}`, { size: 22, weight: 700, fill: C.down, anchor: 'middle' }));
a.push(t(X(3), Y(lowBar.close) + 56, 'BELOW IPO', { size: 13, weight: 600, fill: C.down, anchor: 'middle', ls: 0.6 }));
/* 最新高點 */
a.push(t(X(N - 1), Y(lastBar.close) - 24, `$${lastBar.close.toFixed(2)}`, { size: 34, weight: 700, fill: C.up, anchor: 'end' }));
a.push(t(X(N - 1), Y(lastBar.close) - 52, 'NOV 30 CLOSE', { size: 13, weight: 600, fill: C.up, anchor: 'end', ls: 0.6 }));

/* ---- X 軸日期 ---- */
D.bars.forEach((b, i) => {
  a.push(t(X(i), PLOT_B + 34, b.label, { size: 17, weight: 500, fill: C.gray, anchor: 'middle' }));
});

/* ---- 底部關鍵讀數 ---- */
const chips = [
  ['IPO PRICE', `$${D.ipo_price.toFixed(0)}`, C.ink],
  ['POST-IPO LOW', `$${lowBar.close.toFixed(2)}`, C.down],
  ['LATEST CLOSE', `$${lastBar.close.toFixed(2)}`, C.up],
  ['3 SESSIONS', `+${rise.toFixed(0)}%`, C.up],
];
const gap = 16, cw = (CW - gap * 3) / 4, cy = 1082, ch = 88;
chips.forEach(([k, v, col], i) => {
  const x = M + i * (cw + gap);
  a.push(rrect(x, cy, cw, ch, 16, C.soft));
  a.push(t(x + 20, cy + 30, k, { size: 14, weight: 600, fill: C.dim, ls: 0.8 }));
  a.push(t(x + 20, cy + 68, v, { size: 30, weight: 700, fill: col }));
});

/* ---- 統一頁腳 ---- */
pushFooter(t, a, { M, W, H, C, handle: '@onepagemarket', meta: 'Nasdaq daily closes · as of Nov 30, 2026' });
a.push('</svg>');
a.splice(1, 0, `<defs>${defs.join('')}</defs>`);
const svg = a.join('\n');

/* ---- 輸出 ---- */
const outDir = path.join(BASE, 'out', process.env.PREVIEW ? '_preview' : '');
fs.mkdirSync(outDir, { recursive: true });
const stem = 'ant-price-since-ipo-20261201';
fs.writeFileSync(path.join(outDir, `${stem}.svg`), svg);
const png = new Resvg(svg, {
  fitTo: { mode: 'width', value: W * 2 },
  font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: FONT },
}).render().asPng();
fs.writeFileSync(path.join(outDir, `${stem}.png`), png);
console.log('PNG ->', path.join(outDir, `${stem}.png`), `(${(png.length / 1024).toFixed(0)} KB)`);
console.log('rise from low to latest:', rise.toFixed(2) + '%');

if (!process.env.PREVIEW) {
  const genFile = path.join(outDir, 'gen-times.json');
  let genMap = {};
  try { genMap = JSON.parse(fs.readFileSync(genFile, 'utf8')); } catch (e) {}
  genMap[`${stem}.png`] = Math.floor(Date.now() / 1000);
  fs.writeFileSync(genFile, JSON.stringify(genMap));
  /* 貼文：阿澤有給中文原文 → 完整翻譯成英文，保留全部數字與論證順序，不壓縮 */
  const CAPTION =
    'Anthropic has been public for less than a month, yet its stock has already traced a dramatic ' +
    'curve. After falling below its IPO price, the AI company’s shares surged about 30% in just ' +
    'three sessions, climbing back above $100. The debate over its valuation has resurfaced: is ' +
    'this rebound being driven by better-than-expected signals on the revenue side, or by a ' +
    'technological breakthrough that has yet to be proven?';
  fs.writeFileSync(path.join(outDir, `caption-${stem}.txt`), CAPTION);
  console.log('caption chars:', CAPTION.length);
}
