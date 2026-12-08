/**
 * OPM-專題卡：Bitcoin's five 50%+ drawdowns · 1080×1350 · 上三下二 5 段走勢圖
 *
 * 觸發：阿澤「做一個OPM格式圖，上三下二5段走勢圖」+ 中文貼文（2026-12-08）
 * 🔴 OPM 卡全英文。貼文有給 → caption 照譯全文（保留標題/段落/全部數字/論證順序）。
 * 🔴 圖表卡不加附註：不畫小結句、不畫口徑說明；只保留統一頁腳免責聲明。
 *
 * 數據：data/btc-five-drawdowns-20261208.json
 *   - 後 3 段（2017-18 / 2021-22 / 2025-26）用 Yahoo BTC-USD 真實日線降採樣；
 *   - 前 2 段（2011 / 2013-15）Yahoo 無早期數據，用歷史公開關鍵價位構造示意曲線；
 *   - 五段幅度嚴格按貼文 -92/-83/-84/-81/-68，曲線末端精確落在各自幅度；
 *   - 所有段落縱軸統一映射 0%→-100%，跨卡可直接對比「幅度收窄」。
 *   - source 欄仅存資料說明，不上卡。
 *
 * 🔴 M=60 全局安全邊距；眉題頂對齊右上 OPM logo；標題兩行同字級；
 *    區塊間距拉開、內容鋪到頁腳上方；resvg 顯式載入 MiSans 三字重。
 *
 * 用法：
 *   PREVIEW=1 NODE_PATH=./node_modules node scripts/build_btc_five_drawdowns.js
 *   NODE_PATH=./node_modules node scripts/build_btc_five_drawdowns.js
 */
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { pushFooter } = require('./lib/disclaimer');

const BASE = path.join(__dirname, '..');
const W = 1080, H = 1350, M = 60, CW = W - M * 2;   // 🔴 M=60
const FONT = 'MiSans';
const C = {
  bg: '#FFFFFF', ink: '#0B1220', gray: '#5C6675', dim: '#98A2B3',
  line: '#E4E7EC', panel: '#F9FAFC', panelLine: '#ECEEF2',
  down: '#F1541E', downInk: '#D1400F', downTint: '#FCEDE6',
  grid: '#E8EBF0',
};
const OPM_BUF = fs.readFileSync(path.join(BASE, 'assets', 'opm-logo.png'));
const OPM_URI = 'data:image/png;base64,' + OPM_BUF.toString('base64');
const OPM_W = OPM_BUF.readUInt32BE(16), OPM_H = OPM_BUF.readUInt32BE(20);

