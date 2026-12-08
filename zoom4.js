const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--force-device-scale-factor=1'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 4 });
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(400);
  await page.evaluate(() => { SG.setStyle('cozy'); SG.startRun('normal', false, true); });
  await page.waitForTimeout(1800);
  await page.evaluate(() => { SG.state.bannerT = 0; SG.state.toastT = 0; });
  const levels = [5, 6, 3, 42];
  for (let i = 0; i < levels.length; i++) {
    await page.evaluate(({ lv, slot }) => {
      for (let k = 0; k < 12; k++) SG.state.grid[k] = null;
      SG.state.grid[slot] = { level: lv, id: 'x' + lv };
    }, { lv: levels[i], slot: i });
    await page.waitForTimeout(350);
    const g = await page.evaluate(() => SG.LAYOUT.grid);
    await page.screenshot({ path: `shots/cell-${levels[i]}.png`, clip: { x: g.x + (i % 3) * (g.cell + g.gap), y: g.y + Math.floor(i / 3) * (g.cell + g.gap), width: g.cell, height: g.cell } });
  }
  await browser.close();
})();
