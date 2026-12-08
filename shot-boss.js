const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => console.log('PAGEERR', String(e)));
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(600);

  await page.evaluate(() => {
    SG.setStyle('cozy');
    SG.ui.stylePick = false; SG.state.stylePicked = true;
    SG.state.coins = 900; SG.state.maxLevel = 12; SG.state.maxUnlocked = 12;
    for (var i = 1; i <= 12; i++) SG.state.unlocked[i] = true;
    SG.startRun('normal', false, true);
    SG.state.wave = 4;
    SG.startWave();          // wave 5 → BOSS
    // 部署三只
    for (var lane = 0; lane < 3; lane++) {
      SG.state.grid[lane] = { level: 8 + lane, id: 'x' + lane, hp: SG.SLIME_HP(8 + lane), maxHp: SG.SLIME_HP(8 + lane) };
      SG.deploy(lane, lane);
    }
    // 拉几只 buff，制造共鸣前的状态
    SG.applyGlobalBuff('ice', 1, 12);
    SG.applyGlobalBuff('fire', 1, 12);
    for (var k = 0; k < 600; k++) SG.update(0.05);
    SG.state.bannerT = 2.4;
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'shots/z-boss.png', clip: { x: 566, y: 70, width: 704, height: 642 } });

  // 触发元素共鸣
  await page.evaluate(() => {
    SG.applyGlobalBuff('fire', 1, 12);
    SG.applyGlobalBuff('fire', 1, 12);
    for (var k = 0; k < 6; k++) SG.update(0.05);
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'shots/z-resonate.png', clip: { x: 566, y: 70, width: 704, height: 642 } });

  await browser.close();
  console.log('done');
})();