const SEGS = JSON.parse(fs.readFileSync(path.join(BASE, 'data', 'btc-five-drawdowns-20261208.json'), 'utf8'));

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function t(x, y, s, { size = 24, weight = 400, fill = C.ink, anchor = 'start', ls = 0 } = {}) {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${esc(s)}</text>`;
}
const rrect = (x, y, w, h, r, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;

/* 上排 3 格：x=60/387/714，PW=306，gap=21 → 末緣 1020=W-M */
/* 下排 2 格：x=60/552，PW=468，gap=24 → 末緣 1020=W-M */
const PW_TOP = 306, GAP_TOP = 21;
const PW_BOT = 468, GAP_BOT = 24;
const GX = {
  top: [M, M + PW_TOP + GAP_TOP, M + 2 * (PW_TOP + GAP_TOP)],
  bot: [M, M + PW_BOT + GAP_BOT],
};
const ROW_Y = [258, 754];
const ROW_H = 468;

function panel(s, x0, y0, PW, pr = 1) {
  const svg = [];
  const PH = ROW_H;
  svg.push(rrect(x0, y0, PW, PH, 18, C.panel, `stroke="${C.panelLine}" stroke-width="1"`));

  /* 🔴 動效：百分比隨走勢推進遞增；progress=1 時精確等於 s.depth */
  const nPts = s.pts.length;
  const curIdx = Math.round((nPts - 1) * pr);
  const curDepth = pr >= 1 ? s.depth : Math.round(-s.pts[curIdx][1]);

  /* 頭部：左年份 / 右回撤幅度（同一字級大字） */
  svg.push(t(x0 + 22, y0 + 52, s.year, { size: 36, weight: 700 }));
  svg.push(t(x0 + PW - 22, y0 + 52, `-${curDepth}%`, { size: 30, weight: 700, fill: C.downInk, anchor: 'end' }));
  svg.push(t(x0 + 22, y0 + 80, s.event, { size: 17, fill: C.gray }));

  /* 曲線繪圖區：縱軸統一 0%（頂）→ -100%（底），跨卡可比 */
  const cx0 = x0 + 22, cx1 = x0 + PW - 22;
  const cy0 = y0 + 108, cy1 = y0 + 408;   // 高 300
  const Y = (dd) => cy0 + (-dd / 100) * (cy1 - cy0);   // dd<=0，末端 -depth → 越低

  /* Grid：0% / -50% / -100% 三條極淡參考線 */
  [0, -50, -100].forEach((lv) => {
    const yy = Y(lv);
    svg.push(`<line x1="${cx0}" y1="${yy.toFixed(1)}" x2="${cx1}" y2="${yy.toFixed(1)}" stroke="${C.grid}" stroke-width="1" ${lv === -50 ? 'stroke-dasharray="4 5"' : ''}/>`);
  });

  /* 面积：曲线到底线之间填充淡红（色块在线下方）；🔴 随进度推进 */
  const pts = s.pts.map(([fx, dd]) => [cx0 + fx * (cx1 - cx0), Y(dd)]);
  const shown = pts.slice(0, curIdx + 1);
  const linePts = shown.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const lastShown = shown[shown.length - 1];
  const area = `M ${cx0.toFixed(1)},${cy1.toFixed(1)} L ` +
    shown.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L ') +
    ` L ${lastShown[0].toFixed(1)},${cy1.toFixed(1)} Z`;
  svg.push(`<path d="${area}" fill="url(#downFill)" />`);
  svg.push(`<polyline points="${linePts}" fill="none" stroke="${C.down}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`);

  /* 末端圓點（不加幅度小字：幅度已在頭部大字顯示）；🔴 隨進度推進 */
  const [ex, ey] = lastShown;
  svg.push(`<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="5.5" fill="${C.down}" stroke="#FFFFFF" stroke-width="2"/>`);

  /* 底部軸標：起 → 訖 */
  svg.push(t(cx0, y0 + 442, `${s.start_label}  \u2192  ${s.end_label}`, { size: 15, fill: C.dim }));
  return svg.join('\n');
}

function buildCardSvg(progress = 1) {
  const pr = Math.max(0, Math.min(1, progress));
  const defs = [], svg = [];
  svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  defs.push(`<linearGradient id="bgG" x1="0" y1="0" x2="0.3" y2="1">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset="0.6" stop-color="#FBFCFE"/>
    <stop offset="1" stop-color="#F2F5F9"/></linearGradient>`);
  defs.push(`<linearGradient id="ruleG" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#BA7517"/><stop offset="1" stop-color="#E3B063"/></linearGradient>`);
  defs.push(`<linearGradient id="downFill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${C.down}" stop-opacity="0.16"/>
    <stop offset="1" stop-color="${C.down}" stop-opacity="0.02"/></linearGradient>`);
  svg.push(`<rect width="${W}" height="${H}" fill="url(#bgG)"/>`);

  /* 右上 OPM 字標 */
  const lh = 56, lw = Math.round(lh * OPM_W / OPM_H);
  svg.push(`<image x="${W - M - lw}" y="42" width="${lw}" height="${lh}" href="${OPM_URI}" image-rendering="optimizeQuality"/>`);

  /* 眉題：頂對齊 OPM logo（logo y=42 → eyebrow baseline≈64） */
  svg.push(t(M, 64, 'CRYPTO  \u00B7  DRAWDOWN HISTORY', { size: 22, weight: 700, fill: C.gray, ls: 2 }));

  /* 標題：兩行同字級 */
  const TITLE = 58;
  svg.push(t(M, 152, "Bitcoin's five 50%+ drawdowns", { size: TITLE, weight: 700, ls: -1.2 }));
  svg.push(t(M, 220, '2011 \u2014 2026', { size: TITLE, weight: 700, ls: -1.2 }));
  svg.push(`<rect x="${M}" y="240" width="${CW}" height="3" fill="url(#ruleG)" rx="1.5"/>`);

  /* 上三 */
  GX.top.forEach((x, i) => svg.push(panel(SEGS[i], x, ROW_Y[0], PW_TOP, pr)));
  /* 下二 */
  GX.bot.forEach((x, i) => svg.push(panel(SEGS[i + 3], x, ROW_Y[1], PW_BOT, pr)));

  /* 🔴 不加附註 */
  pushFooter(t, svg, {
    M, W, H, C, handle: '@onepagemarket',
    meta: 'BTC \u00B7 MAX DRAWDOWN DEPTH \u00B7 2011\u20132026',
  });

  svg.push('</svg>');
  svg.splice(1, 0, `<defs>${defs.join('')}</defs>`);
  return svg.join('\n');
}

