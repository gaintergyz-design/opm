/**
 * OPM-專題卡影片：Bitcoin's five 50%+ drawdowns（上三下二 5 段走勢圖）
 * → 8 秒 MP4（1080×1350，24fps），配樂 out/crash-to-bottom-bgm.wav（沿用）
 *
 * 🔴 阿澤欽定：唯二動效 = ①五格走勢線同步由起點推進到低點（色塊/末端點隨之推進）
 *    ②頭部百分比數字隨各自曲線深度遞增（-0% → 最終幅度）。
 *    其餘元素（標題、眉題、OPM logo、年份、事件、軸標、規則線、頁尾）逐幀完全不動。
 *    做法：逐幀呼叫 build_btc_five_drawdowns.js 的 buildCardSvg(progress)，
 *    progress=1 已與靜態卡 PNG/SVG 位元組比對一致。
 *
 * 用法：
 *   FFMPEG_BIN=$(python3 -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())") \
 *   NODE_PATH=./node_modules node scripts/render_btc_five_drawdowns_video.js
 */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { Resvg } = require('@resvg/resvg-js');
const { buildCardSvg } = require('./build_btc_five_drawdowns');

const BASE = path.join(__dirname, '..');
const W = 1080, H = 1350;
const FPS = 24, DURATION = 8;
const N = FPS * DURATION;
const START = 0.4, SPAN = 6.6;                /* 0.4s 起跑，跑 6.6s，尾段定格 1s */
const FONT_DIRS = [path.join(BASE, 'assets', 'fonts'), path.join(process.env.HOME || '', 'Library', 'Fonts')];
const fontFiles = ['MiSans-Bold.ttf', 'MiSans-Medium.ttf', 'MiSans-Regular.ttf']
  .map((f) => FONT_DIRS.map((d) => path.join(d, f)).find((p) => fs.existsSync(p)))
  .filter(Boolean);
const rendererOpts = {
  fitTo: { mode: 'width', value: W },
  /* 🔴 逐幀渲染 loadSystemFonts:false —— 每幀重掃系統字體會慢到 ~20s/幀 */
  font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'MiSans' },
  background: '#FFFFFF',
};
const ease = (u) => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

const ffmpegBin = process.env.FFMPEG_BIN || 'ffmpeg';
const stem = 'btc-five-drawdowns-20261208';
const silentPath = path.join(BASE, 'out', `${stem}-silent.mp4`);
const bgmPath = path.join(BASE, 'out', 'crash-to-bottom-bgm.wav');
const finalPath = path.join(BASE, 'out', `${stem}.mp4`);

function run(bin, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d.toString(); });
    p.on('close', (code) => code === 0 ? resolve() : reject(new Error(`${path.basename(bin)} failed (${code}): ${err.slice(-1200)}`)));
  });
}

(async () => {
  const ff = spawn(ffmpegBin, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    silentPath,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  for (let i = 0; i < N; i++) {
    const sec = i / FPS;
    const u = Math.max(0, Math.min(1, (sec - START) / SPAN));
    const svgStr = buildCardSvg(ease(u));
    const png = new Resvg(svgStr, rendererOpts).render().asPng();
    if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 48 === 0) console.log(`frame ${i}/${N}  t=${sec.toFixed(2)}s  p=${ease(u).toFixed(3)}`);
  }
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  if (code !== 0) throw new Error(`ffmpeg encode failed (${code})`);
  console.log('silent MP4 ->', silentPath, `(${(fs.statSync(silentPath).size / 1024).toFixed(0)} KB)`);

  /* 配樂：沿用 crash-to-bottom-bgm.wav，原樣鋪滿 8 秒 */
  await run(ffmpegBin, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', silentPath, '-i', bgmPath,
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k',
    '-af', 'afade=t=in:st=0:d=0.15,afade=t=out:st=7.6:d=0.4',
    '-shortest', '-movflags', '+faststart',
    finalPath,
  ]);
  console.log('MP4 + BGM ->', finalPath, `(${(fs.statSync(finalPath).size / 1024 / 1024).toFixed(2)} MB, ${DURATION}s @ ${FPS}fps)`);
})().catch((e) => { console.error(e); process.exit(1); });
