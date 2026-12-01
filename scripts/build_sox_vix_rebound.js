/**
 * OPM 專題卡：AI 反彈——費半 SOX 與恐慌指數 VIX 雙走勢圖（1080×1350、全英文）
 *
 * 數據（2026-12-01 核實）：
 *   SOX  = Nasdaq 官方日 K，11/25 盤中低 8,129.23 → 11/30 收 9,438.71 = +16.1%
 *   VIX  = CBOE 官方 VIX_History.csv，11/25 盤中高 34.95 → 11/30 收 21.96
 *   寫死在 data/sox-vix-rebound-20261130.json（禁止手改卡面數字）。
 * 版式：眉題與右上 OPM logo 頂對齊 → 標題／副標 → 兩張上下並列走勢圖 → 統一頁尾。
 *   🔴 圖下不加附註、不畫斜紋水印、不走路徑依賴的三欄模組。
 *
 * 用法：
 *   NODE_PATH=./node_modules node scripts/build_sox_vix_rebound.js
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { pushFooter } = require('./lib/disclaimer');

const BASE = path.join(__dirname, '..');
const D = JSON.parse(fs.readFileSync(path.join(BASE, 'data', 'sox-vix-rebound-20261130.json'), 'utf8'));
const W = 1080, H = 1350, M = 48, CW = W - M * 2;
const FONT = 'MiSans';
const C = {
  bg: '#FFFFFF', ink: '#0B1220', gray: '#5C6675', dim: '#98A2B3',
  line: '#E4E7EC', panel: '#F8F9FB', panelLine: '#ECEDF1', grid: '#E9EDF2',
  teal: '#00A98C', tealInk: '#007A64', tealTint: '#E4F6F1',
  orange: '#F1541E', orangeInk: '#C23E12', orangeTint: '#FDECE4',
  amber: '#BA7517',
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
const ts = (iso) => Date.parse(iso + 'T00:00:00Z') / 86400000;
const dShort = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${MON[m - 1]} ${d}`;
};

const a = [];
a.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
a.push(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);
/* 全產線禁用斜紋水印 */

/* ---- 右上 OPM 字標 ---- */
const lh = 56, lw = Math.round(lh * OPM_W / OPM_H);
a.push(`<image x="${W - M - lw}" y="42" width="${lw}" height="${lh}" href="${OPM_URI}" image-rendering="optimizeQuality"/>`);

/* ---- 頭部：眉題與 logo 頂對齊（🔴 2026-11-30 阿澤欽定）---- */
const LOGO_Y = 42;
a.push(t(M, LOGO_Y + 24, D.eyebrow, { size: 26, weight: 600, fill: C.orange, ls: 1.1 }));
a.push(t(M, 174, D.headline, { size: fit(D.headline, 80, CW - 8), weight: 700, ls: -1.8 }));
a.push(t(M, 226, D.subtitle, { size: 25, fill: C.gray }));
a.push(rrect(M, 258, CW, 5, 2.5, C.amber));

/* ---- 兩張走勢圖：上下並列，各佔一塊面板 ---- */
const PW = CW, PH = 438, GAP = 28;
const GY = [288, 288 + PH + GAP];
const defs = [];

