const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('PASS ' + name + (extra ? '  [' + extra + ']' : '')); }
  else { fail++; console.log('FAIL ' + name + (extra ? '  [' + extra + ']' : '')); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(500);

  const R = await page.evaluate(() => {
    localStorage.clear();
    SG.setStyle('cozy'); SG.ui.stylePick = false; SG.state.stylePicked = true;
    var out = {};
    var s = SG.state;

    // ---- 哥布林 100 只 ----
    out.goblinCount = SG.GOBLINS.length;
    var names = {};
    SG.GOBLINS.forEach(function (g) { names[g.name] = 1; });
    out.goblinUniqueNames = Object.keys(names).length;
    out.goblinBodies = Object.keys(SG.GOBLINS.reduce(function (m, g) { m[g.body] = 1; return m; }, {})).length;

    // ---- 招募等级与价格 ----
    s.maxLevel = 1; out.lv1 = SG.startLevel(); out.cost1 = SG.buyCost();
    s.maxLevel = 10; out.lv10 = SG.startLevel(); out.cost10 = SG.buyCost();
    s.maxLevel = 30; out.lv30 = SG.startLevel(); out.cost30 = SG.buyCost();

    // ---- 基因 ----
    out.geneMax = SG.GENE_MAX;
    var g = SG.GENES[0];
    out.geneCosts = [];
    for (var i = 0; i < SG.GENE_MAX; i++) out.geneCosts.push(SG.GENE_COST(g, i));

    // ---- 数值 ----
    out.hp10 = SG.ENEMY_HP(10, 1, 1, 1);
    out.hp10w3 = SG.ENEMY_HP(10, 1, 1, 3);
    out.hp20 = SG.ENEMY_HP(20, 1, 1, 1);
    out.atk10 = SG.SLIME_ATK(10);
    out.atk30 = SG.SLIME_ATK(30);

    // ---- 排行榜 ----
    var lb = SG.leaderboard('gallery', 'live');
    out.lbRows = lb.length;
    out.lbHasMe = lb.some(function (r) { return r.me; });
    out.lbMeRank = (lb.filter(function (r) { return r.me; })[0] || {}).rank;

    // ---- BOSS 波 / 黄金潮 ----
    s.coins = 3000; s.maxLevel = 10; s.maxUnlocked = 10;
    SG.startRun('normal', false, true);
    s.wave = 4; SG.startWave();
    out.bossWave = s.waveKind;
    out.bossInQueue = s.spawnQueue.some(function (x) { return x.boss; });
    for (var k = 0; k < 500; k++) SG.update(0.05);
    out.bossAlive = s.enemies.some(function (e) { return e.boss; });

    // ---- 黄金潮 ----
    s.spawnQueue = []; s.enemies = []; s.wave = 6;
    SG.startWave();
    out.goldWave = s.waveKind;
    out.goldFlag = s.spawnQueue.some(function (x) { return x.gold; });

    // ---- 元素共鸣 ----
    s.enemies = [];
    SG.spawnEnemy({ type: SG.GOBLINS[0], lane: 0 });
    SG.spawnEnemy({ type: SG.GOBLINS[0], lane: 1 });
    var hpBefore = s.enemies.reduce(function (a, e) { return a + e.hp; }, 0);
    s.buffs = []; SG.updateBuffTotals();
    SG.applyGlobalBuff('fire', 1, 10);
    SG.applyGlobalBuff('fire', 1, 10);
    var bannerBefore = s.banner ? s.banner.title : '';
    SG.applyGlobalBuff('fire', 1, 10);
    var hpAfter = s.enemies.reduce(function (a, e) { return a + Math.max(0, e.hp); }, 0);
    out.resonated = hpAfter < hpBefore;
    out.resonanceBanner = s.banner ? s.banner.title : '';

    // ---- 结算领取 ----
    s.stageClear = { stage: 2, coins: 100, gems: 2, claimed: false, stars: 3, kills: 10, time: 40, hero: '-', goblin: '' };
    var c0 = s.coins, g0 = s.gems;
    out.claim1 = SG.claimStageReward(1);
    out.coinAfter1 = s.coins - c0;
    out.claimedFlag = s.stageClear.claimed;
    out.claimAgain = SG.claimStageReward(2);     // 已领取应拒绝
    s.stageClear.claimed = false;
    var c1 = s.coins;
    SG.claimStageReward(2);
    out.coinDouble = s.coins - c1;

    // ---- 回首页清理 ----
    SG.banner('城堡失守！', '看广告可以满血复活', '#D97A6A');
    s.gameOver = true;
    SG.backHome();
    out.cleanBanner = !s.banner && !s.bannerT;
    out.cleanOver = !s.gameOver && s.home;
    out.cleanToast = !s.toast;

    // ---- 图鉴打码数据 ----
    SG.ui.galleryTab = 'goblin';
    out.goblinLockedSample = SG.GOBLINS[5].name;

    return out;
  });

  ok('哥布林数量 100', R.goblinCount === 100, 'count=' + R.goblinCount);
  ok('哥布林名字唯一', R.goblinUniqueNames === 100, 'unique=' + R.goblinUniqueNames);
  ok('哥布林体型≥5', R.goblinBodies >= 5, 'bodies=' + R.goblinBodies);
  ok('招募等级 = 最高-5', R.lv1 === 1 && R.lv10 === 5 && R.lv30 === 25, [R.lv1, R.lv10, R.lv30].join('/'));
  ok('招募价格递增', R.cost1 < R.cost10 && R.cost10 < R.cost30, [R.cost1, R.cost10, R.cost30].join(' → '));
  ok('基因 10 级一完整', R.geneMax === 10, 'max=' + R.geneMax);
  ok('基因价格递增', R.geneCosts.every((v, i, a) => i === 0 || v > a[i - 1]), R.geneCosts.join(','));
  ok('关卡血量指数增长', R.hp20 > R.hp10 * 8, R.hp10 + ' → ' + R.hp20);
  ok('波次也提高血量', R.hp10w3 > R.hp10, R.hp10 + ' → ' + R.hp10w3);
  ok('史莱姆攻击同步成长', R.atk30 > R.atk10 * 8, R.atk10 + ' → ' + R.atk30);
  ok('排行榜 100 人', R.lbRows === 100, 'rows=' + R.lbRows);
  ok('排行榜含自己', R.lbHasMe, 'rank=' + R.lbMeRank);
  ok('每 5 波是 BOSS 波', R.bossWave === 'boss' && R.bossInQueue, R.bossWave);
  ok('BOSS 正常生成', R.bossAlive === true, 'alive=' + R.bossAlive);
  ok('第 7 波是黄金潮', R.goldWave === 'gold' && R.goldFlag, R.goldWave);
  ok('元素共鸣触发伤害', R.resonated === true);
  ok('元素共鸣有横幅', /共鸣/.test(R.resonanceBanner || ''), R.resonanceBanner);
  ok('单倍领取发放正确', R.claim1 === true && R.coinAfter1 === 100, 'coin+' + R.coinAfter1);
  ok('已领取不能重复领', R.claimAgain === false);
  ok('双倍领取翻倍', R.coinDouble === 200, 'coin+' + R.coinDouble);
  ok('回首页清掉死亡横幅', R.cleanBanner === true && R.cleanOver === true && R.cleanToast === true,
    'banner/toast/over 均已清');

  console.log('\n--- summary ---');
  console.log(pass + '/' + (pass + fail) + ' passed');
  if (errs.length) console.log('page errors:', errs.join(' | '));
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
