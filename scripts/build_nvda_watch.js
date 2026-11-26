/**
 * OPM 專題卡 · Nvidia Credit Watch · 1080×1080（正方形）
 *
 * 🔴 OPM 純英文號：卡片上不出現任何中文。
 * 2026-11-26 阿澤欽定改版：
 *   - 只列兩條變化：Moody's 展望下調（Nov 18）＋ S&P 負面觀察名單（Nov 25）。
 *   - 去掉所有附註：無 callout 黑條、無 footnote、無 source 行。
 *   - 尺寸改正方形 1080×1080。
 *   - S&P 列：評級 AA 不變 → 新膠囊用淡色 tint（非實色），動作 pill「NEG. WATCH」。
 *
 * 數據：data/nvda-watch.json。
 * 機構 logo：assets/logos/MCO.png / SPGI.png。
 *
 * 用法：NODE_PATH=./node_modules node scripts/build_nvda_watch.js
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { pushFooter } = require('./lib/disclaimer');
const { brandMark } = require('./lib/brand');
const { textWidth } = require('./lib/fontwidths');

const BASE = path.join(__dirname, '..');
const D = JSON.parse(fs.readFileSync(path.join(BASE, 'data', 'nvda-watch.json'), 'utf8'));

const W = 1080, H = 1080, M = 48, CW = W - M * 2;
const C = {
  bg: '#FFFFFF', ink: '#0B1220', gray: '#5C6675', dim: '#98A2B3',
  line: '#E4E7EC', body: '#3A4453', hair: '#EFF2F6',
};
const FONT = 'MiSans';
const handle = '@onepagemarket';

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function t(x, y, s, { size = 24, weight = 400, fill = C.ink, anchor = 'start', ls = 0, op = 1 } = {}) {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}" opacity="${op}">${esc(s)}</text>`;
}
const rr = (x, y, w, h, r, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const tw = (s, size, weight = 400) => textWidth(s, size, weight);
function cw(s, size, weight = 400) {
  let w = 0;
  for (const ch of String(s == null ? '' : s)) {
    const c = ch.codePointAt(0);
    if (c >= 0x2E80 && c <= 0xFFEF) w += 100;
    else if (c >= 32 && c <= 126) w += textWidth(ch, 100, weight);
    else w += 60;
  }
  return w * size / 100;
}
const fit = (s, size, max, weight = 700) =>
  cw(s, size, weight) > max ? Math.floor(size * max / cw(s, size, weight)) : size;

/* 機構 logo：白底圓徽（寬字標 SPGI 用 contain 不裁切） */
const AGENCY_LOGO = {};
for (const g of D.agencies) {
  if (!g.logo) continue;
  const p = path.join(BASE, 'assets', 'logos', g.logo);
  if (fs.existsSync(p)) AGENCY_LOGO[g.key] = 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
}
function agencyBadge(a, cx, cy, g, r = 22, wide = false) {
  a.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="#E1E7EE" stroke-width="1.4"/>`);
  if (g.key === 'sp') {
    a.push(t(cx, cy + r * 0.34, 'S&P', { size: r * 0.68, weight: 700, fill: '#D50032', anchor: 'middle' }));
    return;
  }
  const uri = AGENCY_LOGO[g.key];
  if (uri) {
    const s = wide ? r * 1.05 : r * 1.55;
    a.push(`<image x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" href="${uri}" preserveAspectRatio="xMidYMid meet" image-rendering="optimizeQuality"/>`);
  } else {
    a.push(t(cx, cy + r * 0.36, g.key.slice(0, 1).toUpperCase(), { size: r * 0.95, weight: 700, fill: '#6B7280', anchor: 'middle' }));
  }
}

let defs = [];
defs.push(`<linearGradient id="bgG" x1="0" y1="0" x2="0.3" y2="1">
  <stop offset="0" stop-color="#FFFFFF"/><stop offset="0.58" stop-color="#FAFCFE"/>
  <stop offset="1" stop-color="#F1F5F9"/></linearGradient>`);
defs.push(`<linearGradient id="ruleG" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#00A98C"/><stop offset="0.5" stop-color="#FFB01C"/>
  <stop offset="0.75" stop-color="#FF8A1E"/><stop offset="1" stop-color="#F1541E"/></linearGradient>`);

const a = [];
a.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
a.push(rr(0, 0, W, H, 0, 'url(#bgG)'));
brandMark(a);

/* ---------------- 頁首 ---------------- */
a.push(t(M, 76, D.kicker, { size: 17, weight: 500, fill: '#8B95A5', ls: 3 }));
const TS = 76, AVAIL_T = CW - 104;
a.push(t(M, 152, D.title, { size: fit(D.title, TS, AVAIL_T), weight: 700, ls: -1.6 }));
a.push(t(M, 202, D.subtitle, { size: fit(D.subtitle, 28, CW, 400), fill: C.gray }));
a.push(rr(M, 222, CW, 6, 3, 'url(#ruleG)'));

