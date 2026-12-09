/**
 * OPM 專題卡：MSFT 技術面觀察（1080×1350、全英文）
 *
 * 來源：阿澤提供的富途牛牛技術面截圖（數據截止 2026-12-08）+ Yahoo Finance 真實日線。
 * 🔴 照參考圖重製：只還原圖上已有的 MSFT 標題、收盤價、日 K 線 + MA200、
 *    成交量、高低點標註、支撐／阻力四檔；不添加額外標題、統計、來源標籤或二維碼。
 * 🔴 K 線、均線、成交量全部為真實數據：Yahoo 日線寫死在
 *    data/msft-technical-watch-20261208.json（禁止手改卡面數字）。
 *
 * 用法：
 *   NODE_PATH=./node_modules node scripts/build_msft_technical.js
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { pushFooter } = require('./lib/disclaimer');

const BASE = path.join(__dirname, '..');
const D_FILE = () => process.env.MSFT_DATA || 'msft-technical-watch-20261208.json';
const D = JSON.parse(fs.readFileSync(path.join(BASE, 'data', D_FILE()), 'utf8'));

const W = 1080, H = 1350, M = 60, CW = W - M * 2;
const FONT = 'MiSans';
const C = {
  bg: '#FFFFFF', ink: '#0B1220', gray: '#5C6675', dim: '#98A2B3',
  line: '#E4E7EC', grid: '#E9EDF2', soft: '#F8F9FB',
  teal: '#00A98C', tealInk: '#007A64', tealTint: '#E4F6F1',
  orange: '#F1541E', orangeInk: '#C23E12', orangeTint: '#FDECE4',
  amber: '#FFB01C', blue: '#5B8DEF', blueInk: '#355FA8', blueTint: '#EAF0FE',
};
const FONT_FILES = ['Regular', 'Medium', 'Bold'].map((w) =>
  path.join(BASE, 'assets', 'fonts', `MiSans-${w}.ttf`));

const opmBuf = fs.readFileSync(path.join(BASE, 'assets', 'opm-logo.png'));
const OPM_URI = 'data:image/png;base64,' + opmBuf.toString('base64');
const OPM_W = opmBuf.readUInt32BE(16), OPM_H = opmBuf.readUInt32BE(20);
const logoBuf = fs.readFileSync(path.join(BASE, 'assets', 'logos', 'MSFT.png'));
const LOGO_URI = 'data:image/png;base64,' + logoBuf.toString('base64');

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const approx = (s, sz) => [...s].reduce((a, ch) =>
  a + (/[A-Z0-9$&'.,]/.test(ch) ? 0.66 : ch === ' ' ? 0.28 : /[a-z]/.test(ch) ? 0.54 : 0.6), 0) * sz;
const fit = (s, base, maxW) => Math.min(base, Math.floor(base * maxW / approx(s, base)));
function t(x, y, s, { size = 24, weight = 400, fill = C.ink, anchor = 'start', ls = 0 } = {}) {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${esc(s)}</text>`;
}
/* 白邊文字：圖表內標籤壓在 K 線上時保可讀 */
function th(x, y, s, o = {}) {
  const opt = Object.assign({ size: 24, weight: 400, fill: C.ink, anchor: 'start', ls: 0 }, o);
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${opt.size}" font-weight="${opt.weight}" fill="${opt.fill}" stroke="#FFFFFF" stroke-width="4.5" stroke-linejoin="round" paint-order="stroke" text-anchor="${opt.anchor}" letter-spacing="${opt.ls}">${esc(s)}</text>`;
}
const rrect = (x, y, w, h, r, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;

const a = [];
a.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
a.push(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);

/* ---- 右上 OPM 字標 ---- */
const lh = 56, lw = Math.round(lh * OPM_W / OPM_H);
a.push(`<image x="${W - M - lw}" y="42" width="${lw}" height="${lh}" href="${OPM_URI}" image-rendering="optimizeQuality"/>`);

/* ---- 頭部：眉題與 OPM logo 頂對齊 ---- */
a.push(`<circle cx="${M + 52}" cy="${42 + 52}" r="52" fill="#FFFFFF" stroke="${C.line}" stroke-width="1.5"/>`);
a.push(`<image x="${M + 16}" y="${42 + 16}" width="72" height="72" href="${LOGO_URI}" image-rendering="optimizeQuality"/>`);
a.push(t(M + 126, 67, D.eyebrow, { size: 24, weight: 600, fill: C.orange, ls: 1.1 }));
a.push(t(M + 126, 168, D.headline, { size: 92, weight: 700, fill: C.orange, ls: -2 }));
a.push(t(M + 130, 212, D.subtitle, { size: 28, fill: C.gray }));
a.push(rrect(M, 254, CW, 4, 2, C.amber));

/* ---- 收盤價：左側、橫線下面 ---- */
a.push(t(M, 298, D.close_label, { size: 19, weight: 600, fill: C.gray, ls: 1.2 }));
a.push(t(M, 358, D.close, { size: 60, weight: 700, fill: C.teal, ls: -1 }));
a.push(t(M + 312, 356, D.change, { size: 28, weight: 600, fill: C.teal }));

/* ---- 真實日 K 線與成交量面板 ---- */
const panelY = 392, panelH = 508;
a.push(rrect(M, panelY, CW, panelH, 20, '#FFFFFF', `stroke="${C.line}" stroke-width="1"`));

const px0 = M + 44, px1 = M + CW - 160;
const py0 = panelY + 56, py1 = panelY + 356;
const vy0 = panelY + 400, vy1 = panelY + 458;
const yMin = D.y_min, yMax = D.y_max;
const Y = (v) => py1 - (v - yMin) / (yMax - yMin) * (py1 - py0);

/* 網格與右側價格刻度 */
for (let v = yMin; v <= yMax; v += D.tick_step) {
  const gy = Y(v);
  a.push(`<line x1="${px0}" y1="${gy.toFixed(1)}" x2="${px1}" y2="${gy.toFixed(1)}" stroke="${C.grid}" stroke-width="1"/>`);
  a.push(t(px1 + 12, gy + 6, v.toFixed(3), { size: 16, fill: C.dim }));
}

/* 真實日 K：open/high/low/close/volume 全部來自 Yahoo 日線 */
const bars = D.bars;
const n = bars.length;
const step = (px1 - px0) / n;
const bw = Math.max(1.3, step * 0.62);
const maxVol = Math.max(...bars.map((b) => b.v));
const X = (i) => px0 + i * step + step / 2;

bars.forEach((b, i) => {
  const up = b.c >= b.o;
  const col = up ? C.teal : C.orange;
  const x = X(i);
  a.push(`<line x1="${x.toFixed(1)}" y1="${Y(b.h).toFixed(1)}" x2="${x.toFixed(1)}" y2="${Y(b.l).toFixed(1)}" stroke="${col}" stroke-width="1"/>`);
  const yO = Y(b.o), yC = Y(b.c);
  a.push(rrect((x - bw / 2).toFixed(1), Math.min(yO, yC).toFixed(1), bw.toFixed(1),
    Math.max(1.6, Math.abs(yC - yO)).toFixed(1), 0, col));
  const vh = Math.max(1.6, b.v / maxVol * (vy1 - vy0));
  a.push(rrect((x - bw / 2).toFixed(1), (vy1 - vh).toFixed(1), bw.toFixed(1), vh.toFixed(1), 0, col, 'opacity="0.55"'));
});

/* ---- MA200 真實均線（白色描邊墊底，壓在 K 線上仍清楚）---- */
const MA200_COL = '#E39A2B';
const maPts = bars.map((b, i) => (b.ma200 == null ? null : [X(i), Y(b.ma200)])).filter(Boolean);
const maPath = maPts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
a.push(`<path d="${maPath}" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>`);
a.push(`<path d="${maPath}" fill="none" stroke="${MA200_COL}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`);

/* ---- 均線標籤：放在末端張開處，貼近 MA200 ---- */
const lastI = bars.length - 1;
a.push(th(X(lastI) - 6, Y(bars[lastI].ma200) + 30, D.ma200_label,
  { size: 24, weight: 700, fill: MA200_COL, anchor: 'end' }));

/* ---- 真實高低點標註 ---- */
const peakIdx = bars.reduce((bi, b, i, arr) => (b.h > arr[bi].h ? i : bi), 0);
const lowIdx = bars.reduce((bi, b, i, arr) => (b.l < arr[bi].l ? i : bi), 0);
a.push(`<circle cx="${X(peakIdx).toFixed(1)}" cy="${Y(bars[peakIdx].h).toFixed(1)}" r="5" fill="#FFFFFF" stroke="${C.ink}" stroke-width="2"/>`);
a.push(th(Math.min(px1 - 8, Math.max(px0 + 46, X(peakIdx))), Y(bars[peakIdx].h) - 16, D.peak_label,
  { size: 19, weight: 600, fill: C.gray, anchor: 'middle' }));
a.push(`<circle cx="${X(lowIdx).toFixed(1)}" cy="${Y(bars[lowIdx].l).toFixed(1)}" r="4" fill="#FFFFFF" stroke="${C.gray}" stroke-width="2"/>`);
a.push(th(Math.max(px0 + 46, X(lowIdx)), Y(bars[lowIdx].l) + 28, D.low_label,
  { size: 19, fill: C.gray, anchor: 'middle' }));

/* ---- 成交量標籤（真實最後一日成交量，靠右避免壓到左下低點標註）---- */
a.push(t(px1 - 62, py1 + 26, 'VOL', { size: 17, weight: 600, fill: C.gray, ls: 0.6, anchor: 'end' }));
a.push(t(px1, py1 + 26, D.volume_label, { size: 18, weight: 700, fill: C.orange, anchor: 'end' }));

/* ---- 日期軸 ---- */
D.date_labels.forEach((d) => {
  const x = px0 + (px1 - px0) * d.f;
  const anchor = d.f === 0 ? 'start' : d.f > 0.97 ? 'end' : 'middle';
  a.push(t(x, panelY + panelH - 20, d.text, { size: 16, fill: C.dim, anchor }));
});

/* ---- 支撐位／阻力位卡片 ---- */
function levelCard(x, w, y, h, cfg) {
  a.push(rrect(x, y, w, h, 18, cfg.tint, `stroke="${cfg.border}" stroke-width="1"`));
  a.push(rrect(x, y, w, 58, 18, cfg.accent));
  a.push(rrect(x, y + 40, w, 18, 0, cfg.accent));
  a.push(t(x + w / 2, y + 40, cfg.title, { size: 28, weight: 700, fill: '#FFFFFF', anchor: 'middle', ls: 1 }));
  cfg.rows.forEach((r, i) => {
    const by = y + 112 + i * 88;
    a.push(t(x + 26, by, r.label, { size: fit(r.label, 24, w - 200), weight: 700, fill: cfg.ink }));
    a.push(t(x + w - 26, by, r.value, { size: fit(r.value, 36, 150), weight: 700, fill: cfg.ink, anchor: 'end' }));
    a.push(t(x + 26, by + 38, r.note, { size: fit(r.note, 21, w - 52), fill: C.gray }));
  });
}
const cardY = 926, cardH = 264, cardW = (CW - 20) / 2;
levelCard(M, cardW, cardY, cardH, {
  title: D.support.title, rows: D.support.rows,
  accent: C.teal, ink: C.tealInk, tint: C.tealTint, border: '#CDEBE2',
});
levelCard(M + cardW + 20, cardW, cardY, cardH, {
  title: D.resistance.title, rows: D.resistance.rows,
  accent: C.orange, ink: C.orangeInk, tint: C.orangeTint, border: '#F6D5C7',
});

/* ---- 統一頁 footer ---- */
pushFooter(t, a, { M, W, H, C, meta: D.as_of, handle: '@onepagemarket' });
a.push('</svg>');

const svg = a.join('\n');
const outDir = path.join(BASE, 'out');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, D.stem + '.svg'), svg);
const png = new Resvg(svg, {
  fitTo: { mode: 'width', value: W * 2 },
  font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: FONT },
}).render().asPng();
fs.writeFileSync(path.join(outDir, D.stem + '.png'), png);
console.log('PNG -> out/' + D.stem + '.png', `(${(png.length / 1024).toFixed(0)} KB)`);

const genFile = path.join(outDir, 'gen-times.json');
let genMap = {};
try { genMap = JSON.parse(fs.readFileSync(genFile, 'utf8')); } catch (e) {}
genMap[D.stem + '.png'] = Math.floor(Date.now() / 1000);
fs.writeFileSync(genFile, JSON.stringify(genMap));

const capFile = path.join(outDir, `caption-${D.stem}.txt`);
fs.writeFileSync(capFile, D.caption);
console.log('caption chars:', D.caption.length);
D.caption.split('\n').forEach((line) => {
  if (line.length > 90) console.log('  ⚠ 單句超過 90 字元：', line.length, line);
});
