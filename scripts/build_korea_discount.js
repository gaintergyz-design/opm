/**
 * OPM 專題卡：Korea — Lee Jae-myung and the 'Korea discount' · 1080×1350
 *
 * 來源：財聯社 2026-12-14（富途轉載）〈韓國總統公開喊話：韓股估值已處低位
 *       現在是最佳買入時機！〉。KOSPI 日線（^KS11）人工核對後寫死在
 *       data/korea-discount-20261214.json（峰值 9,114.55 @ 2026-06-22、
 *       12-14 收 5,117.26、自峰值 -43.9%，與原文一致）。
 * 🔴 全英文、$B/KRW 原單位、M=60、白底、無橫線清單、無斜紋水印、
 *     右上 OPM 字標、眉題與 logo 頂對齊、統一頁尾。
 *
 * 用法：
 *   NODE_PATH=./node_modules node scripts/build_korea_discount.js
 *   PREVIEW=1 NODE_PATH=./node_modules node scripts/build_korea_discount.js
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { pushFooter } = require('./lib/disclaimer');

const BASE = path.join(__dirname, '..');
const DATA_FILE = process.env.KOREA_DATA || 'korea-discount-20261214.json';
const D = JSON.parse(fs.readFileSync(path.join(BASE, 'data', DATA_FILE), 'utf8'));
const OPM_LOGO_BUF = fs.readFileSync(path.join(BASE, 'assets', 'opm-logo.png'));
const OPM_LOGO_URI = 'data:image/png;base64,' + OPM_LOGO_BUF.toString('base64');
const OPM_LOGO_W = OPM_LOGO_BUF.readUInt32BE(16), OPM_LOGO_H = OPM_LOGO_BUF.readUInt32BE(20);

const W = 1080, H = 1350, M = 60, CW = W - M * 2;
const FONT = 'MiSans';
const C = {
  bg: '#FFFFFF', ink: '#0B1220', gray: '#4B5563', dim: '#667085',
  orange: '#F1541E', gold: '#854F0B', line: '#E4E7EC', panel: '#FAFBFC',
  numTint: '#FDECE4', numInk: '#C23E12',
};
const HANDLE = '@onepagemarket';

/* MiSans 子集字寬表（Pillow 量測 @100px，轉成 em） */
const WIDTHS = {"bold":{" ":0.3,"!":0.34,"\"":0.47,"#":0.76,"$":0.64,"%":0.94,"&":0.8,"'":0.24,"(":0.4,")":0.4,"*":0.45,"+":0.66,",":0.33,"-":0.5,".":0.32,"/":0.48,"0":0.68,"1":0.52,"2":0.64,"3":0.64,"4":0.67,"5":0.65,"6":0.67,"7":0.59,"8":0.69,"9":0.67,":":0.32,";":0.33,"<":0.66,"=":0.65,">":0.66,"?":0.58,"@":0.89,"A":0.8,"B":0.74,"C":0.76,"D":0.8,"E":0.65,"F":0.63,"G":0.79,"H":0.81,"I":0.31,"J":0.6,"K":0.8,"L":0.64,"M":0.97,"N":0.79,"O":0.83,"P":0.72,"Q":0.83,"R":0.71,"S":0.69,"T":0.68,"U":0.77,"V":0.81,"W":1.17,"X":0.82,"Y":0.79,"Z":0.7,"[":0.39,"\\":0.42,"]":0.39,"^":0.5,"_":0.48,"`":0.36,"a":0.61,"b":0.67,"c":0.6,"d":0.67,"e":0.63,"f":0.44,"g":0.67,"h":0.65,"i":0.31,"j":0.31,"k":0.67,"l":0.33,"m":0.97,"n":0.65,"o":0.65,"p":0.67,"q":0.67,"r":0.49,"s":0.57,"t":0.47,"u":0.65,"v":0.66,"w":0.95,"x":0.67,"y":0.67,"z":0.54,"{":0.42,"|":0.29,"}":0.42,"~":0.66},"medium":{" ":0.3,"!":0.31,"\"":0.4,"#":0.73,"$":0.61,"%":0.87,"&":0.75,"'":0.22,"(":0.34,")":0.35,"*":0.45,"+":0.63,",":0.3,"-":0.48,".":0.27,"/":0.44,"0":0.65,"1":0.46,"2":0.6,"3":0.61,"4":0.63,"5":0.62,"6":0.64,"7":0.57,"8":0.65,"9":0.63,":":0.27,";":0.3,"<":0.63,"=":0.63,">":0.63,"?":0.53,"@":0.86,"A":0.73,"B":0.7,"C":0.74,"D":0.77,"E":0.62,"F":0.6,"G":0.76,"H":0.76,"I":0.27,"J":0.53,"K":0.72,"L":0.6,"M":0.92,"N":0.76,"O":0.8,"P":0.67,"Q":0.8,"R":0.67,"S":0.64,"T":0.64,"U":0.73,"V":0.73,"W":1.06,"X":0.72,"Y":0.69,"Z":0.64,"[":0.36,"\\":0.38,"]":0.36,"^":0.47,"_":0.47,"`":0.3,"a":0.57,"b":0.63,"c":0.56,"d":0.64,"e":0.59,"f":0.39,"g":0.64,"h":0.61,"i":0.28,"j":0.28,"k":0.58,"l":0.28,"m":0.91,"n":0.61,"o":0.61,"p":0.63,"q":0.64,"r":0.42,"s":0.51,"t":0.41,"u":0.62,"v":0.58,"w":0.87,"x":0.57,"y":0.59,"z":0.51,"{":0.38,"|":0.24,"}":0.38,"~":0.59},"regular":{" ":0.29,"!":0.28,"\"":0.37,"#":0.72,"$":0.59,"%":0.84,"&":0.72,"'":0.2,"(":0.33,")":0.33,"*":0.45,"+":0.62,",":0.27,"-":0.46,".":0.26,"/":0.41,"0":0.64,"1":0.42,"2":0.58,"3":0.6,"4":0.6,"5":0.61,"6":0.61,"7":0.54,"8":0.64,"9":0.61,":":0.26,";":0.27,"<":0.62,"=":0.61,">":0.62,"?":0.52,"@":0.86,"A":0.72,"B":0.68,"C":0.72,"D":0.76,"E":0.59,"F":0.57,"G":0.74,"H":0.75,"I":0.27,"J":0.5,"K":0.7,"L":0.56,"M":0.88,"N":0.73,"O":0.77,"P":0.63,"Q":0.77,"R":0.63,"S":0.61,"T":0.6,"U":0.7,"V":0.7,"W":1.0,"X":0.68,"Y":0.65,"Z":0.6,"[":0.34,"\\":0.36,"]":0.34,"^":0.45,"_":0.45,"`":0.28,"a":0.54,"b":0.6,"c":0.53,"d":0.6,"e":0.56,"f":0.37,"g":0.6,"h":0.58,"i":0.26,"j":0.26,"k":0.54,"l":0.26,"m":0.86,"n":0.58,"o":0.58,"p":0.6,"q":0.6,"r":0.39,"s":0.48,"t":0.38,"u":0.58,"v":0.55,"w":0.82,"x":0.54,"y":0.55,"z":0.48,"{":0.36,"|":0.22,"}":0.36,"~":0.56}};

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const measure = (s, size, w = 'medium') =>
  [...String(s)].reduce((a, ch) => a + (WIDTHS[w][ch] != null ? WIDTHS[w][ch] : 0.58), 0) * size;
