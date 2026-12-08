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
  await page.evaluate(() => { SG.setStyle('cozy'); SG.state.screen = 'gallery'; SG.ui.galleryTab = 'goblin'; SG.ui.selectedGoblin = 3; });
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'shots/z-goblist.png', clip: { x: 76, y: 110, width: 320, height: 330 } });
  await browser.close();
})();
