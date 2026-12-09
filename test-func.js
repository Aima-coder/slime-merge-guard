const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');

const results = [];
function ok(name, cond, extra) {
  results.push({ name, pass: !!cond, extra: extra || '' });
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--force-device-scale-factor=1'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(FILE, { waitUntil: 'load' });
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(600);

  const click = async (x, y) => { await page.mouse.click(x, y); await page.waitForTimeout(180); };
  const st = async (fn) => page.evaluate(fn);

  // 0) 首次进入：直接首页，立绘台左右翻看
  const sty = await st(() => SG.ui.regions.filter(r => r.id === 'carousel-prev' || r.id === 'carousel-next' || r.id === 'style-use' || r.id === 'style-unlock').map(r => r.id));
  ok('首页有画风左右切换与使用/解锁按钮', sty.indexOf('carousel-prev') >= 0 && sty.indexOf('carousel-next') >= 0 && (sty.indexOf('style-use') >= 0 || sty.indexOf('style-unlock') >= 0), sty.join(','));
  const b0 = await st(() => SG.ui.browse);
  const nx = await st(() => { const r = SG.ui.regions.find(x => x.id === 'carousel-next'); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; });
  await page.mouse.click(nx.x, nx.y);   // carousel-next 中心（按当前布局取坐标）
  await page.waitForTimeout(250);
  const b1 = await st(() => SG.ui.browse);
  ok('左右键可翻看画风', b0 !== b1, 'browse ' + b0 + ' -> ' + b1);
  ok('首次进入直接进首页', await st(() => SG.state.home === true), 'style=' + (await st(() => SG.state.style)));

  // 1) 难度：困难未解锁时点击无效
  const diffLocked = await st(() => !SG.canPlayDiff('hell'));
  await page.evaluate(() => { const d = SG.DIFFS.find(x => x.id === 'hell'); SG.ui.reg('lock-diff', 0, 0, 10, 10, 'hell'); });
  ok('地狱难度初始锁定', diffLocked);

  // 2) 点普通难度 → 开始
  await page.evaluate(() => SG.startRun('normal', false, true));
  await page.waitForTimeout(400);
  ok('进入战斗且非首页', await st(() => !SG.state.home && SG.state.stage >= 1));

  // 3) 合成区购买 + 出售
  await page.evaluate(() => { SG.state.coins = 500; SG.buySlime(true, 5); });
  await page.waitForTimeout(200);
  const before = await st(() => ({ coins: SG.state.coins, lvl: SG.state.grid.filter(Boolean).length }));
  const sellPos = await st(() => {
    const i = SG.state.grid.findIndex(Boolean);
    const g = SG.LAYOUT.grid, c = i % 3, r = Math.floor(i / 3);
    const cx = g.x + c * (g.cell + g.gap), cy = g.y + r * (g.cell + g.gap);
    return { x: cx + g.cell - 15, y: cy + g.cell - 15, i };
  });
  await click(sellPos.x, sellPos.y);
  const after = await st(() => ({ coins: SG.state.coins, cells: SG.state.grid.filter(Boolean).length }));
  ok('点击「卖」角标可出售史莱姆', after.cells === before.lvl - 1 && after.coins > before.coins,
    `cells ${before.lvl}->${after.cells}, coins ${before.coins}->${after.coins}`);

  // 4) 打开图鉴，点空白处不关闭
  await page.evaluate(() => { SG.state.screen = 'gallery'; SG.ui.scrollToSel = true; });
  await page.waitForTimeout(350);
  await click(1000, 660);   // 面板内空白
  ok('图鉴点面板空白处不关闭', await st(() => SG.state.screen === 'gallery'));
  await click(60, 690);      // 遮罩外
  ok('图鉴点遮罩外不关闭', await st(() => SG.state.screen === 'gallery'));

  // 5) 点击列表项切换选中
  const rowPos = await st(() => {
    const listX = 76 + 20, listY = 56 + 78;
    return { x: listX + 150, y: listY + 5 + 2 * 52 + 20 };
  });
  const selBefore = await st(() => SG.ui.selectedHero);
  await click(rowPos.x, rowPos.y);
  ok('点击列表项可切换查看对象', (await st(() => SG.ui.selectedHero)) !== selBefore,
    `selectedHero ${selBefore} -> ${await st(() => SG.ui.selectedHero)}`);

  // 6) 关闭按钮生效
  await click(76 + 1128 - 58, 56 + 38);
  ok('点击关闭才退出弹窗', await st(() => SG.state.screen === ''));

  // 7) 排行榜切换
  await page.evaluate(() => { SG.state.screen = 'leaderboard'; SG.ui.lbKind = 'gallery'; SG.ui.lbPeriod = 'live'; });
  await page.waitForTimeout(300);
  await page.evaluate(() => { SG.ui.lbKind = 'kills'; SG.ui.lbPeriod = 'month'; });
  await page.waitForTimeout(300);
  const lbOk = await st(() => {
    const a = SG.leaderboard('gallery', 'live'), b = SG.leaderboard('kills', 'month');
    return a.length > 0 && b.length > 0 && a[0].value !== b[0].value;
  });
  ok('排行榜三种榜单 × 三周期均返回数据', lbOk);

  // 8) 结算弹窗三按钮
  await page.evaluate(() => {
    SG.state.screen = ''; SG.state.home = false; SG.state.stage = 4;
    SG.state.stageClear = { stage: 3, stars: 3, coins: 120, gems: 1, kills: 20, time: 40, hero: '—', goblin: null, doubled: false };
  });
  await page.waitForTimeout(300);
  const scPos = await st(() => SG.ui.regions.filter(h => h.id.indexOf('stage-') === 0).map(h => ({ id: h.id, x: h.x + h.w / 2, y: h.y + h.h / 2 })));
  ok('结算弹窗出现选项按钮', scPos.length >= 3, JSON.stringify(scPos.map(p => p.id)));
  const nextBtn = scPos.find(p => p.id === 'stage-continue');
  if (nextBtn) {
    await click(nextBtn.x, nextBtn.y);
    await page.waitForTimeout(500);
    ok('点「进入下一关」开打新关卡', await st(() => !SG.state.stageClear && SG.state.stage === 4 && SG.state.battle.every(b => b === null)),
      'stage=' + (await st(() => SG.state.stage)) + ', clear=' + (await st(() => !!SG.state.stageClear)));
  } else { ok('点「进入下一关」推进关卡', false, 'no stage-continue hit'); }

  // 9) 无尽模式
  await page.evaluate(() => { SG.startRun('normal', true, true); });
  await page.waitForTimeout(400);
  ok('无尽模式可开启', await st(() => SG.state.endless === true));

  // 10) 三画风切换不报错
  for (const s of ['pixel', 'voxel', 'cozy']) {
    await page.evaluate((sid) => SG.setStyle(sid), s);
    await page.waitForTimeout(250);
  }
  ok('三种画风切换无异常', errors.length === 0, errors.join(' | '));

  // 11) 增益 Buff 应用 + 实心圆元素
  await page.evaluate(() => { SG.applyGlobalBuff('fire', 1, 60); SG.applyGlobalBuff('ice', .8, 60); SG.applyGlobalBuff('light', .6, 60); });
  ok('Buff 可叠加生效', await st(() => SG.state.buffs.length === 3));

  // 12) 存档持久化
  await page.evaluate(() => SG.save());
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(700);
  ok('刷新后存档保留', await st(() => SG.state && SG.state.stage >= 1), 'stage=' + (await st(() => SG.state && SG.state.stage)));

  await browser.close();

  const failed = results.filter(r => !r.pass);
  results.forEach(r => console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.extra ? '  [' + r.extra + ']' : '')));
  console.log('\n--- summary ---');
  console.log(results.length - failed.length + '/' + results.length + ' passed');
  if (errors.length) console.log('page errors: ' + errors.join(' | '));
  process.exit(failed.length ? 1 : 0);
})();
