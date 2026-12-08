const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => console.log('PAGEERR', String(e)));
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  console.log(await page.evaluate(() => {
    var st = SG.styleById('gothic');
    return { art: st.art, face: st.art.face, body: st.art.body, mode: st.art.mode };
  }));
  // 直接调用渲染，观察是否走 ink 分支
  console.log(await page.evaluate(() => {
    var orig = window.__faceCalls = [];
    var cv = document.createElement('canvas'); cv.width = 200; cv.height = 200;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 200, 200);
    SG.U = SG.makeUI('gothic');
    SG.artOf('gothic').slime(ctx, 100, 110, 40, 42, { t: 0.5, seed: 3 });
    return 'rendered';
  }));
  await browser.close();
})();
