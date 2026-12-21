/**
 * OPM 專題卡：Top 10 US Buyback Kings（回購金額 Top 10 橫向條形排名）· 1080×1350
 *
 * 觸發：阿澤提供東方財富國際「美股十大回購王」參考圖，要求做成 OPM 格式（2026-12-21）。
 * 數據：SEC EDGAR，截至 2026 Q3 止 12 個月（data/us-top10-buybacks-20261221.json，原值照錄）。
 *
 * 🔴 遵守：全英文、金額 $B 口徑、白底、右上 OPM 字標、統一頁尾聲明、無水印、無中文。
 * 版式參考 2026-12-17 us-top10-gainers 卡：眉標 → 兩行大標 → 橙規 → 表頭 → 行（排名＋圓徽＋代碼/名＋軌道條＋金額）→ 頁尾。
 *
 * 用法：
 *   NODE_PATH=./node_modules node scripts/build_us_top10_buybacks.js
 *   PREVIEW=1 NODE_PATH=./node_modules node scripts/build_us_top10_buybacks.js
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { pushFooter } = require('./lib/disclaimer');
const { textWidth } = require('./lib/fontwidths');

const BASE = path.join(__dirname, '..');
const DATA_FILE = process.env.BUYBACKS_DATA || 'us-top10-buybacks-20261221.json';
const D = JSON.parse(fs.readFileSync(path.join(BASE, 'data', DATA_FILE), 'utf8'));

const W = 1080, H = 1350, M = 60, CW = W - M * 2;
const FONT = 'MiSans';
const C = {
  bg: '#FFFFFF', ink: '#0B1220', gray: '#5C6675', dim: '#98A2B3',
  line: '#E4E7EC', track: '#EEF2F6', rank: '#B4BECB',
  accent: '#F1541E', accentHi: '#FF8A1E', value: '#067A64',
};

/* ---- 版面常量（1080×1350）---- */
const L = {
  eyebrowY: 73, eyebrowSize: 23, eyebrowLs: 1.2,
  logoH: 56, logoY: 38,
  title1Y: 147, title1Size: 56,
  title2Y: 249, title2Size: 108, title2Ls: -2.5,
  subY: 291, subSize: 26,
  ruleY: 318, ruleH: 7,
  colY: 361, colSize: 20, colLs: 1.4,
  rowTop: 378, pitch: 83, badge: 56,
  noteY: 1214, noteSize: 15,
};

/* ---- 素材 ---- */
const b64 = (buf) => 'data:image/png;base64,' + buf.toString('base64');
const OPM_BUF = fs.readFileSync(path.join(BASE, 'assets', 'opm-logo.png'));
const OPM_URI = b64(OPM_BUF);
const OPM_W = OPM_BUF.readUInt32BE(16), OPM_H = OPM_BUF.readUInt32BE(20);

const BADGE_DIR = path.join(BASE, 'assets', 'buybacks-top10');
function badgeUri(tk) {
  const f = path.join(BADGE_DIR, `${tk}.png`);
  if (!fs.existsSync(f)) throw new Error(`missing badge for ${tk}`);
  return b64(fs.readFileSync(f));
}

/* ---- 工具 ---- */
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const tw = (s, size, weight = 400) => textWidth(s, size, weight);
function t(x, y, s, { size = 24, weight = 400, fill = C.ink, anchor = 'start', ls = 0 } = {}) {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${esc(s)}</text>`;
}
const rrect = (x, y, w, h, r, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;

/* ---- 畫布 ---- */
const defs = [];
const svg = [];
svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
defs.push(`<linearGradient id="ruleG" x1="${M}" y1="0" x2="${W - M}" y2="0" gradientUnits="userSpaceOnUse">
  <stop offset="0" stop-color="${C.accentHi}"/><stop offset="1" stop-color="${C.accent}"/></linearGradient>`);

/* 軌道／條形幾何 */
const ROW_C = L.badge / 2;                  // 行內垂直中心（自 rowTop 起算）
const RANK_R = M + 28;                      // 排名數字右緣
const BADGE_X = RANK_R + 16;                // 圓徽左緣
const TXT_X = BADGE_X + L.badge + 16;       // 代碼左緣
const TRACK_X = 340, TRACK_W = 462, BAR_H = 20;
const VAL_R = W - M;

defs.push(`<linearGradient id="barG" x1="${TRACK_X}" y1="0" x2="${TRACK_X + TRACK_W}" y2="0" gradientUnits="userSpaceOnUse">
  <stop offset="0" stop-color="#5AD5BD"/><stop offset="1" stop-color="#00A98C"/></linearGradient>`);

/* ---- 背景 ---- */
svg.push(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);

/* ---- 右上 OPM 字標 ---- */
{
  const lw = Math.round(L.logoH * OPM_W / OPM_H);
  svg.push(`<image x="${W - M - lw}" y="${L.logoY}" width="${lw}" height="${L.logoH}" href="${OPM_URI}" image-rendering="optimizeQuality"/>`);
}

/* ---- 眉標 ---- */
svg.push(t(M, L.eyebrowY, D.eyebrow, { size: L.eyebrowSize, weight: 700, fill: C.accent, ls: L.eyebrowLs }));

/* ---- 標題 ---- */
const t1 = D.title_top;
svg.push(t(M, L.title1Y, t1, { size: L.title1Size, weight: 700, fill: C.ink, ls: -1 }));

/* 第二行：前半墨色 + 後半橙色漸變（整行寬度自適應 ≤ CW） */
{
  const [a, b] = D.title_big;
  const gap = ' ';
  const full = a + gap + b;
  const nChars = [...full].length;
  const units = [...full].reduce((w, ch) => w + tw(ch, 1, 700), 0);       // 每 1px 字級的整行寬
  const S = Math.min(L.title2Size, Math.floor((CW - 4 - nChars * L.title2Ls) / units));
  const wA = tw(a, S, 700), wSp = tw(gap, S, 700);
  const kx = M + wA + wSp + 2 * L.title2Ls;
  const kw = tw(b, S, 700);
  defs.push(`<linearGradient id="kingG" x1="${kx}" y1="0" x2="${kx + kw}" y2="0" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${C.accentHi}"/><stop offset="1" stop-color="${C.accent}"/></linearGradient>`);
  svg.push(t(M, L.title2Y, a, { size: S, weight: 700, fill: C.ink, ls: L.title2Ls }));
  svg.push(t(kx, L.title2Y, b, { size: S, weight: 700, fill: 'url(#kingG)', ls: L.title2Ls }));

}