function t(x, y, s, { size = 24, weight = 400, fill = C.ink, anchor = 'start', ls = 0 } = {}) {
  return `<text x="${x}" y="${y.toFixed(1)}" font-family="${FONT}" font-size="${size.toFixed(1)}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}" xml:space="preserve">${esc(s)}</text>`;
}
function wrap(s, size, maxW, w, maxLines) {
  const words = String(s).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const word of words) {
    const cand = cur ? cur + ' ' + word : word;
    if (measure(cand, size, w) <= maxW || !cur) cur = cand;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) return null;
  if (lines.some((ln) => measure(ln, size, w) > maxW + 1)) return null;
  return lines;
}
function fitWrap(s, base, min, maxW, w, maxLines) {
  for (let sz = base; sz >= min; sz -= 0.5) {
    const lines = wrap(s, sz, maxW, w, maxLines);
    if (lines) return { size: sz, lines };
  }
  const sz = min;
  return { size: sz, lines: wrap(s, sz, maxW, w, maxLines + 2) || [String(s)] };
}
function fitLine(s, base, maxW, w) {
  let sz = base;
  while (sz > 12 && measure(s, sz, w) > maxW) sz -= 0.5;
  return sz;
}

const svg = [];
svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
svg.push(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);

/* 右上 OPM 字標 */
{
  const lh = 56, lw = Math.round(lh * OPM_LOGO_W / OPM_LOGO_H);
  svg.push(`<image x="${W - M - lw}" y="34" width="${lw}" height="${lh}" href="${OPM_LOGO_URI}" image-rendering="optimizeQuality"/>`);
}

