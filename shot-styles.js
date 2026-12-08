const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(600);

  // 解锁所有风格，逐个截图（角色对比图）
  await page.evaluate(() => {
    SG.state.stylePicked = true;
    SG.ui.stylePick = false;
    SG.state.unlockedStyles = {};
    SG.STYLES.forEach(function (st) { SG.state.unlockedStyles[st.id] = 1; });
    SG.state.unlocked = {};
    for (var i = 1; i <= 100; i++) SG.state.unlocked[i] = true;
    SG.state.unlockedGoblins = {};
    SG.GOBLINS.forEach(function (g) { SG.state.unlockedGoblins[g.id] = true; });
  });

  const ids = await page.evaluate(() => SG.STYLES.map(s => s.id));
  for (const id of ids) {
    await page.evaluate((sid) => { SG.setStyle(sid); SG.state.home = true; SG.state.screen = ''; SG.state.stylePicked = true; SG.ui.stylePick = false; }, id);
    await page.waitForTimeout(320);
    await page.screenshot({ path: `shots/style-home-${id}.png` });
  }

  // 战斗页对比（4 个代表）
  for (const id of ['gothic', 'lowpoly', 'candy', 'pcanime']) {
    await page.evaluate((sid) => {
      SG.setStyle(sid);
      SG.state.home = false; SG.state.screen = ''; SG.state.gameOver = false; SG.state.stageClear = null;
      SG.state.coins = 900; SG.state.maxLevel = 12;
      SG.startRun('normal', false, true);
      SG.state.grid[0] = { level: 9, id: 'a', hp: 100, maxHp: 100 };
      SG.deploy(0, 1);
      for (var k = 0; k < 300; k++) SG.update(0.05);
    }, id);
    await page.waitForTimeout(320);
    await page.screenshot({ path: `shots/style-battle-${id}.png` });
  }
  console.log('errors:', errs.length ? errs.join(' | ') : 'none');
  await browser.close();
})();
