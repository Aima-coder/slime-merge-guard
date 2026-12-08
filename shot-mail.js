const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(700);
  await page.evaluate(() => { SG.state.screen = 'mail'; SG.ui.mailSel = ''; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'shots/mail.png' });
  // 领第一封
  await page.evaluate(() => { SG.claimMail(SG.ui.mailSel); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'shots/mail-claimed.png' });
  // 兑换码
  const r = await page.evaluate(() => {
    var c0 = SG.state.coins, g0 = SG.state.gems;
    var ok = SG.redeemCode('SLIME2026');
    var dup = SG.redeemCode('SLIME2026');
    return { ok: ok, dup: dup, coin: SG.state.coins - c0, gem: SG.state.gems - g0 };
  });
  console.log('redeem:', JSON.stringify(r));
  console.log('errors:', errs.length ? errs.join(' | ') : 'none');
  await browser.close();
})();