/* 眉題：與右上 OPM 字標頂對齊 */
svg.push(t(M + 2, 72, D.eyebrow, { size: 26, weight: 700, fill: C.gold, ls: 1.6 }));

/* 標題：橙字兩行（同一字級），下方深色副標 */
{
  const maxW = CW - 6;
  let hs = 92;
  while (hs > 50 && D.headline.some((l) => measure(l, hs, 'bold') > maxW)) hs -= 1;
  const gap = Math.round(hs * 1.06);
  D.headline.forEach((line, i) => {
    svg.push(t(M + 2, 196 + i * gap, line, { size: hs, weight: 700, fill: C.orange, ls: -1.8 }));
  });
  const hEnd = 196 + (D.headline.length - 1) * gap;
  const subSz = fitLine(D.subhead, 46, maxW, 'bold');
  svg.push(t(M + 2, hEnd + 64, D.subhead, { size: subSz, weight: 700, fill: C.ink, ls: -0.6 }));
}

/* KOSPI 12 個月走勢（峰值 / 現價標註） */
const CH = { y: 392, h: 272 };
{
  const P = { x: M, y: CH.y, w: CW, h: CH.h };
  const padL = 26, padR = 26, padT = 86, padB = 44;
  const px0 = P.x + padL, px1 = P.x + P.w - padR;
  const py0 = P.y + padT, py1 = P.y + P.h - padB;
  const S = D.series, n = S.length;
  const vals = S.map((d) => d[1]);
  const vmin = Math.min(...vals), vmax = Math.max(...vals);
  const X = (i) => px0 + (i / (n - 1)) * (px1 - px0);
  const Y = (v) => py1 - (v - vmin) / (vmax - vmin) * (py1 - py0);

  svg.push(`<defs><linearGradient id="kg" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0%" stop-color="${C.orange}" stop-opacity="0.16"/>`
    + `<stop offset="100%" stop-color="${C.orange}" stop-opacity="0"/></linearGradient></defs>`);
  svg.push(`<rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" rx="18" fill="${C.panel}" stroke="${C.line}" stroke-width="1"/>`);
  svg.push(t(px0, P.y + 40, D.chart.label, { size: 18, weight: 700, fill: C.gold, ls: 1.4 }));
  svg.push(t(px1, P.y + 40, D.chart.tag, { size: 18, weight: 700, fill: C.orange, ls: 1.0, anchor: 'end' }));

  const pts = S.map((d, i) => `${X(i).toFixed(1)},${Y(d[1]).toFixed(1)}`).join(' ');
  const area = `M ${px0.toFixed(1)},${py1.toFixed(1)} L ` + pts.split(' ').join(' L ')
    + ` L ${px1.toFixed(1)},${py1.toFixed(1)} Z`;
  svg.push(`<path d="${area}" fill="url(#kg)"/>`);

  const pi = vals.indexOf(vmax);
  svg.push(`<polyline points="${pts}" fill="none" stroke="${C.orange}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`);

  /* 峰值標註 */
  svg.push(`<circle cx="${X(pi).toFixed(1)}" cy="${Y(vmax).toFixed(1)}" r="6.5" fill="${C.bg}" stroke="${C.orange}" stroke-width="3"/>`);
  svg.push(t(X(pi), Y(vmax) - 18, D.chart.peak_label, { size: 22, weight: 700, fill: C.ink, anchor: 'middle' }));

  /* 現價標註 */
  svg.push(`<circle cx="${X(n - 1).toFixed(1)}" cy="${Y(vals[n - 1]).toFixed(1)}" r="6.5" fill="${C.orange}"/>`);
  svg.push(t(px1, Y(vals[n - 1]) - 18, D.chart.end_label, { size: 22, weight: 700, fill: C.ink, anchor: 'end' }));

  /* 月份刻度（不畫格線；太近的刻度自動丟棄，避免文字重疊） */
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const cand = [{ x: px0, label: 'DEC', anchor: 'start' }];
  const seen = new Set();
  S.forEach((d, i) => {
    const mk = d[0].slice(0, 7);
    if (seen.has(mk) || i === 0) { seen.add(mk); return; }
    seen.add(mk);
    cand.push({ x: X(i), label: MON[Number(d[0].slice(5, 7)) - 1], anchor: 'middle' });
  });
  cand.push({ x: px1, label: 'DEC', anchor: 'end' });
  let lastX = -1e9;
  cand.forEach((c) => {
    const guard = c.anchor === 'end' ? 64 : 56;
    if (c.x - lastX < guard) return;
    if (c.anchor === 'end' && px1 - c.x > 0) { /* 右緣固定保留 */ }
    lastX = c.x;
    svg.push(t(c.x, py1 + 28, c.label, { size: 16, weight: 500, fill: C.dim, anchor: c.anchor, ls: 0.6 }));
  });
}

