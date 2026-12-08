/* 多尺寸下检查广告层：是否铺满、是否越界、按钮是否可点 */
const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');

const SIZES = [
  { w: 1280, h: 720, name: '16:9-桌面' },
  { w: 844, h: 390, name: 'iPhone14-横屏' },
  { w: 932, h: 430, name: 'iPhone15ProMax-横屏' },
  { w: 740, h: 360, name: '小屏安卓-横屏' },
  { w: 1024, h: 768, name: '4:3-平板' },
  { w: 1600, h: 900, name: '16:9-大屏' },
  { w: 2400, h: 1080, name: '20:9-超宽' }
];

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  let fail = 0;
  for (const s of SIZES) {
    const page = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => { console.log('  PAGEERROR', e.message); fail++; });
    await page.goto(FILE, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(900);

    await page.evaluate(() => { SG.ui.stylePick = true; });
    await page.waitForTimeout(300);
    const box = await page.evaluate(() => {
      const vp = SG.viewport;
      const r = SG.ui.regions.find((x) => x.id === 'style-gothic');
      return { vp, r };
    });
    const toClient = (lx, ly) => [lx * box.vp.scale + box.vp.offX, ly * box.vp.scale + box.vp.offY];
    await page.mouse.click(...toClient(box.r.x + box.r.w / 2, box.r.y + box.r.h / 2));
    await page.waitForTimeout(500);

    const info = await page.evaluate(() => {
      const claim = SG.ui.regions.find((x) => x.id === 'demo-claim');
      const close = SG.ui.regions.find((x) => x.id === 'demo-close');
      return { VW: SG.VW, MODE: SG.MODE, demo: !!SG.ui.demoAd, claim, close };
    });
    const inside = info.claim && info.claim.x >= 0 && info.claim.x + info.claim.w <= info.VW + 1 &&
      info.claim.y >= 0 && info.claim.y + info.claim.h <= 721;
    const okAll = info.demo && inside;
    if (!okAll) fail++;
    console.log(`${s.name} ${s.w}x${s.h}  VW=${info.VW.toFixed(0)} ${info.MODE}  广告=${info.demo} 按钮在屏内=${!!inside}`);
    await page.screenshot({ path: `shots/ad-size-${s.w}x${s.h}.png` });

    // 点按钮外空白，确认能退出
    await page.mouse.click(...toClient(20, 690));
    await page.waitForTimeout(200);
    const closed = await page.evaluate(() => !SG.ui.demoAd);
    if (!closed) { console.log('  ✗ 空白点击关不掉'); fail++; }
    await page.close();
  }
  await browser.close();
  console.log(fail ? `\n有 ${fail} 项不通过` : '\n全部通过');
  if (fail) process.exitCode = 1;
})();