const CAPTION =
  `Bitcoin has been through four 50%+ drawdowns in its history:\n\n` +
  `2011, the Mt.Gox hack \u2014 max drawdown ~-92%.\n` +
  `2013 to 2015, the exchange-collapse wave \u2014 max drawdown ~-83%.\n` +
  `2017 to 2018, the ICO bubble burst \u2014 max drawdown ~-84%.\n` +
  `2021 to 2022, the Terra and FTX collapse \u2014 max drawdown ~-81%.\n` +
  `2025 to 2026, this cycle's sustained ETF outflows plus the quantum-security shock \u2014 max drawdown ~-68%.\n\n` +
  `Compared with the first four, three structural differences are worth watching:\n\n` +
  `First, the drawdowns are getting shallower. A larger market, a higher share of institutional holdings and deeper liquidity have brought resilience.\n\n` +
  `Second, the driver has shifted from "internal collapse" to "external reflection." The core triggers of the first four all came from inside crypto: the Mt.Gox theft, exchange runs, ICO fraud, Terra depegging, FTX misusing customer assets. The selling pressure came from a credit collapse within the crypto ecosystem itself. This round, the pressure mainly comes from Wall Street institutions adjusting macro risk exposure through ETFs and regulated channels, plus a trust shock triggered by quantum security. The source of risk has moved from inside crypto to an external reflection.\n\n` +
  `Third, the absolute amount of value wiped out is the largest ever. At a peak of $126,000, BTC's total market cap once reached about $2.5T; at $40,844 it shrank to about $810B \u2014 nearly $1.7T evaporated. That exceeds the dollar-denominated wealth destruction of any of the first three rounds.\n\n` +
  `Five variables to watch next:\n\n` +
  `The December 9 FOMC meeting. This week is a global super-central-bank week: the Fed, the RBA, the RBNZ, the BoC and the SNB will announce rate decisions in turn. The Fed's FOMC statement and economic projections land at 3:00 a.m. Beijing time on Thursday; if rate-cut expectations fade, risk assets could come under further pressure.\n\n` +
  `When ETF flows reverse. November saw $6.2B of net outflows, the largest monthly outflow since the ETFs launched. Bloomberg reports ETF investors are sitting on about $35B of unrealized losses. If net outflows keep narrowing and turn into inflows over the next two weeks, the bottom signal from institutional money would be fairly clear. If outflows persist, BTC could probe lower.\n\n` +
  `When total stablecoin supply turns from falling to rising. Darkfost data shows the monthly average change of combined USDT and USDC market cap hit an all-time low in mid-November, worsening the liquidity squeeze. Total stablecoin market cap is the on-chain water level of crypto. If it stops falling and rebounds, the signal that off-chain money is returning would be in place.`;

if (require.main === module) {
  const svgStr = buildCardSvg();
  const outDir = path.join(BASE, 'out', process.env.PREVIEW ? '_preview' : '');
  fs.mkdirSync(outDir, { recursive: true });
  const stem = 'btc-five-drawdowns-20261208';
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
  console.log('PNG ->', out, `(${(png.length / 1024).toFixed(0)} KB)`);
  fs.writeFileSync(path.join(outDir, `caption-${stem}.txt`), CAPTION);
  console.log('caption chars:', CAPTION.length);

  if (!process.env.PREVIEW) {
    const genFile = path.join(BASE, 'out', 'gen-times.json');
    let genMap = {};
    try { genMap = JSON.parse(fs.readFileSync(genFile, 'utf8')); } catch (e) {}
    genMap[`${stem}.png`] = Math.floor(Date.now() / 1000);
    fs.writeFileSync(genFile, JSON.stringify(genMap));
  }
}
module.exports = { buildCardSvg, CAPTION };