/* ---------------- 兩大區塊：公司一行、評級變化一行（字級放大，給人看） ---------------- */
const BLK_Y0 = 306, BLK_H = 322;
const BX0 = M, BX1 = W - M;

function moveArrow(x1, x2, cy, color) {
  a.push(`<line x1="${x1.toFixed(1)}" y1="${cy}" x2="${(x2 - 9).toFixed(1)}" y2="${cy}" stroke="${color}" stroke-width="4" opacity="0.85"/>`);
  a.push(`<polygon points="${(x2 - 9).toFixed(1)},${cy - 8} ${x2.toFixed(1)},${cy} ${(x2 - 9).toFixed(1)},${cy + 8}" fill="${color}" opacity="0.95"/>`);
}

D.moves.forEach((mv, i) => {
  const y0 = BLK_Y0 + i * BLK_H;
  const st = D.status[mv.status];
  const g = D.agencies.find((g) => g.key === mv.key) || D.agencies[0];

  /* ── 第一行：徽章＋公司名（左） ＋ 動作 pill＋日期（右） ── */
  const headCy = y0 + 44;
  agencyBadge(a, M + 30, headCy, g, 30, g.key === 'sp');
  a.push(t(M + 76, headCy + 11, mv.agency, { size: 34, weight: 700 }));
  a.push(t(M + 76, headCy + 42, mv.detail, { size: 18, fill: C.gray }));

  const actStr = mv.action;
  const actW = cw(actStr, 26, 700) + 40;
  a.push(rr(BX1 - actW, headCy - 26, actW, 46, 10, st.tint));
  a.push(t(BX1 - actW / 2, headCy + 8, actStr, { size: 26, weight: 700, fill: st.ink, anchor: 'middle' }));
  a.push(t(BX1, headCy + 62, mv.date, { size: 20, weight: 500, fill: C.gray, anchor: 'end' }));

  /* ── 第二行：舊 → 新 大膠囊，整排鋪滿 ── */
  const capY = y0 + 118, CAP_H = 118, cy = capY + CAP_H / 2;
  const oldW = 344, newW = 486;
  const oldStr = mv.old, newStr = mv.new;
  a.push(rr(BX0, capY, oldW, CAP_H, 18, '#F1F4F8'));
  a.push(t(BX0 + oldW / 2, cy + 18, oldStr,
    { size: fit(oldStr, 52, oldW - 36, 600), weight: 600, fill: '#8B95A5', anchor: 'middle' }));
  const newX = BX0 + oldW + 78;
  moveArrow(BX0 + oldW + 18, newX - 18, cy, st.ink);
  if (mv.new_solid) {
    a.push(rr(newX, capY, newW, CAP_H, 18, st.color));
    a.push(t(newX + newW / 2, cy + 19, newStr,
      { size: fit(newStr, 62, newW - 40, 700), weight: 700, fill: '#FFFFFF', anchor: 'middle' }));
  } else {
    a.push(rr(newX, capY, newW, CAP_H, 18, st.tint, `stroke="${st.color}" stroke-width="2.2" stroke-dasharray="10 7"`));
    a.push(t(newX + newW / 2, cy + 19, newStr,
      { size: fit(newStr, 62, newW - 40, 700), weight: 700, fill: st.ink, anchor: 'middle' }));
  }

  if (i < D.moves.length - 1) {
    a.push(`<line x1="${M}" y1="${y0 + BLK_H - 30}" x2="${W - M}" y2="${y0 + BLK_H - 30}" stroke="${C.hair}" stroke-width="1"/>`);
  }
});

/* ---------------- 頁腳（統一聲明，無附註） ---------------- */
pushFooter(t, a, { M, W, H, C: { line: C.line, dim: C.dim }, meta: D.asof, handle });

a.push('</svg>');
a.splice(1, 0, `<defs>${defs.join('')}</defs>`);
const svgStr = a.join('\n');

const outDir = path.join(BASE, 'out');
fs.mkdirSync(outDir, { recursive: true });
const stem = `nvda-watch-${D.stamp}`;
fs.writeFileSync(path.join(outDir, `${stem}.svg`), svgStr);

const sub = path.join(BASE, 'assets', 'fonts');
const full = path.join(process.env.HOME || '', 'Library', 'Fonts');
const fontFiles = ['MiSans-Bold.ttf', 'MiSans-Medium.ttf', 'MiSans-Regular.ttf']
  .map((f) => [path.join(sub, f), path.join(full, f)].find((p) => fs.existsSync(p)))
  .filter(Boolean);
const png = new Resvg(svgStr, {
  fitTo: { mode: 'width', value: W * 2 },
  font: { fontFiles, loadSystemFonts: true, defaultFontFamily: FONT },
  background: C.bg,
}).render().asPng();
const out = path.join(outDir, `${stem}.png`);
fs.writeFileSync(out, png);
console.log('PNG ->', out, `(${(png.length / 1024).toFixed(0)} KB)`);
