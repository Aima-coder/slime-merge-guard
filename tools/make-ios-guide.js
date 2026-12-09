/* 生成 iPhone 安装说明图（三步：Safari 打开 → 分享 → 添加到主屏幕）
 * 用法：node tools/make-ios-guide.js
 * 输出：docs/iPhone安装说明.png
 */
const QR = require(require('path').join(__dirname, '../.cache/tool/node_modules/qrcode'));
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const URL_GAME = 'https://aima-coder.github.io/slime-merge-guard/';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = path.resolve(__dirname, '../docs');

(async () => {
  const ICON = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, '../icon-192.png')).toString('base64');

  const SHARE_SVG = `<svg width="74" height="94" viewBox="0 0 74 94" fill="none">
    <rect x="6" y="26" width="62" height="62" rx="12" stroke="#E8E3F5" stroke-width="3.4"/>
    <path d="M37 62 V10" stroke="#7FE0FF" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M24 22 L37 9 L50 22" stroke="#7FE0FF" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </svg>`;

  const qr = await QR.toDataURL(URL_GAME, { width: 520, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1B1730', light: '#FFFFFF' } });

  const step = (n, title, desc, art) => `
    <div class="step">
      <div class="num">${n}</div>
      <div class="art">${art}</div>
      <div class="t">${title}</div>
      <div class="d">${desc}</div>
    </div>`;

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{width:1160px;height:790px;background:#1B1730;font-family:"PingFang SC","Microsoft YaHei",sans-serif;
      padding:46px 52px;position:relative;overflow:hidden;color:#fff}
    .glow{position:absolute;border-radius:50%;filter:blur(90px);opacity:.5}
    .g1{width:460px;height:460px;background:#5EC6E8;left:-140px;top:-160px}
    .g2{width:400px;height:400px;background:#FF86C0;right:-120px;bottom:-160px}
    h1{font-size:40px;letter-spacing:3px;position:relative}
    .sub{color:#9E93B8;font-size:16px;margin-top:10px;letter-spacing:1.5px;position:relative}
    .row{display:flex;gap:22px;margin-top:36px;position:relative}
    .step{flex:1;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.13);
      border-radius:22px;padding:24px 20px 22px;display:flex;flex-direction:column;align-items:center;text-align:center}
    .num{width:34px;height:34px;border-radius:50%;background:#5EC6E8;color:#10202A;font-weight:800;
      display:flex;align-items:center;justify-content:center;font-size:17px}
    .art{height:150px;display:flex;align-items:center;justify-content:center;margin:16px 0 14px}
    .t{font-size:20px;font-weight:800;letter-spacing:.5px}
    .d{font-size:14px;color:#A79DBF;line-height:1.6;margin-top:8px}
    .phone{width:78px;height:140px;border:3px solid rgba(255,255,255,.75);border-radius:14px;position:relative}
    .phone:after{content:"";position:absolute;left:50%;transform:translateX(-50%);bottom:6px;width:26px;height:4px;
      background:rgba(255,255,255,.5);border-radius:2px}
    .phone .screen{position:absolute;inset:7px;border-radius:9px;background:linear-gradient(160deg,#5EC6E8,#8FDFF2 60%,#8B6B4A)}
    .share{width:76px;height:96px;border:3px solid rgba(255,255,255,.8);border-radius:12px;position:relative}
    .share:before{content:"";position:absolute;left:50%;top:14px;transform:translateX(-50%);
      width:22px;height:34px;border:3px solid #7FE0FF;border-top:none;border-radius:0 0 6px 6px}
    .share:after{content:"";position:absolute;left:50%;top:8px;transform:translateX(-50%) rotate(0deg);
      width:14px;height:14px;border-left:3px solid #7FE0FF;border-top:3px solid #7FE0FF;transform:translateX(-50%) rotate(45deg)}
    .home{width:86px;height:86px;border-radius:20px;background:#fff;display:flex;align-items:center;
      justify-content:center;box-shadow:0 8px 18px rgba(0,0,0,.4);font-size:40px}
    .qrbox{margin-top:34px;display:flex;align-items:center;gap:26px;background:#fff;border-radius:22px;
      padding:20px 24px;position:relative;width:fit-content}
    .qrbox img{width:150px;height:150px;display:block}
    .qrt{color:#1B1730}
    .qrt .h{font-size:19px;font-weight:800;letter-spacing:.5px}
    .qrt .p{font-size:14px;color:#6B6480;margin-top:8px;line-height:1.65}
    .qrt code{font-size:13px;background:#F1EEF7;padding:3px 7px;border-radius:6px}
  </style></head><body>
    <div class="glow g1"></div><div class="glow g2"></div>
    <h1>iPhone 怎么玩战斗吧！史莱姆</h1>
    <div class="sub">不用装 App、不用审核，1 分钟变桌面图标 · 全屏 · 断网也能玩</div>

    <div class="row">
      ${step(1, 'Safari 打开链接', '一定要用 Safari（微信里点开需点右上角「在浏览器中打开」）',
        '<div class="phone"><div class="screen"></div></div>')}
      ${step(2, '点底部「分享」', '就是方框带向上箭头的那个按钮',
        '<div style="display:flex;align-items:center;justify-content:center">'+SHARE_SVG+'</div>')}
      ${step(3, '选「添加到主屏幕」', '桌面就出现史莱姆图标，点开全屏横版',
        `<img src="${ICON}" style="width:84px;height:84px;border-radius:19px;box-shadow:0 10px 22px rgba(0,0,0,.45)" />`)}
    </div>

    <div class="qrbox">
      <img src="${qr}" />
      <div class="qrt">
        <div class="h">扫码直接在 Safari 打开</div>
        <div class="p">或手动输入：<code>aima-coder.github.io/slime-merge-guard</code><br>
        存档只存在本机浏览器里，卸载图标不会丢，换设备不同步</div>
      </div>
    </div>
  </body></html>`;

  fs.mkdirSync(OUT, { recursive: true });
  const tmp = path.join(OUT, '.ios-guide.html');
  fs.writeFileSync(tmp, html, 'utf8');

  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1160, height: 790 }, deviceScaleFactor: 2 });
  await page.goto('file:///' + tmp.replace(/\\/g, '/'), { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const out = path.join(OUT, 'iPhone安装说明.png');
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1160, height: 790 } });
  await browser.close();
  fs.unlinkSync(tmp);
  console.log('->', out);
})();
