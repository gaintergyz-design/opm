/**
 * OPM 專題卡：Goldman Sachs 27 檔防禦型選股（照阿澤給的 3 欄清單截圖重製）
 *
 * 來源：阿澤 2026-12-14 給的截圖（3 欄 × 9 列、公司名稱＋代碼）＋兩段貼文
 *       （篩選範圍 Russell 1000、醫療保健／必需消費／公用事業、條件三條、排除 AI 組合）。
 * 🔴 只還原截圖上有的元素：27 檔名單，不加 sector 標籤、不加排名、不加日期。
 * 🔴 全英文、白底、1080x1350、M=60、美股 ticker 大在上、名稱小在下、無斜紋水印。
 *
 * 用法：
 *   NODE_PATH=./node_modules node scripts/build_goldman_defensive.js
 *   PREVIEW=1 NODE_PATH=./node_modules node scripts/build_goldman_defensive.js
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { pushFooter } = require('./lib/disclaimer');

const BASE = path.join(__dirname, '..');
const D = JSON.parse(fs.readFileSync(path.join(BASE, 'data', 'goldman-defensive-20261214.json'), 'utf8'));

const W = 1080, H = 1350, M = 60, CW = W - M * 2;
const FONT = 'MiSans';
const C = {
  bg: '#FFFFFF', ink: '#0B1220', gray: '#5C6675', dim: '#98A2B3',
  line: '#E4E7EC', orange: '#F1541E', teal: '#00A98C',
};

const FONT_FILES = ['Regular', 'Medium', 'Bold'].map((w) =>
  path.join(BASE, 'assets', 'fonts', `MiSans-${w}.ttf`));
const OPM_BUF = fs.readFileSync(path.join(BASE, 'assets', 'opm-logo.png'));
const OPM_URI = 'data:image/png;base64,' + OPM_BUF.toString('base64');
const OPM_W = OPM_BUF.readUInt32BE(16), OPM_H = OPM_BUF.readUInt32BE(20);

const LOGO = 46;
/* 細長字標（CHE／CAH／SYY／RPRX／INCY／LW）內容只有 20-40% 高度，
   按同一尺寸會看起來偏小 → 個別放大顯示（以 46 槽位中心為準，橫向不出 60px 文字起點） */
const LOGO_SIZE = { CAH: 58, CHE: 58, SYY: 56, RPRX: 54, INCY: 52, LW: 54 };
const logoURI = (tk) => {
  const f = path.join(BASE, 'assets', 'goldman-defensive', 'badges', tk.replace(/\./g, '-') + '.png');
  if (!fs.existsSync(f)) return null;
  return 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
};

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const approx = (s, sz) => [...s].reduce((a, ch) =>
  a + (/[A-Z0-9$&'.,]/.test(ch) ? 0.66 : ch === ' ' ? 0.28 : /[a-z]/.test(ch) ? 0.54 : 0.6), 0) * sz;
const fit = (s, base, maxW) => Math.min(base, Math.floor(base * maxW / approx(s, base)));
function t(x, y, s, { size = 24, weight = 400, fill = C.ink, anchor = 'start', ls = 0 } = {}) {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${esc(s)}</text>`;
}

function render() {
  const a = [];
  a.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  a.push(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);

  /* 右上 OPM 字標：y=42、h=56、右緣對齊 W-M；眉題頂緣與其一齊 */
  const lh = 56, lw = Math.round(lh * OPM_W / OPM_H);
  a.push(`<image x="${W - M - lw}" y="42" width="${lw}" height="${lh}" href="${OPM_URI}" image-rendering="optimizeQuality"/>`);

  /* 眉題 */
  a.push(t(M, 64, D.eyebrow, { size: 26, weight: 700, fill: C.orange, ls: 2 }));
  /* 主標 */
  a.push(t(M, 148, D.headline[0], { size: fit(D.headline[0], 74, CW), weight: 700, ls: -1.8 }));
  a.push(t(M, 228, D.headline[1], { size: fit(D.headline[1], 74, CW), weight: 700, fill: C.teal, ls: -1.8 }));
  /* 副標 */
  D.sub.forEach((s, i) => {
    a.push(t(M, 282 + i * 34, s, { size: 23, fill: C.gray }));
  });
  /* 橘色規則線 */
  a.push(`<rect x="${M}" y="344" width="${CW}" height="3" rx="1.5" fill="${C.orange}"/>`);

  /* 3 欄清單：每格左側圓形 logo badge（已按 12-08 規則正規化為 88×88，圓外透明） */
  const top = 392, bottom = 1202;
  const gap = 30, colW = (CW - gap * 2) / 3;
  const rows = Math.max(...D.columns.map((c) => c.length));
  const step = (bottom - top) / rows;
  D.columns.forEach((col, ci) => {
    const x = M + ci * (colW + gap);
    col.forEach((st, ri) => {
      const cy = top + step * (ri + 0.5);
      const uri = logoURI(st.tk);
      const ls = LOGO_SIZE[st.tk] || LOGO;
      if (uri) {
        a.push(`<image x="${Math.round(x + LOGO / 2 - ls / 2)}" y="${Math.round(cy - ls / 2)}" width="${ls}" height="${ls}" href="${uri}" image-rendering="optimizeQuality"/>`);
      } else {
        a.push(`<circle cx="${x + LOGO / 2}" cy="${cy}" r="${LOGO / 2}" fill="#EEF1F5"/>`);
        a.push(t(x + LOGO / 2, cy + 9, st.tk[0], { size: 22, weight: 700, fill: C.gray, anchor: 'middle' }));
      }
      const tx = x + LOGO + 14;
      const room = colW - LOGO - 14;
      a.push(t(tx, cy - 3, st.tk, { size: 36, weight: 700, fill: C.ink, ls: -0.6 }));
      a.push(t(tx, cy + 24, st.name, { size: fit(st.name, 19, room), fill: C.gray }));
    });
  });

  pushFooter(t, a, { M, W, H, C, handle: '@onepagemarket' });
  a.push('</svg>');
  return a.join('\n');
}

const outDir = path.join(BASE, 'out', process.env.PREVIEW ? '_preview' : '');
fs.mkdirSync(outDir, { recursive: true });
const svg = render();
fs.writeFileSync(path.join(outDir, D.stem + '.svg'), svg);
const png = new Resvg(svg, {
  fitTo: { mode: 'width', value: W * 2 },
  font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: FONT },
}).render().asPng();
fs.writeFileSync(path.join(outDir, D.stem + '.png'), png);
fs.writeFileSync(path.join(outDir, `caption-${D.stem}.txt`), D.caption + '\n');
console.log('PNG ->', path.join(outDir, D.stem + '.png'), `(${(png.length / 1024).toFixed(0)} KB)`);
console.log('caption chars:', D.caption.length);
