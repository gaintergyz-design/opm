/**
 * The Close — 1080x1350 PNG 產生器
 * 輸入：data/close.json    輸出：out/the-close-<session>.png
 *
 * 2026-10-22 改版（阿澤定稿）：
 *   · Top 20 由雙列改**單列**（20 行 × 38px）
 *   · 每隻個股都顯示**漲跌幅**（方向色 + 正負號）
 *   · 刪除「Breadth 市場寬度」與「Earnings 明日財報」兩個模塊
 *   · 數據源：Yahoo Finance screener（官方收盤價 × 官方成交量，與真實成交額核對偏差 <1%）
 *     ——2026-10-26 阿澤欽定全線棄用東方財富（GitHub runner 上連續回空，IP 被擋）
 *
 * 用法：NODE_PATH=<workspace>/node_modules node scripts/build_close.js
 *       PREVIEW=1 ... → 寫到 out/_preview/（不污染正式產物）
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { pushFooter } = require('./lib/disclaimer');
const { brandMark } = require('./lib/brand');

const BASE = path.join(__dirname, '..');
const DATA_PATH = process.env.CLOSE_DATA || path.join(BASE, 'data', 'close.json');
const OUT_SUFFIX = process.env.CLOSE_SUFFIX || '';
const D = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const LOGO_PATH = path.join(BASE, 'data', 'logos.json');
const LOGOS = fs.existsSync(LOGO_PATH) ? JSON.parse(fs.readFileSync(LOGO_PATH, 'utf8')) : {};

// ============ CONFIG ============
const CFG = {
  W: 1080, H: 1350, M: 48,
  colors: {
    bg: '#FFFFFF', ink: '#0B1220', gray: '#5C6675', dim: '#98A2B3',
    line: '#E4E7EC', amber: '#BA7517', amberBg: '#FAEEDA', amberInk: '#854F0B',
    up: '#12A263', down: '#DE3A1B', track: '#F2F4F7',
  },
  font: 'MiSans',
  // 水印：正中、低透明度（防盜圖，不干擾閱讀）
  watermark: { text: '@onepagemarket', size: 132, opacity: 0, angle: -24 },
};
const { W, M, colors: C } = CFG;
const H = CFG.H;
// ===============================

let uid = 0, defs = [];
function logoAt(ticker, x, cy, size) {
  const id = `lp${uid++}`;
  const r = size / 2;
  const ring = `<circle cx="${x + r}" cy="${cy}" r="${r}" fill="none" stroke="#D6DAE1" stroke-width="1.5"/>`;
  const uri = LOGOS[ticker];
  if (!uri) {
    return `<circle cx="${x + r}" cy="${cy}" r="${r}" fill="#F6F7F9"/>` + ring;
  }
  defs.push(`<clipPath id="${id}"><circle cx="${x + r}" cy="${cy}" r="${r}"/></clipPath>`);
  // 圖不鋪滿直徑：留 4% 餘量（配合 logo 素材本身的內縮留白），避免圓形裁切切到四角
  const inner = size * 0.96;
  const off = (size - inner) / 2;
  return `<g clip-path="url(#${id})"><image x="${x + off}" y="${cy - r + off}" width="${inner}" height="${inner}" href="${uri}" image-rendering="optimizeQuality"/></g>` + ring;
}
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function t(x, y, s, { size = 24, weight = 400, fill = C.ink, anchor = 'start', ls = 0 } = {}) {
  return `<text x="${x}" y="${y}" font-family="${CFG.font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${esc(s)}</text>`;
}
const pctStr = (v) => {
  if (typeof v !== 'number') return '—';
  return (v >= 0 ? '+' : '\u2212') + Math.abs(v).toFixed(2) + '%';
};
const pctColor = (v) => (typeof v === 'number' && v < 0 ? C.down : C.up);
const bill = (n) => {
  if (typeof n !== 'number') return '—';
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(0) + 'M';
  return String(Math.round(n));
};
const longDate = (iso) => {
  const d = new Date(iso + 'T12:00:00');
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

// ---------- 版面常數（兩列 × 10 行 · 指數上三下二 · 無成交額） ----------
const CW = W - M * 2;            // 984
const COL_GAP = 28;
const COL_W = (CW - COL_GAP) / 2;   // 478
const COL_X = [M, M + COL_W + COL_GAP];  // [48, 554]
const ROW_H = 63;
const PER_COL = 10;

// 每列內部相對座標
const RANK_OFF = 26;             // 右對齊
const LOGO_OFF = 36;
const LOGO_S = 44;               // logo 再加大（原 36）
const TICKER_OFF = 90;
const TICKER_SIZE = 24;          // 股票代碼縮小（原 30）
const BAR_OFF = 182, BAR_MAX = 166;   // 柱圖右移，與代碼留出間距
const PCT_OFF = COL_W;           // 右對齊在列右緣

const rows = (D.volume && D.volume.rows) || [];
const maxDV = Math.max(1, ...rows.map((r) => r.dollar_volume || 0));

const Y_TOP_LABEL = 530;
const LIST_TOP = 566;
const LIST_BOTTOM = LIST_TOP + PER_COL * ROW_H;   // 1196，距頁腳線 1232 留 36px

let svg = [];
svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
svg.push(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);

// ---------- 水印（先畫，內容壓在上面）----------
const wm = CFG.watermark;
svg.push(`<g transform="translate(${W / 2} ${H / 2}) rotate(${wm.angle})" opacity="${wm.opacity}">
  ${t(0, 0, wm.text, { size: wm.size, weight: 700, fill: C.ink, anchor: 'middle', ls: 6 })}
</g>`);

// ---------- 頁首 ----------
svg.push(t(M, 122, 'The Close', { size: 80, weight: 700, ls: -1.5 }));
svg.push(t(M, 168, `${longDate(D.session)} · 16:15 ET`, { size: 26, fill: C.gray }));

// 右上角 OPM 標識（取代 @onepagemarket pill，2026-11-10 阿澤定）
brandMark(svg);
const handle = D.handle || '@onepagemarket';   // 頁腳署名仍用

// 規則線
svg.push(`<rect x="${M}" y="200" width="${CW}" height="6" fill="${C.amber}"/>`);

// ---------- 指數（上三下二，居中）----------
const idx = D.indexes || [];
// 上排 3 個：S&P / Nasdaq / Dow Jones；下排 2 個：Russell 2000 / SOX
const idxTop = idx.slice(0, 3);
const idxBottom = idx.slice(3);
const idxCol = CW / 3;           // 三等欄；下排兩個佔前兩欄，跟上排左對齊
const drawIndex = (it, x, yLabel, yPct) => {
  svg.push(t(x, yLabel, it.label, { size: 24, fill: C.gray, anchor: 'start' }));
  svg.push(t(x, yPct, pctStr(it.pct), { size: 58, weight: 700, fill: pctColor(it.pct), anchor: 'start' }));
};
idxTop.forEach((it, i) => drawIndex(it, M + idxCol * i, 258, 328));
idxBottom.forEach((it, i) => drawIndex(it, M + idxCol * i, 392, 462));

// ---------- 成交額榜（單列 20 行）----------
function sectionLabel(x, y, label) {
  svg.push(`<rect x="${x}" y="${y - 20}" width="6" height="24" fill="${C.amber}"/>`);
  svg.push(t(x + 18, y, label, { size: 24, fill: C.gray }));
}
sectionLabel(M, Y_TOP_LABEL, `Top ${rows.length || 20} stocks by turnover`);
svg.push(t(W - M, Y_TOP_LABEL, 'bar = turnover', { size: 22, fill: C.dim, anchor: 'end' }));

rows.forEach((r, i) => {
  const col = Math.floor(i / PER_COL);     // 0 左 / 1 右
  const row = i % PER_COL;
  const cx = COL_X[col];
  const y = LIST_TOP + row * ROW_H;
  const mid = y + ROW_H / 2;

  svg.push(t(cx + RANK_OFF, mid + 8, String(i + 1), { size: 21, fill: C.dim, anchor: 'end' }));
  svg.push(logoAt(r.ticker, cx + LOGO_OFF, mid, LOGO_S));
  svg.push(t(cx + TICKER_OFF, mid + 9, r.ticker, { size: TICKER_SIZE, weight: 700 }));
  // 條長 = 成交額；顏色 = 當日漲跌方向
  const bw = Math.max(6, Math.round((r.dollar_volume || 0) / maxDV * BAR_MAX));
  svg.push(`<rect x="${cx + BAR_OFF}" y="${mid - 6}" width="${BAR_MAX}" height="12" rx="2" fill="${C.track}"/>`);
  svg.push(`<rect x="${cx + BAR_OFF}" y="${mid - 6}" width="${bw}" height="12" rx="2" fill="${pctColor(r.pct)}" opacity="0.85"/>`);
  // 漲跌幅（右緣）
  svg.push(t(cx + PCT_OFF, mid + 10, pctStr(r.pct), { size: 30, weight: 700, fill: pctColor(r.pct), anchor: 'end' }));
});

// ---------- 頁腳（統一聲明三行；不寫 Source）----------
pushFooter(t, svg, { M, W, H, C, handle });

svg.push('</svg>');
svg.splice(1, 0, `<defs>${defs.join('')}</defs>`);
const svgStr = svg.join('\n');

// 調排版用：PREVIEW=1 寫到 out/_preview/（不污染正式產物與 git）
const outDir = path.join(BASE, 'out', process.env.PREVIEW ? '_preview' : '');
fs.mkdirSync(outDir, { recursive: true });
const stamp = String(D.session || 'x').replace(/-/g, '');
fs.writeFileSync(path.join(outDir, `the-close-${stamp}${OUT_SUFFIX}.svg`), svgStr);

// 字體：專案內 assets/fonts（雲端 CI 用）優先，退回系統字體
const FONT_DIRS = [path.join(BASE, 'assets', 'fonts'),
                   path.join(process.env.HOME || '', 'Library', 'Fonts')];
const fontFiles = ['MiSans-Bold.ttf', 'MiSans-Medium.ttf', 'MiSans-Regular.ttf']
  .map((f) => FONT_DIRS.map((d) => path.join(d, f)).find((p) => fs.existsSync(p)))
  .filter(Boolean);

const resvg = new Resvg(svgStr, {
  // 2× 超采樣（2160px）再由 downscale_png.py LANCZOS 縮回 1080：
  // 向量（字/圓環）與位圖 logo 全部邊緣更平滑（2026-10-26 阿澤反饋鋸齒）
  fitTo: { mode: 'width', value: W * 2 },
  font: { fontFiles, loadSystemFonts: true, defaultFontFamily: CFG.font },
  background: C.bg,
});
const png = resvg.render().asPng();
const out = path.join(outDir, `the-close-${stamp}${OUT_SUFFIX}.png`);
fs.writeFileSync(out, png);
console.log('PNG ->', out, `(${(png.length / 1024).toFixed(0)} KB)`);
