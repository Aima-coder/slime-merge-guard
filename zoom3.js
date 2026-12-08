const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--force-device-scale-factor=1'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 3 });
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    SG.setStyle('cozy'); SG.startRun('normal', false, true);
  });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    SG.state.bannerT = 0; SG.state.toastT = 0;
    ['9', '3', '6', '1', '5', '7'].forEach((l, i) => { SG.state.grid[i] = { level: +l, id: 'g' + i }; });
  });
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'shots/z-merge.png', clip: { x: 214, y: 70, width: 344, height: 300 } });
  // 车道特写：史莱姆 + 哥布林 + 洞口
  await page.evaluate(() => { SG.buySlime(true, 9); SG.deploy(0, 0); SG.buySlime(true, 7); SG.deploy(0, 1); });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'shots/z-lane.png', clip: { x: 566, y: 140, width: 704, height: 180 } });
  await browser.close();
})();
