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
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(500);

  const result = await page.evaluate(() => {
    SG.setStyle('cozy');
    SG.ui.stylePick = false;
    SG.state.stylePicked = true;
    // 给一点起始金币，模拟正常开局
    SG.state.coins = 120;
    SG.startRun('normal', false, true);
    var log = [];
    var steps = 0;
    var maxLv = 0;
    while (steps < 160000) {
      steps++;
      var s = SG.state;
      if (s.gameOver) break;
      if (s.stageClear) { SG.claimStageReward(1); SG.nextStage(); log.push('clear s' + s.stage); }
      // 合成：找同级配对
      var merged = true;
      while (merged) {
        merged = false;
        for (var i = 0; i < 9 && !merged; i++) {
          if (!s.grid[i]) continue;
          for (var j = i + 1; j < 9; j++) {
            if (s.grid[j] && s.grid[j].level === s.grid[i].level) {
              SG.mergePair(i, j); merged = true; break;
            }
          }
        }
      }
      // 招募
      if (s.grid.indexOf(null) >= 0 && s.coins >= SG.buyCost()) SG.buySlime();
      // 部署：每个车道放当前最高
      for (var lane = 0; lane < 3; lane++) {
        if (!s.battle[lane]) {
          var best = -1, bl = 0;
          for (var k = 0; k < 9; k++) if (s.grid[k] && s.grid[k].level > bl) { bl = s.grid[k].level; best = k; }
          if (best >= 0) SG.deploy(best, lane);
        }
      }
      // 老虎机
      if (s.slot.cd <= 0 && s.coins >= SG.slotCost()) SG.spinBuff(false);
      if (s.maxLevel > maxLv) maxLv = s.maxLevel;
      SG.update(0.05);
      if (steps % 4000 === 0) log.push('t' + Math.round(steps * 0.05) + 's stage' + s.stage + ' w' + s.wave + ' hp' + Math.round(s.baseHP) + ' lv' + s.maxLevel + ' coin' + s.coins);
    }
    return {
      steps: steps, gameTime: Math.round(steps * 0.05),
      stage: SG.state.stage, wave: SG.state.wave, maxLevel: maxLv,
      kills: SG.state.kills, coins: SG.state.coins, gems: SG.state.gems,
      gameOver: SG.state.gameOver, log: log
    };
  });

  console.log(JSON.stringify(result, null, 1));
  await browser.close();
})();
