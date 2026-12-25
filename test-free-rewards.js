/* 无广告版回归测试：广告桥全删 + 所有道具免费直领 */
const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');

const ok = [], bad = [];
function chk(name, cond, extra) { (cond ? ok : bad).push(name + (extra ? ' → ' + extra : '')); }

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => bad.push('页面报错: ' + e.message));
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(800);

  const rect = (id) => page.evaluate((i) => {
    const r = SG.ui.regions.find((x) => x.id === i);
    return r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : null;
  }, id);
  const click = async (id) => {
    const p = await rect(id);
    if (!p) return false;
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(180);
    return true;
  };

  // 1) 广告桥彻底清除
  const bridges = await page.evaluate(() => ({
    adUnits: typeof SG.AD_UNITS,
    showRewardAd: typeof SG.platform.showRewardAd,
    adUnit: typeof SG.platform.adUnit,
    watchAd: typeof SG.watchAd,
    demoAd: typeof SG.ui.demoAd,
    drawAdLayer: typeof SG.drawAdLayer,
    showDemoAd: typeof SG.ui.showDemoAd,
    share: typeof SG.SHARE
  }));
  Object.keys(bridges).forEach((k) => {
    if (k === 'share') chk('保留分享配置 SG.SHARE', bridges[k] === 'object');
    else chk('广告桥已删: ' + k, bridges[k] === 'undefined', bridges[k]);
  });

  // 2) 20 套画风全部免费
  const stylesFree = await page.evaluate(() => {
    const all = SG.STYLES.every((st) => SG.styleUnlocked(st.id));
    const setOk = SG.STYLES.every((st) => SG.setStyle(st.id));
    return { all, setOk, count: SG.STYLES.length };
  });
  chk('20 套画风全部免费解锁并可用', stylesFree.all && stylesFree.setOk, stylesFree.count);
  await page.evaluate(() => { SG.setStyle('cozy'); SG.ui.stylePick = true; });
  await page.waitForTimeout(250);
  const lockedBtns = await page.evaluate(() => SG.ui.regions.filter((r) => /^style-/.test(r.id) && !/^style-(close|use)$/.test(r.id)).length);
  chk('画风墙 20 个入口全部可点', lockedBtns === 20, lockedBtns);
  await click('style-close');

  // 3) 首页金币 / 钻石「+」免费直领
  const before = await page.evaluate(() => ({ coin: SG.state.coins, gem: SG.state.gems }));
  await click('coin-ad');
  await click('gem-ad');
  const after = await page.evaluate(() => ({ coin: SG.state.coins, gem: SG.state.gems }));
  chk('首页金币 + 免费直领', after.coin > before.coin, before.coin + '→' + after.coin);
  chk('首页钻石 + 免费直领', after.gem > before.gem, before.gem + '→' + after.gem);
  chk('领取后无广告层弹出', await page.evaluate(() => !SG.ui.demoAd && !SG.ui.stylePick));

  // 4) 战斗内：免费最高级史莱姆 + 老虎机免 CD
  await page.evaluate(() => { SG.state.stylePicked = true; SG.startRun('normal', false, true); });
  await page.waitForTimeout(300);
  const gridBefore = await page.evaluate(() => SG.state.grid.filter(Boolean).length);
  await click('hero-ad');
  const gridAfter = await page.evaluate(() => SG.state.grid.filter(Boolean).length);
  chk('免费·最高级 直接发史莱姆', gridAfter > gridBefore, gridBefore + '→' + gridAfter);
  await page.evaluate(() => { SG.state.slot.cd = 30; });
  await click('spin-ad');
  chk('免费免CD 直接摇老虎机', await page.evaluate(() => SG.state.slot.cd === 0 && !SG.ui.demoAd));

  // 5) 失败面板：免费满血复活
  await page.evaluate(() => { SG.state.baseHP = 0; SG.state.gameOver = true; });
  await page.waitForTimeout(250);
  await click('ad-revive');
  chk('免费满血复活直接生效', await page.evaluate(() => !SG.state.gameOver && SG.state.baseHP === SG.state.maxBaseHP));

  // 6) 结算面板：免费三倍奖励
  await page.evaluate(() => { SG.state.stageClear = { stage: 1, coins: 100, gems: 1, claimed: false }; });
  await page.waitForTimeout(250);
  const c0 = await page.evaluate(() => SG.state.coins);
  await click('stage-double');
  const c1 = await page.evaluate(() => SG.state.coins);
  chk('免费三倍奖励直接到账', c1 - c0 === 300, c0 + '→' + c1);

  // 7) 基因面板：免费钻石 +3
  await page.evaluate(() => { SG.state.stageClear = null; SG.state.screen = 'genes'; });
  await page.waitForTimeout(250);
  const g0 = await page.evaluate(() => SG.state.gems);
  await click('gene-ad');
  const g1 = await page.evaluate(() => SG.state.gems);
  chk('免费领取钻石 +3', g1 - g0 === 3, g0 + '→' + g1);
  chk('全程无广告层', await page.evaluate(() => !SG.ui.demoAd));

  await browser.close();
  console.log('ok:', ok.length, ' bad:', bad.length);
  ok.forEach((x) => console.log('  ✓', x));
  bad.forEach((x) => console.log('  ✗', x));
  process.exit(bad.length ? 1 : 0);
})();