/* ---- 副標 ---- */
svg.push(t(M, L.subY, D.subtitle, { size: L.subSize, weight: 400, fill: C.gray }));

/* ---- 橙色規則線 ---- */
svg.push(rrect(M, L.ruleY, CW, L.ruleH, L.ruleH / 2, 'url(#ruleG)'));

/* ---- 表頭 ---- */
svg.push(t(M, L.colY, D.col_labels.left, { size: L.colSize, weight: 700, fill: C.dim, ls: L.colLs }));
svg.push(t(W - M, L.colY, D.col_labels.right, { size: L.colSize, weight: 700, fill: C.dim, ls: L.colLs, anchor: 'end' }));

/* ---- 排名行 ---- */
const MAX = Math.max(...D.rows.map((r) => r.val));
D.rows.forEach((r, i) => {
  const top = L.rowTop + i * L.pitch;
  const cy = top + ROW_C;

  /* 排名 */
  svg.push(t(RANK_R, cy + 8, String(r.rank), { size: 24, weight: 700, fill: C.rank, anchor: 'end' }));

  /* 圓徽 */
  svg.push(`<image x="${BADGE_X}" y="${cy - L.badge / 2}" width="${L.badge}" height="${L.badge}" href="${badgeUri(r.tk)}" image-rendering="optimizeQuality"/>`);

  /* 代碼 + 公司名 */
  svg.push(t(TXT_X, cy - 3, r.tk, { size: 30, weight: 700, fill: C.ink, ls: -0.6 }));
  svg.push(t(TXT_X + 1, cy + 23, r.name, { size: 18, weight: 400, fill: C.gray }));

  /* 軌道 + 條形 */
  const ty = cy - BAR_H / 2;
  svg.push(rrect(TRACK_X, ty, TRACK_W, BAR_H, BAR_H / 2, C.track));
  const bw = Math.max(BAR_H, TRACK_W * r.val / MAX);
  svg.push(rrect(TRACK_X, ty, bw, BAR_H, BAR_H / 2, 'url(#barG)'));

  /* 金額 */
  svg.push(t(VAL_R, cy + 11, r.value, { size: 34, weight: 700, fill: C.value, anchor: 'end' }));
});

/* ---- 口徑註 ---- */
svg.push(t(M, L.noteY, D.note, { size: L.noteSize, weight: 400, fill: C.dim }));

/* ---- 頁尾（統一免責聲明）---- */
pushFooter(t, svg, { M, W, H, C, handle: '@onepagemarket', meta: D.meta });

svg.push('</svg>');
svg.splice(1, 0, `<defs>${defs.join('\n')}</defs>`);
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
  fitTo: { mode: 'width', value: W },
  font: { fontFiles, loadSystemFonts: true, defaultFontFamily: FONT },
  background: C.bg,
}).render().asPng();
const out = path.join(outDir, `${stem}.png`);
fs.writeFileSync(out, png);
console.log('PNG ->', out, `(${(png.length / 1024).toFixed(0)} KB)`);

/* 文案 */
fs.writeFileSync(path.join(outDir, `caption-${stem}.txt`), D.caption);
console.log('caption chars:', D.caption.length);
