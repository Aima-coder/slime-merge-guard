/* 广告层修复后的回归测试：5 个场景全部要过 */
const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');

const ok = [];
const bad = [];
function chk(name, cond, extra) {
  (cond ? ok : bad).push(name + (extra ? ' → ' + extra : ''));
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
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
  const click = async (id) => { const p = await rect(id); if (!p) return false; await page.mouse.click(p.x, p.y); await page.waitForTimeout(320); return true; };
  const state = () => page.evaluate(() => ({
    demo: !!SG.ui.demoAd, pick: !!SG.ui.stylePick, screen: SG.state.screen, home: SG.state.home,
    style: SG.state.style, unlocked: SG.state.unlockedStyles || {}, over: SG.state.gameOver
  }));

  // ---------- 场景 1：画风墙 → 广告 → 点空白关闭 → 画风墙 ✕ 退出 ----------
  await page.evaluate(() => { SG.ui.stylePick = true; });
  await page.waitForTimeout(250);
  chk('画风墙有右上角关闭按钮', !!(await rect('style-close')));
  const lockedId = await page.evaluate(() => SG.STYLES.filter((s) => !SG.styleUnlocked(s.id))[0].id);
  await click('style-' + lockedId);
  let st = await state();
  chk('点未解锁画风会弹出广告', st.demo && st.pick);
  const top = await page.evaluate(() => SG.ui.regions[SG.ui.regions.length - 1].id);
  chk('广告按钮是最高层级（最后注册）', top === 'demo-claim', 'top=' + top);
  await page.screenshot({ path: 'shots/ad-fix-1-top.png' });

  // 点空白（左下角，非按钮区）
  await page.mouse.click(60, 660);
  await page.waitForTimeout(150);
  st = await state();
  chk('点空白可以关掉广告（不再卡死）', !st.demo);

  await click('style-close');
  st = await state();
  chk('画风墙 ✕ 能退出', !st.pick);

  // ---------- 场景 2：等满 4 秒领奖励 ----------
  await page.evaluate(() => { SG.ui.stylePick = true; });
  await page.waitForTimeout(200);
  await click('style-' + lockedId);
  await page.waitForTimeout(4300);
  await page.screenshot({ path: 'shots/ad-fix-2-ready.png' });
  await click('demo-claim');
  await page.waitForTimeout(200);
  st = await state();
  chk('满 4 秒领取后奖励到账（画风已解锁）', !!st.unlocked[lockedId], JSON.stringify(st.unlocked));
  chk('领取后广告关闭', !st.demo);
  chk('领取后自动收起画风墙', !st.pick);
  chk('画风已切换成新解锁的', st.style === lockedId, st.style);

  // ---------- 场景 3：没看完点主按钮只提示，不关闭 ----------
  const locked2 = await page.evaluate(() => SG.STYLES.filter((s) => !SG.styleUnlocked(s.id))[0].id);
  await page.evaluate(() => { SG.ui.stylePick = true; });
  await page.waitForTimeout(200);
  await click('style-' + locked2);
  await click('demo-claim');
  st = await state();
  chk('未满 4 秒点主按钮不会关闭，也不会误发奖励', st.demo && !st.unlocked[locked2]);
  await click('demo-close');
  st = await state();
  chk('右上角 ✕ 能关闭', !st.demo && !st.unlocked[locked2]);
  await page.evaluate(() => { SG.ui.stylePick = false; });

  // ---------- 场景 4：战斗中/失败面板触发的广告也不再被盖住 ----------
  await page.evaluate(() => {
    SG.state.home = false; SG.state.gameOver = true;
    SG.state.stage = 3; SG.state.difficulty = 'normal';
  });
  await page.waitForTimeout(250);
  await click('ad-revive');
  st = await state();
  chk('失败面板的复活广告能弹出', st.demo);
  const top2 = await page.evaluate(() => SG.ui.regions[SG.ui.regions.length - 1].id);
  chk('复活广告同样在最顶层', top2 === 'demo-claim', 'top=' + top2);
  await page.screenshot({ path: 'shots/ad-fix-3-gameover.png' });
  await page.mouse.click(1240, 700);
  await page.waitForTimeout(150);
  st = await state();
  chk('复活广告也能随手关掉', !st.demo && st.over);

  // ---------- 场景 5：暴力连点 30 下，永远能退出 ----------
  await page.evaluate(() => { SG.state.gameOver = false; SG.state.home = true; SG.ui.stylePick = true; });
  await page.waitForTimeout(200);
  await click('style-' + locked2);
  for (let i = 0; i < 30; i++) {
    await page.mouse.click(20 + (i * 137) % 1240, 20 + (i * 211) % 680);
    await page.waitForTimeout(30);
  }
  st = await state();
  chk('乱点 30 下后一定不在广告里', !st.demo);

  await page.screenshot({ path: 'shots/ad-fix-4-after.png' });
  await browser.close();

  console.log('\n通过 ' + ok.length + ' / ' + (ok.length + bad.length));
  ok.forEach((x) => console.log('  ✓ ' + x));
  if (bad.length) { console.log('\n失败:'); bad.forEach((x) => console.log('  ✗ ' + x)); process.exitCode = 1; }
})();
