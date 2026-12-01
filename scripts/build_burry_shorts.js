/**
 * OPM 專題卡：Michael Burry 的十大做空「Generals」（照阿澤提供的富途參考圖重製）
 * 1080x1350、全英文、只還原參考圖上已有的元素。
 *
 * 🔴 2026-12-01 阿澤欽定：不添加參考圖沒有的 module；間距要大、字級要大；
 *    人物肖像必須完整摳圖透明底。卡面＝眉題＋標題＋摳圖肖像＋short thesis＋
 *    10 行個股（大 logo、大 ticker、公司名、sector pill）＋統一頁 footer。
 *    認沽期權、潛在做空目標、日期、統計數字等全部只留給 caption，不上卡。
 *
 * 用法：
 *   NODE_PATH=./node_modules node scripts/build_burry_shorts.js
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { pushFooter } = require('./lib/disclaimer');

const BASE = path.join(__dirname, '..');
const D = JSON.parse(fs.readFileSync(path.join(BASE, 'data', 'burry-shorts-20261201.json'), 'utf8'));

const W = 1080, H = 1350, M = 48, CW = W - M * 2;
const FONT = 'MiSans';
const C = {
  bg: '#FFFFFF', ink: '#0B1220', gray: '#5C6675', dim: '#98A2B3',
  line: '#E4E7EC', soft: '#F6F7F9', dark: '#111827',
  orange: '#F1541E', amber: '#FF8A1E', teal: '#00A98C', blue: '#2E7CF6',
  slate: '#8E97A6', goldDeep: '#B97615',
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
const imgUri = (rel) => 'data:image/png;base64,' + fs.readFileSync(path.join(BASE, rel)).toString('base64');

const a = [];
a.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
a.push(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);
/* 全產線禁用斜紋水印 */

/* ---- 右上 OPM 字標 ---- */
const lh = 56, lw = Math.round(lh * OPM_W / OPM_H);
a.push(`<image x="${W - M - lw}" y="42" width="${lw}" height="56" href="${OPM_URI}" image-rendering="optimizeQuality"/>`);

/* ---- 頭部：眉題與 logo 頂對齊 ---- */
a.push(t(M, 66, D.eyebrow, { size: 26, weight: 600, fill: C.orange, ls: 1.1 }));
D.headline.forEach((line, i) => {
  a.push(t(M, 164 + i * 90, line, {
    size: fit(line, i === 0 ? 96 : 64, CW - 12), weight: 700,
    fill: i === 0 ? C.orange : C.ink, ls: -1.5,
  }));
});
a.push(rrect(M, 306, CW, 6, 3, C.amber));

/* ---- 左：完整摳圖肖像（頭＋肩、透明底） ---- */
const PX = M, PY = 340, PW = 330, PH = 506;
a.push(rrect(PX, PY, PW, PH, 18, C.soft));
a.push(`<image x="${PX}" y="${PY}" width="${PW}" height="${PH}" preserveAspectRatio="xMidYMax meet" href="${imgUri('assets/burry-shorts/portrait-matted.png')}" image-rendering="optimizeQuality"/>`);

/* ---- 左：short thesis（參考圖左下黑框） ---- */
const TX = M, TY = 864, TW = 330, TH = 286;
a.push(rrect(TX, TY, TW, TH, 18, C.dark));
a.push(t(TX + 24, TY + 60, D.thesis.title, { size: 36, weight: 700, fill: '#FFFFFF' }));
a.push(t(TX + 24, TY + 98, D.thesis.label, { size: 18, weight: 600, fill: C.amber, ls: 1.1 }));
D.thesis.lines.forEach((line, i) => {
  a.push(t(TX + 24, TY + 142 + i * 31, line, { size: 21, fill: '#E4E9F2' }));
});

/* ---- 右：10 行個股；logo 60px、ticker 40px、sector 26px、行距 88px、無橫線 ---- */
const LX = 402, LW = W - M - LX;
const ROW0 = 340, RH = 88;
const SECTOR_COLOR = [C.blue, '#7B61FF', C.teal, '#1E9E6A', C.blue, C.orange, '#5B6FD8', '#5B6FD8', C.goldDeep, C.slate];
D.shorts.forEach((s, i) => {
  const y = ROW0 + i * RH;
  a.push(`<image x="${LX}" y="${y}" width="60" height="60" href="${imgUri(`assets/burry-shorts/${s.ticker}.png`)}" image-rendering="optimizeQuality"/>`);
  a.push(t(LX + 72, y + 35, s.ticker, { size: 40, weight: 700, fill: C.ink, ls: -0.6 }));
  a.push(t(LX + 72, y + 70, s.name, { size: 22, fill: C.gray }));
  const sec = s.sector;
  const col = SECTOR_COLOR[i];
  const secSize = fit(sec, 26, LW - 290);
  const sw = Math.ceil(approx(sec, secSize) + 30);
  a.push(rrect(W - M - sw, y + 4, sw, 44, 10, C.soft));
  a.push(t(W - M - sw / 2, y + 35, sec, { size: secSize, weight: 600, fill: col, anchor: 'middle' }));
});

/* ---- 統一頁腳 ---- */
pushFooter(t, a, { M, W, H, C, handle: '@onepagemarket' });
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
