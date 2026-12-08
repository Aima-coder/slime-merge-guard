const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 3 });
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    SG.setStyle('voxel'); SG.ui.stylePick = false; SG.state.stylePicked = true;
    SG.state.coins = 900; SG.state.maxLevel = 8;
    SG.startRun('normal', false, true);
    SG.state.grid[0] = { level: 6, id: 'a', hp: 100, maxHp: 100 };
    SG.deploy(0, 1);
    for (var k = 0; k < 160; k++) SG.update(0.05);
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'shots/z-lane-voxel.png', clip: { x: 566, y: 300, width: 704, height: 190 } });
  await browser.close();
  console.log('ok');
})();
