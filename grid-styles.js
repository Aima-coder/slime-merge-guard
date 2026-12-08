const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/');

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => console.log('PAGEERR', String(e)));
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForTimeout(600);

  const dataUrl = await page.evaluate(() => {
    var ids = SG.STYLES.map(function (s) { return s.id; });
    var COLS = 5, CW = 256, CH = 210;
    var rows = Math.ceil(ids.length / COLS);
    var cv = document.createElement('canvas');
    cv.width = COLS * CW; cv.height = rows * CH;
    var ctx = cv.getContext('2d');
    ids.forEach(function (id, i) {
      var x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
      var th = SG.THEME[id];
      var g = ctx.createLinearGradient(0, y, 0, y + CH);
      g.addColorStop(0, th.bg1); g.addColorStop(1, th.sky3);
      ctx.fillStyle = g; ctx.fillRect(x, y, CW, CH);
      ctx.fillStyle = th.hill3; ctx.fillRect(x, y + CH - 46, CW, 46);
      var prevU = SG.U;
      SG.U = SG.makeUI(id);
      var art = SG.artOf(id);
      art.slime(ctx, x + 74, y + 132, 40, 42, { t: 0.6, seed: 3 });
      art.goblin(ctx, x + 176, y + 140, 32, { type: SG.GOBLINS[7], walk: 0, hurt: 0 }, 0.6);
      SG.U = prevU;
      // 标签
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(x, y, CW, 22);
      ctx.fillStyle = '#fff';
      ctx.font = '600 13px "PingFang SC",sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(id + ' · ' + SG.styleById(id).name, x + 8, y + 12);
    });
    return cv.toDataURL('image/png');
  });

  const b64 = dataUrl.split(',')[1];
  fs.writeFileSync('shots/all-styles-grid.png', Buffer.from(b64, 'base64'));
  console.log('grid saved');
  await browser.close();
})();