D.charts.forEach((ch, i) => {
  const y0 = GY[i];
  const col = ch.color === 'teal' ? C.teal : C.orange;
  const ink = ch.color === 'teal' ? C.tealInk : C.orangeInk;
  const tint = ch.color === 'teal' ? C.tealTint : C.orangeTint;
  const gradId = `areaG${i}`;
  defs.push(`<linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${col}" stop-opacity="0.17"/>
    <stop offset="1" stop-color="${col}" stop-opacity="0.01"/></linearGradient>`);

  a.push(rrect(M, y0, PW, PH, 20, C.panel, `stroke="${C.panelLine}" stroke-width="1"`));

  /* 面板頭：指數名 + 全套指標 + 末端幅度 pill */
  a.push(t(M + 28, y0 + 44, ch.name, { size: 32, weight: 700 }));
  a.push(t(M + 28, y0 + 72, ch.symbol, { size: 16, fill: C.gray, ls: 0.5 }));
  const pillW = 214, pillH = 84, pillX = M + PW - 28 - pillW, pillY = y0 + 10;
  a.push(rrect(pillX, pillY, pillW, pillH, 13, col));
  a.push(t(pillX + pillW / 2, pillY + 30, ch.pill_note, { size: 13, weight: 600, fill: '#FFFFFF', anchor: 'middle', ls: 0.4 }));
  a.push(t(pillX + pillW / 2, pillY + 72, ch.pill, { size: 36, weight: 700, fill: '#FFFFFF', anchor: 'middle' }));

  /* 繪圖區 */
  const cx0 = M + 34, cx1 = M + PW - 34;
  const cy0 = y0 + 108, cy1 = y0 + PH - 58;
  const pts = ch.points;
  const vals = pts.map((q) => q[1]);
  const vmin = Math.min(...vals, ch.marker_value);
  const vmax = Math.max(...vals, ch.marker_value);
  const pad = (vmax - vmin) * 0.10 || vmax * 0.02;
  const lo = vmin - pad, hi = vmax + pad;
  const tmin = ts(pts[0][0]), tmax = ts(pts[pts.length - 1][0]);
  const X = (d) => cx0 + (ts(d) - tmin) / (tmax - tmin) * (cx1 - cx0);
  const Y = (v) => cy1 - (v - lo) / (hi - lo) * (cy1 - cy0);

  for (let g = 0; g <= 3; g++) {
    const gy = cy0 + (cy1 - cy0) * g / 3;
    a.push(`<line x1="${cx0}" y1="${gy.toFixed(1)}" x2="${cx1}" y2="${gy.toFixed(1)}" stroke="${C.grid}" stroke-width="1"/>`);
  }

  const linePts = pts.map(([d, v]) => `${X(d).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  a.push(`<polygon points="${cx0.toFixed(1)},${cy1.toFixed(1)} ${linePts} ${cx1.toFixed(1)},${cy1.toFixed(1)}" fill="url(#${gradId})"/>`);
  a.push(`<polyline points="${linePts}" fill="none" stroke="${col}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`);

  /* 11/25 盤中極值：虛線垂線 + 空心標記 + 標籤 */
  const markerIso = '2026-11-25';
  const mx = X(markerIso), my = Y(ch.marker_value);
  a.push(`<line x1="${mx.toFixed(1)}" y1="${my.toFixed(1)}" x2="${mx.toFixed(1)}" y2="${cy1.toFixed(1)}" stroke="${col}" stroke-width="2" stroke-dasharray="5 6" opacity="0.55"/>`);
  a.push(`<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="8" fill="#FFFFFF" stroke="${col}" stroke-width="4"/>`);
  const ml = ch.marker_label;
  const mw = Math.max(96, approx(ml, 25) + 30);
  const mxText = Math.min(cx1 - mw / 2, Math.max(cx0 + mw / 2, mx));
  a.push(rrect(mxText - mw / 2, my - 20, mw, 40, 10, tint));
  a.push(t(mxText, my + 9, ml, { size: 25, weight: 700, fill: ink, anchor: 'middle' }));

  /* 末端原點 + 收盤標籤 */
  const [ld, lv] = pts[pts.length - 1];
  const lx = X(ld), ly = Y(lv);
  a.push(`<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="9" fill="${col}" stroke="#FFFFFF" stroke-width="3"/>`);
  const lastW = Math.max(104, approx(ch.last, 26) + 28);
  a.push(rrect(cx1 - lastW, cy0 - 4, lastW, 42, 10, tint));
  a.push(t(cx1 - 14, cy0 + 26, ch.last, { size: 26, weight: 700, fill: ink, anchor: 'end' }));

  /* 日期軸：不添加任何圖下附註 */
  a.push(t(cx0, y0 + PH - 22, dShort(pts[0][0]), { size: 16, fill: C.dim }));
  a.push(t(cx1, y0 + PH - 22, dShort(pts[pts.length - 1][0]), { size: 16, fill: C.dim, anchor: 'end' }));
  a.push(t((cx0 + cx1) / 2, y0 + PH - 22, 'NOV 2026  ·  DAILY CLOSE', { size: 14, fill: C.dim, anchor: 'middle', ls: 1.2 }));
});

/* ---- 統一頁 footer ---- */
pushFooter(t, a, { M, W, H, C, meta: D.as_of, handle: '@onepagemarket' });
a.push('</svg>');
a.splice(1, 0, `<defs>${defs.join('')}</defs>`);

const svg = a.join('\n');
const outDir = path.join(BASE, 'out');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, D.stem + '.svg'), svg);
const png = new Resvg(svg, {
  fitTo: { mode: 'width', value: W * 2 },
  font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: FONT },
}).render().asPng();
fs.writeFileSync(path.join(outDir, D.stem + '.png'), png);
console.log('out/' + D.stem + '.png', `(${(png.length / 1024).toFixed(0)} KB)`);

const genFile = path.join(outDir, 'gen-times.json');
let genMap = {};
try { genMap = JSON.parse(fs.readFileSync(genFile, 'utf8')); } catch (e) {}
genMap[D.stem + '.png'] = Math.floor(Date.now() / 1000);
fs.writeFileSync(genFile, JSON.stringify(genMap));
