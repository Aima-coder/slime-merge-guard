/* 生成扫码海报：左边扫码立刻玩，右边扫码下载 APK
 * 用法：node tools/make-qr.js
 * 输出：docs/qr-play.png / docs/qr-apk.png / docs/扫码海报.png
 */
const QR = require(require('path').join(__dirname, '../.cache/tool/node_modules/qrcode'));
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const PLAY_URL = 'https://aima-coder.github.io/slime-merge-guard/';
const APK_URL = 'https://aima-coder.github.io/slime-merge-guard/download/slime-merge-latest.apk';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = path.resolve(__dirname, '../docs');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });

  const opts = { width: 640, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1B1730', light: '#FFFFFF' } };
  const playQr = await QR.toDataURL(PLAY_URL, opts);
  const apkQr = await QR.toDataURL(APK_URL, opts);

  fs.writeFileSync(path.join(OUT, 'qr-play.png'), Buffer.from(playQr.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(OUT, 'qr-apk.png'), Buffer.from(apkQr.split(',')[1], 'base64'));

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { width:1200px; height:760px; background:#1B1730; font-family:"PingFang SC","Microsoft YaHei",sans-serif;
           display:flex; flex-direction:column; align-items:center; padding:44px 0; position:relative; overflow:hidden; }
    .glow { position:absolute; border-radius:50%; filter:blur(80px); opacity:.55; }
    .g1 { width:420px; height:420px; background:#5EC6E8; left:-120px; top:-120px; }
    .g2 { width:380px; height:380px; background:#FF86C0; right:-120px; bottom:-140px; }
    h1 { color:#fff; font-size:44px; letter-spacing:4px; z-index:2; }
    .sub { color:#9E93B8; font-size:17px; margin-top:12px; letter-spacing:2px; z-index:2; }
    .row { display:flex; gap:44px; margin-top:38px; z-index:2; }
    .card { width:420px; background:#fff; border-radius:26px; padding:26px 26px 22px; box-shadow:0 18px 40px rgba(0,0,0,.45); }
    .card img { width:100%; display:block; border-radius:12px; }
    .tag { display:inline-block; font-size:13px; font-weight:700; color:#fff; padding:5px 12px; border-radius:999px; margin-bottom:12px; }
    .c1 .tag { background:#3FA9C9; }
    .c2 .tag { background:#E06A9B; }
    .title { font-size:24px; font-weight:800; color:#1B1730; letter-spacing:1px; }
    .desc { font-size:14px; color:#6B6480; margin-top:8px; line-height:1.5; }
    .foot { margin-top:30px; color:#7C7396; font-size:14px; letter-spacing:1px; z-index:2; }
    .pixel { position:absolute; width:10px; height:10px; background:#FFD86E; opacity:.8; }
  </style></head><body>
    <div class="glow g1"></div><div class="glow g2"></div>
    <h1>史莱姆合成守卫战</h1>
    <div class="sub">合成 · 塔防 · 20 套画风 · 手机横屏游玩</div>
    <div class="row">
      <div class="card c1">
        <span class="tag">立刻玩 · 不用装</span>
        <img src="${playQr}" />
        <div class="title" style="margin-top:18px">扫码进游戏</div>
        <div class="desc">手机浏览器打开，横屏即玩<br>可「添加到主屏幕」当 App</div>
      </div>
      <div class="card c2">
        <span class="tag">安卓安装包</span>
        <img src="${apkQr}" />
        <div class="title" style="margin-top:18px">扫码下载 APK</div>
        <div class="desc">已签名，直接安装<br>版本 v1.0.6 · 约 2.9MB</div>
      </div>
    </div>
    <div class="foot">aima-coder.github.io/slime-merge-guard</div>
  </body></html>`;

  const tmp = path.join(OUT, '.poster.html');
  fs.writeFileSync(tmp, html, 'utf8');

  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 }, deviceScaleFactor: 2 });
  await page.goto('file:///' + tmp.replace(/\\/g, '/'), { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const poster = path.join(OUT, '扫码海报.png');
  await page.screenshot({ path: poster, clip: { x: 0, y: 0, width: 1200, height: 760 } });
  await browser.close();
  fs.unlinkSync(tmp);

  console.log('play ->', PLAY_URL);
  console.log('apk  ->', APK_URL);
  console.log('poster ->', poster);
})();
