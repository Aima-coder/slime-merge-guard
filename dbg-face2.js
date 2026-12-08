const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => console.log('PAGEERR', String(e)));
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const url = await page.evaluate(() => {
    var cv = document.createElement('canvas'); cv.width = 640; cv.height = 200;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#EEE'; ctx.fillRect(0, 0, 640, 200);
    var ids = ['gothic', 'comic', 'gouache', 'cozy'];
    ids.forEach(function (id, i) {
      SG.U = SG.makeUI(id);
      SG.artOf(id).slime(ctx, 80 + i * 160, 130, 52, 42, { t: 0.5, seed: 3 });
    });
    return cv.toDataURL();
  });
  fs.writeFileSync('shots/dbg-face.png', Buffer.from(url.split(',')[1], 'base64'));
  console.log('ok');
  await browser.close();
})();
