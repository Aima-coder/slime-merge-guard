/* 生成 App 图标（安卓 mipmap + PWA + 商店用大图）
 * 用法：node tools/make-icons.js [styleId]
 * 输出：assets/icons/android/mipmap-<dpi>/ic_launcher.png 等
 *       assets/icons/web/icon-192.png / icon-512.png / icon-1024.png
 */
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PAGE = 'file:///' + path.resolve(__dirname, 'icon.html').replace(/\\/g, '/');
const STYLE = process.argv[2] || 'candy';
const OUT = path.resolve(__dirname, '../assets/icons');

const DENSITY = [
  ['mdpi', 48, 108],
  ['hdpi', 72, 162],
  ['xhdpi', 96, 216],
  ['xxhdpi', 144, 324],
  ['xxxhdpi', 192, 432],
];

function ensure(p) { fs.mkdirSync(p, { recursive: true }); }

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });

  async function render(size, mode, file, transparent) {
    await page.setViewportSize({ width: size, height: size });
    await page.goto(`${PAGE}?size=${size}&mode=${mode}&style=${STYLE}`, { waitUntil: 'load' });
    await page.waitForFunction("document.title === 'ready'", { timeout: 5000 });
    await page.waitForTimeout(120);
    ensure(path.dirname(file));
    await page.screenshot({
      path: file,
      clip: { x: 0, y: 0, width: size, height: size },
      omitBackground: !!transparent,
    });
    console.log('icon', path.basename(path.dirname(file)) + '/' + path.basename(file), size + 'px', mode);
  }

  // 安卓
  for (const [dpi, legacy, fg] of DENSITY) {
    const dir = path.join(OUT, 'android', 'mipmap-' + dpi);
    await render(legacy, 'legacy', path.join(dir, 'ic_launcher.png'), false);
    await render(legacy, 'legacy', path.join(dir, 'ic_launcher_round.png'), false);
    await render(fg, 'fg', path.join(dir, 'ic_launcher_foreground.png'), true);
  }

  // PWA / 商店
  await render(192, 'legacy', path.join(OUT, 'web/icon-192.png'), false);
  await render(512, 'legacy', path.join(OUT, 'web/icon-512.png'), false);
  await render(1024, 'legacy', path.join(OUT, 'web/icon-1024.png'), false);
  await render(1024, 'fg', path.join(OUT, 'web/icon-1024-fg.png'), true);

  await browser.close();
  console.log('done ->', OUT);
})();
