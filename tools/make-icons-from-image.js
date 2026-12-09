/* 用一张美术图生成 App 全套图标（安卓 mipmap / PWA / iOS / 商店大图）
 * 用法：node tools/make-icons-from-image.js
 * 源图：assets/icon-source.png（1:1 居中裁切；文字与角色都在构图里）
 * 说明：不依赖 sharp，直接用本机 Chrome 的 canvas 做高质量缩放。
 */
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'assets/icon-source.png');
const OUT = path.join(ROOT, 'assets/icons');

const DENSITY = [
  ['mdpi', 48, 108],
  ['hdpi', 72, 162],
  ['xhdpi', 96, 216],
  ['xxhdpi', 144, 324],
  ['xxxhdpi', 192, 432],
];

function ensure(p) { fs.mkdirSync(p, { recursive: true }); }

(async () => {
  if (!fs.existsSync(SRC)) { console.error('缺少源图 ' + SRC); process.exit(1); }
  const b64 = fs.readFileSync(SRC).toString('base64');
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } });
  await page.setContent(
    '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#000}</style>' +
    '<img id="src" src="data:image/png;base64,' + b64 + '">',
    { waitUntil: 'load' }
  );
  await page.waitForFunction(() => {
    const i = document.getElementById('src');
    return i && i.complete && i.naturalWidth > 0;
  }, { timeout: 20000 });

  async function render(size, file, mode) {
    const data = await page.evaluate(([S, MODE]) => {
      const img = document.getElementById('src');
      const cv = document.createElement('canvas');
      cv.width = cv.height = S;
      const c = cv.getContext('2d');
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      /* 源图不是正方的：居中裁一个正方形，保证不变形 */
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;

      if (MODE === 'round') {
        c.save();
        c.beginPath(); c.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); c.clip();
        c.drawImage(img, sx, sy, side, side, 0, 0, S, S);
        c.restore();
      } else if (MODE === 'fg') {
        /* 安卓自适应图标前景：画布 108dp，安全区约 72dp。
           图铺满安全区 → 圆形遮罩下正好是「整张图裁成圆」，不会露出方块角。 */
        const s2 = S * 72 / 108, o = (S - s2) / 2;
        c.drawImage(img, sx, sy, side, side, o, o, s2, s2);
      } else if (MODE === 'maskable') {
        /* 桌面 PWA 的 maskable：内容收进 78%，四周留底色，避免被裁到字 */
        const s2 = S * 0.78, o = (S - s2) / 2;
        c.fillStyle = '#141026'; c.fillRect(0, 0, S, S);
        c.drawImage(img, sx, sy, side, side, o, o, s2, s2);
      } else {
        c.drawImage(img, sx, sy, side, side, 0, 0, S, S);
      }
      return cv.toDataURL('image/png');
    }, [size, mode]);

    ensure(path.dirname(file));
    fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
    console.log('  ' + path.relative(OUT, file).replace(/\\/g, '/'), size + 'px', mode);
  }

  console.log('安卓 mipmap');
  for (const [dpi, legacy, fg] of DENSITY) {
    const dir = path.join(OUT, 'android', 'mipmap-' + dpi);
    await render(legacy, path.join(dir, 'ic_launcher.png'), 'square');
    await render(legacy, path.join(dir, 'ic_launcher_round.png'), 'round');
    await render(fg, path.join(dir, 'ic_launcher_foreground.png'), 'fg');
  }

  console.log('PWA / 商店');
  await render(192, path.join(OUT, 'web/icon-192.png'), 'square');
  await render(512, path.join(OUT, 'web/icon-512.png'), 'square');
  await render(512, path.join(OUT, 'web/icon-512-maskable.png'), 'maskable');
  await render(1024, path.join(OUT, 'web/icon-1024.png'), 'square');
  await render(1024, path.join(OUT, 'web/icon-1024-fg.png'), 'fg');

  console.log('iOS / 根目录');
  for (const s of [120, 152, 167, 180]) {
    await render(s, path.join(OUT, 'web/icon-' + s + '.png'), 'square');
    await render(s, path.join(ROOT, 'icon-' + s + '.png'), 'square');
  }
  await render(192, path.join(ROOT, 'icon-192.png'), 'square');
  await render(512, path.join(ROOT, 'icon-512.png'), 'square');

  await browser.close();
  console.log('done ->', OUT);
})();