/* 分區標籤 */
svg.push(t(M + 2, CH.y + CH.h + 58, D.section, { size: 22, weight: 700, fill: C.gold, ls: 1.3 }));

/* 四個成因：左圓形編號徽章 + 右標題／說明；無橫線，靠留白分組 */
{
  const BADGE = 64, TX = M + BADGE + 30, TW = W - M - TX;
  const TOP = CH.y + CH.h + 108, ROW_H = 112;
  D.points.forEach((p, i) => {
    const rowTop = TOP + i * ROW_H;
    const cy = rowTop + BADGE / 2 + 2;
    svg.push(`<circle cx="${M + BADGE / 2}" cy="${cy}" r="${BADGE / 2}" fill="${C.numTint}"/>`);
    const nSz = fitLine(p.n, 30, BADGE - 14, 'bold');
    svg.push(t(M + BADGE / 2, cy + nSz * 0.35, p.n, { size: nSz, weight: 700, fill: C.numInk, anchor: 'middle' }));

    svg.push(t(TX, rowTop + 32, p.title, { size: 33, weight: 700, fill: C.ink, ls: -0.3 }));
    const bodyFit = fitWrap(p.body, 23, 19, TW, 'regular', 1);
    bodyFit.lines.forEach((line) => {
      svg.push(t(TX, rowTop + 72, line, { size: bodyFit.size, weight: 400, fill: C.gray }));
    });
  });
}

pushFooter(t, svg, { M, W, H, C, meta: D.as_of, handle: HANDLE });
svg.push('</svg>');
const svgStr = svg.join('\n');

const outDir = path.join(BASE, 'out', process.env.PREVIEW ? '_preview' : '');
fs.mkdirSync(outDir, { recursive: true });
const stem = D.stem;
fs.writeFileSync(path.join(outDir, `${stem}.svg`), svgStr);

const FONT_DIRS = [path.join(BASE, 'assets', 'fonts'), path.join(process.env.HOME || '', 'Library', 'Fonts')];
const fontFiles = ['MiSans-Bold.ttf', 'MiSans-Medium.ttf', 'MiSans-Regular.ttf']
  .map((f) => FONT_DIRS.map((d) => path.join(d, f)).find((p) => fs.existsSync(p)))
  .filter(Boolean);

const png = new Resvg(svgStr, {
  fitTo: { mode: 'width', value: W * 2 },
  font: { fontFiles, loadSystemFonts: true, defaultFontFamily: FONT },
  background: C.bg,
}).render().asPng();
const out = path.join(outDir, `${stem}.png`);
fs.writeFileSync(out, png);
console.log('PNG ->', out, `(${(png.length / 1024).toFixed(0)} KB, ${W}x${H} @2x)`);

const genFile = path.join(outDir, 'gen-times.json');
let genMap = {};
try { genMap = JSON.parse(fs.readFileSync(genFile, 'utf8')); } catch (e) {}
genMap[`${stem}.png`] = Math.floor(Date.now() / 1000);
fs.writeFileSync(genFile, JSON.stringify(genMap));

fs.writeFileSync(path.join(outDir, `caption-${stem}.txt`), D.caption);
console.log('caption chars:', D.caption.length);
