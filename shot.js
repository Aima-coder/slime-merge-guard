/* 截图回归：三画风首页 / 战斗 / 图鉴 / 排行 / 结算 */
const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--force-device-scale-factor=1'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(700);

  async function shot(name) {
    await page.waitForTimeout(280);
    await page.screenshot({ path: path.join(__dirname, 'shots', name + '.png') });
    console.log('shot', name);
  }
  async function click(x, y) { await page.mouse.click(x, y); await page.waitForTimeout(220); }

  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(700);

  // 画风选择页
  await shot('00-stylepicker');
  // 选治愈
  await page.evaluate(() => SG.setStyle('cozy'));
  await page.waitForTimeout(300);
  await shot('01-home-cozy');

  // 画风切换
  await page.evaluate(() => SG.setStyle('pixel'));
  await shot('02-home-pixel');
  await page.evaluate(() => SG.setStyle('voxel'));
  await shot('03-home-voxel');

  // 进入战斗
  await page.evaluate(() => { SG.setStyle('cozy'); SG.startRun('normal', false, true); });
  await page.waitForTimeout(1600);
  await shot('04-battle-cozy');

  // 买几只 + 合成 + buff
  await page.evaluate(() => {
    SG.buySlime(true, 1); SG.buySlime(true, 1); SG.buySlime(true, 5); SG.buySlime(true, 9);
    SG.buySlime(true, 9); SG.applyGlobalBuff('fire', 1, 60); SG.applyGlobalBuff('ice', .6, 60);
    SG.applyGlobalBuff('light', .6, 60);
  });
  await page.waitForTimeout(900);
  await shot('05-battle-buffed');

  await page.evaluate(() => SG.setStyle('pixel'));
  await page.waitForTimeout(600);
  await shot('06-battle-pixel');

  await page.evaluate(() => SG.setStyle('voxel'));
  await page.waitForTimeout(600);
  await shot('07-battle-voxel');

  // 图鉴
  await page.evaluate(() => { SG.setStyle('cozy'); SG.state.screen = 'gallery'; SG.ui.galleryTab = 'slime'; SG.ui.selectedHero = 26; });
  await shot('08-gallery-slime');
  await page.evaluate(() => { SG.ui.galleryTab = 'goblin'; SG.ui.selectedGoblin = 3; });
  await shot('09-gallery-goblin');
  await page.evaluate(() => { SG.ui.galleryTab = 'slime'; SG.ui.selectedHero = 99; });
  await shot('10-gallery-legend');

  // 成就 / 基因 / 排行 / 每日
  await page.evaluate(() => { SG.state.screen = 'achievements'; });
  await shot('11-achievements');
  await page.evaluate(() => { SG.state.screen = 'genes'; });
  await shot('12-genes');
  await page.evaluate(() => { SG.state.screen = 'leaderboard'; });
  await shot('13-leaderboard');
  await page.evaluate(() => { SG.state.screen = 'daily'; });
  await shot('14-daily');
  await page.evaluate(() => { SG.state.screen = 'buffs'; });
  await shot('15-buffs');
  await page.evaluate(() => { SG.state.screen = ''; });

  // 结算
  await page.evaluate(() => {
    SG.state.damageTaken = 0;
    SG.state.stageStartTime = performance.now() - 40000;
    SG.state.stage = 4; SG.state.runKills = 42;
    SG.completeStage();
  });
  await shot('16-stageclear');

  console.log('--- errors ---');
  console.log(errs.length ? errs.join('\n') : 'none');
  await browser.close();
})();
