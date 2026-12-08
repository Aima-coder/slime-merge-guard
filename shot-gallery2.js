const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    SG.state.screen = 'gallery'; SG.ui.galleryTab = 'slime'; SG.ui.selectedHero = 42;
    SG.state.styleSeen = { cozy: 1 };
    SG.ui.galleryStyle = 0;
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'shots/gallery-cozy.png' });
  // 切到未体验的哥特
  await page.evaluate(() => { SG.ui.galleryStyle = 3; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'shots/gallery-gothic-locked.png' });
  // 体验过之后
  await page.evaluate(() => { SG.state.styleSeen['gothic'] = 1; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'shots/gallery-gothic-seen.png' });
  console.log('errors:', errs.length ? errs.join(' | ') : 'none');
  await browser.close();
})();
