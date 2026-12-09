/* ============================================================
 * 战斗主场景：背景 / 顶栏 / 图鉴列 / 合成区 / 三路战场
 * 三套画风各自独立绘制，Buff 统一「实心圆 + 单字」
 * ============================================================ */
(function (global) {
  'use strict';
  var SG = global.SG = global.SG || {};
  var L = SG.LAYOUT;
  var R = SG.SCENE_RECT;
  SG.VW = SG.VW || (1334 * 720 / 750);          /* 动态逻辑宽度，由 main.js 的 resize 实时更新 */
  SG.ui = SG.ui || {};

  SG.ui = SG.ui || {};
  SG.ui.regions = [];
  SG.ui.scroll = 0;
  SG.ui.galleryTab = 'slime';
  SG.ui.selectedHero = 1;
  SG.ui.selectedGoblin = 0;
  SG.ui.demoAd = null;
  SG.ui.achFilter = 'all';
  SG.ui.geneSel = 'atk';
  SG.ui.lbKind = 'gallery';
  SG.ui.lbPeriod = 'live';
  SG.ui.homeCarousel = 0;
  SG.ui.browse = null;
  SG.ui.mailSel = '';
  SG.ui.galleryStyle = null;
  SG.ui.reg = function (id, x, y, w, h, data) {
    var ox = this.regOX || 0;
    if (id === 'modal-block') {          /* 遮罩永远盖满整个屏幕 */
      x = -(SG.ui.cx || 0); w = SG.VW; ox = 0;
    }
    this.regions.push({ id: id, x: x + ox, y: y, w: w, h: h, data: data });
  };

  var _artCache = {};
  function art() {
    var id = SG.state.style;
    return _artCache[id] || (_artCache[id] = SG.artOf(id));
  }
  SG.art = art;

  /* ============================================================
   * 背景
   * ============================================================ */
  function cloud(ctx, x, y, s, col) {
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.arc(x + s * .9, y + s * .1, s * .7, 0, Math.PI * 2);
    ctx.arc(x - s * .85, y + s * .16, s * .6, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
  }

  /* ============================================================
   * 背景：按风格的 bg 族分派，颜色全部来自主题 → 换风格即换世界
   * ============================================================ */
  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* ---------- 花园：治愈 / 糖果 / 贴纸 / 橡皮管 / 手绘 ---------- */
  function bgGarden(ctx, T, t) {
    var g = ctx.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, SG.shade(T.bg1, 24));
    g.addColorStop(.40, T.bg1);
    g.addColorStop(.72, T.bg2);
    g.addColorStop(1, T.sky3);
    ctx.fillStyle = g; ctx.fillRect(0, 0, SG.VW, 720);

    // 柔光
    var sg = ctx.createRadialGradient(1040, 60, 10, 1040, 60, 300);
    sg.addColorStop(0, hexA(T.sky3, .85)); sg.addColorStop(1, hexA(T.sky3, 0));
    ctx.fillStyle = sg; ctx.fillRect(720, 0, 560, 380);

    ctx.save(); ctx.globalAlpha = .8;
    cloud(ctx, 170 + Math.sin(t * .1) * 14, 96, 26, 'rgba(255,255,255,.92)');
    cloud(ctx, 620 + Math.sin(t * .08) * 20, 62, 19, 'rgba(255,255,255,.72)');
    cloud(ctx, 1040 + Math.sin(t * .07) * 24, 132, 22, 'rgba(255,255,255,.6)');
    ctx.restore();

    // 远山
    ctx.beginPath();
    ctx.moveTo(0, 500);
    ctx.quadraticCurveTo(220, 408, 430, 486);
    ctx.quadraticCurveTo(660, 556, 900, 470);
    ctx.quadraticCurveTo(1120, 396, SG.VW, 470);
    ctx.lineTo(SG.VW, 720); ctx.lineTo(0, 720); ctx.closePath();
    ctx.fillStyle = T.hill1; ctx.fill();

    // 中景丘陵
    ctx.beginPath();
    ctx.moveTo(0, 570);
    ctx.quadraticCurveTo(260, 498, 520, 566);
    ctx.quadraticCurveTo(820, 640, 1080, 552);
    ctx.quadraticCurveTo(1190, 516, SG.VW, 556);
    ctx.lineTo(SG.VW, 720); ctx.lineTo(0, 720); ctx.closePath();
    ctx.fillStyle = T.hill2; ctx.fill();

    // 湖面
    ctx.beginPath();
    ctx.moveTo(0, 606);
    ctx.quadraticCurveTo(320, 586, 700, 612);
    ctx.quadraticCurveTo(1000, 632, SG.VW, 600);
    ctx.lineTo(SG.VW, 720); ctx.lineTo(0, 720); ctx.closePath();
    ctx.fillStyle = hexA(T.blue, .34); ctx.fill();
    ctx.save(); ctx.globalAlpha = .42; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
    for (var i = 0; i < 5; i++) {
      var yy = 630 + i * 16;
      ctx.beginPath();
      ctx.moveTo(60 + i * 40, yy);
      ctx.quadraticCurveTo(240 + i * 30, yy - 6, 420 + i * 60, yy);
      ctx.stroke();
    }
    ctx.restore();

    // 前景草地
    ctx.beginPath();
    ctx.moveTo(0, 648);
    ctx.quadraticCurveTo(300, 618, 640, 650);
    ctx.quadraticCurveTo(980, 678, SG.VW, 640);
    ctx.lineTo(SG.VW, 720); ctx.lineTo(0, 720); ctx.closePath();
    ctx.fillStyle = T.hill3; ctx.fill();

    // 小树
    function tree(tx, ty, sc) {
      ctx.fillStyle = SG.shade(T.dirt, -30);
      ctx.fillRect(tx - sc * .07, ty - sc * .5, sc * .14, sc * .5);
      [[-.42, -.72, .34], [.42, -.74, .32], [0, -1.02, .42]].forEach(function (b, bi) {
        ctx.beginPath();
        ctx.arc(tx + b[0] * sc, ty + b[1] * sc, b[2] * sc, 0, Math.PI * 2);
        ctx.fillStyle = bi === 2 ? SG.shade(T.hill3, 16) : SG.shade(T.hill3, 30); ctx.fill();
        ctx.strokeStyle = hexA(SG.shade(T.hill3, -40), .3); ctx.lineWidth = 1.4; ctx.stroke();
      });
    }
    tree(96, 690, 62); tree(1204, 682, 56);
    ctx.fillStyle = hexA(T.white, .35);
    for (var f = 0; f < 26; f++) {
      var fx = (f * 137 + 40) % SG.VW, fy = 686 + (f % 4) * 9;
      ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  /* ---------- 像素天空 ---------- */
  function bgPixel(ctx, T, t) {
    var bands = [SG.shade(T.bg2, 14), T.bg2, SG.shade(T.bg2, 20), T.sky3];
    for (var b = 0; b < 4; b++) { ctx.fillStyle = bands[b]; ctx.fillRect(0, b * 120, SG.VW, 122); }
    ctx.fillStyle = SG.shade(T.gold, 30); ctx.fillRect(1070, 44, 44, 44);
    ctx.fillStyle = T.gold; ctx.fillRect(1080, 54, 24, 24);
    [[150, 92], [660, 66], [980, 128]].forEach(function (c, i) {
      var cx = c[0] + Math.sin(t * .18 + i) * 9, cy = c[1];
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx, cy, 84, 16);
      ctx.fillRect(cx + 14, cy - 14, 52, 16);
      ctx.fillRect(cx + 28, cy - 24, 26, 12);
    });
    for (var m = 0; m < 7; m++) {
      var mx = m * 200 - 60, mh = 100 + (m % 3) * 46;
      ctx.fillStyle = T.hill2;
      ctx.fillRect(mx, 520 - mh, 170, mh + 160);
      ctx.fillRect(mx + 28, 520 - mh - 24, 112, 26);
      ctx.fillStyle = SG.shade(T.hill2, 16);
      ctx.fillRect(mx + 10, 520 - mh + 20, 60, 12);
    }
    ctx.fillStyle = T.hill3; ctx.fillRect(0, 596, SG.VW, 124);
    ctx.fillStyle = SG.shade(T.hill3, 14);
    for (var k = 0; k < 42; k++) ctx.fillRect((k * 54) % SG.VW, 600 + (k % 3) * 24, 28, 10);
    ctx.fillStyle = SG.shade(T.dirt, -10);
    ctx.fillRect(90, 640, 22, 56); ctx.fillRect(1180, 648, 20, 52);
    ctx.fillStyle = T.hill2; ctx.fillRect(58, 600, 88, 44); ctx.fillRect(1150, 610, 80, 40);
  }

  /* ---------- 体素世界 ---------- */
  function bgVoxel(ctx, T, t) {
    var g = ctx.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, T.bg1); g.addColorStop(.6, T.bg2); g.addColorStop(1, T.sky3);
    ctx.fillStyle = g; ctx.fillRect(0, 0, SG.VW, 600);
    [[140, 80], [640, 58], [1000, 118]].forEach(function (c, i) {
      var cx = Math.round(c[0] + Math.sin(t * .12 + i) * 8), cy = c[1];
      ctx.fillStyle = 'rgba(255,255,255,.94)';
      ctx.fillRect(cx, cy, 96, 24);
      ctx.fillRect(cx + 16, cy - 24, 64, 24);
      ctx.fillStyle = hexA(T.bg2, .9);
      ctx.fillRect(cx, cy + 24, 96, 10);
      ctx.fillRect(cx + 16, cy, 64, 8);
    });
    for (var m = 0; m < 6; m++) {
      var mx = m * 236 - 40, top = 470 - (m % 3) * 52;
      ctx.fillStyle = T.dirt; ctx.fillRect(mx, top + 26, 214, 160);
      ctx.fillStyle = T.hill2; ctx.fillRect(mx, top, 214, 28);
      ctx.fillStyle = T.hill1; ctx.fillRect(mx, top, 214, 8);
      ctx.fillStyle = 'rgba(0,0,0,.10)';
      for (var q = 0; q < 9; q++) ctx.fillRect(mx + 8 + q * 22, top + 40 + ((q * 7) % 4) * 22, 16, 12);
    }
    var gy = 596;
    ctx.fillStyle = T.hill2; ctx.fillRect(0, gy, SG.VW, 26);
    ctx.fillStyle = T.hill1; ctx.fillRect(0, gy, SG.VW, 10);
    ctx.fillStyle = T.dirt; ctx.fillRect(0, gy + 26, SG.VW, 124);
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    for (var d = 0; d < 64; d++) ctx.fillRect((d * 43 + 7) % SG.VW, gy + 32 + ((d * 13) % 5) * 20, 18, 10);
    ctx.fillStyle = 'rgba(0,0,0,.10)';
    for (var d2 = 0; d2 < 40; d2++) ctx.fillRect((d2 * 79 + 20) % SG.VW, gy + 44 + ((d2 * 17) % 5) * 18, 14, 8);
    function oak(tx, ty) {
      ctx.fillStyle = T.dirt; ctx.fillRect(tx - 8, ty - 44, 16, 44);
      ctx.fillStyle = SG.shade(T.dirt, -26); ctx.fillRect(tx - 8, ty - 44, 4, 44);
      ctx.fillStyle = SG.shade(T.hill3, -26); ctx.fillRect(tx - 38, ty - 84, 76, 44);
      ctx.fillStyle = SG.shade(T.hill3, -10); ctx.fillRect(tx - 30, ty - 92, 60, 12);
      ctx.fillStyle = SG.shade(T.hill3, -40); ctx.fillRect(tx - 38, ty - 46, 76, 8);
    }
    oak(104, 690); oak(1206, 682);
  }

  /* ---------- 墨线暗夜：哥特 / 民间传说 ---------- */
  function bgInk(ctx, T, t) {
    var g = ctx.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, SG.shade(T.bg1, -14));
    g.addColorStop(.5, T.bg1);
    g.addColorStop(1, T.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, SG.VW, 720);

    // 月光
    var mg = ctx.createRadialGradient(1040, 120, 8, 1040, 120, 260);
    mg.addColorStop(0, hexA(T.white, .30)); mg.addColorStop(1, hexA(T.white, 0));
    ctx.fillStyle = mg; ctx.fillRect(760, 0, 520, 400);
    ctx.beginPath(); ctx.arc(1040, 118, 46, 0, Math.PI * 2);
    var mg2 = ctx.createRadialGradient(1024, 100, 4, 1040, 118, 50);
    mg2.addColorStop(0, '#FFFDF2'); mg2.addColorStop(1, '#D8D2C4');
    ctx.fillStyle = mg2; ctx.fill();
    ctx.strokeStyle = hexA(T.inkStrong, .55); ctx.lineWidth = 2.5; ctx.stroke();

    // 天空排线
    ctx.save();
    ctx.strokeStyle = hexA(T.inkStrong, .16);
    ctx.lineWidth = 1.2;
    for (var i = 0; i < 46; i++) {
      var y0 = 20 + i * 13;
      ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(SG.VW, y0 - 30); ctx.stroke();
    }
    ctx.restore();

    // 雾带
    ctx.fillStyle = hexA(T.white, .07);
    ctx.fillRect(0, 420, SG.VW, 54);
    ctx.fillStyle = hexA(T.white, .05);
    ctx.fillRect(0, 470, SG.VW, 30);

    // 枯枝剪影
    function deadTree(tx, ty, sc, dir) {
      ctx.save();
      ctx.translate(tx, ty); ctx.scale(dir, 1);
      ctx.strokeStyle = T.inkStrong; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.lineWidth = sc * .13;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-sc * .12, -sc * .5, sc * .04, -sc * .92); ctx.stroke();
      [[-.3, -.5, -.55, -.72], [.16, -.62, .42, -.86], [-.14, -.74, -.34, -.98]].forEach(function (b, bi) {
        ctx.lineWidth = sc * .07;
        ctx.beginPath();
        ctx.moveTo(sc * (bi * .02), sc * b[1]);
        ctx.quadraticCurveTo(sc * b[0] * .6, sc * (b[1] - .16), sc * b[2], sc * b[3]);
        ctx.stroke();
      });
      ctx.restore();
    }
    deadTree(122, 690, 230, 1);
    deadTree(1190, 700, 200, -1);

    // 地平线
    ctx.beginPath();
    ctx.moveTo(0, 648);
    ctx.quadraticCurveTo(320, 626, 640, 652);
    ctx.quadraticCurveTo(960, 676, SG.VW, 644);
    ctx.lineTo(SG.VW, 720); ctx.lineTo(0, 720); ctx.closePath();
    ctx.fillStyle = SG.shade(T.hill1, -10); ctx.fill();
    ctx.strokeStyle = hexA(T.inkStrong, .5); ctx.lineWidth = 2.5; ctx.stroke();
  }

  /* ---------- 街头涂鸦：Y2K ---------- */
  function bgStreet(ctx, T, t) {
    var g = ctx.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, T.bg1); g.addColorStop(.55, T.bg2); g.addColorStop(1, T.sky3);
    ctx.fillStyle = g; ctx.fillRect(0, 0, SG.VW, 720);

    // 放射光
    ctx.save();
    ctx.translate(340, 150); ctx.globalAlpha = .16;
    for (var r = 0; r < 12; r++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(520, -36); ctx.lineTo(520, 36); ctx.closePath();
      ctx.fillStyle = T.accent2; ctx.fill();
    }
    ctx.restore();

    // 城市剪影
    var cols = [T.hill1, T.hill2, T.hill3];
    for (var i = 0; i < 9; i++) {
      var bw2 = 130 + (i % 3) * 26, bh2 = 220 + (i % 4) * 78;
      var bx = i * 150 - 40, by = 620 - bh2;
      ctx.fillStyle = hexA(cols[i % 3], .62);
      ctx.fillRect(bx, by, bw2, bh2);
      ctx.strokeStyle = hexA(T.ink, .45); ctx.lineWidth = 3; ctx.strokeRect(bx, by, bw2, bh2);
      // 窗
      ctx.fillStyle = hexA(T.gold, .75);
      for (var wy = 0; wy < 4; wy++) {
        for (var wx = 0; wx < 3; wx++) {
          if ((i + wy + wx) % 3 === 0) ctx.fillRect(bx + 16 + wx * 34, by + 18 + wy * 44, 18, 22);
        }
      }
      // 涂鸦色块
      if (i % 2 === 0) {
        ctx.save();
        ctx.translate(bx + bw2 * .5, by + bh2 * .55);
        ctx.rotate(-.18);
        ctx.fillStyle = i % 4 === 0 ? T.accent : T.purple;
        ctx.fillRect(-30, -12, 60, 24);
        ctx.strokeStyle = T.ink; ctx.lineWidth = 3; ctx.strokeRect(-30, -12, 60, 24);
        ctx.restore();
      }
    }
    // 背景薄雾：把城市推远，前景 UI 才坐得住
    ctx.fillStyle = hexA(T.bg2, .30); ctx.fillRect(0, 0, SG.VW, 620);
    // 地面
    ctx.fillStyle = SG.shade(T.field, -6); ctx.fillRect(0, 620, SG.VW, 100);
    ctx.fillStyle = T.ink; ctx.fillRect(0, 618, SG.VW, 5);
    ctx.save(); ctx.globalAlpha = .5; ctx.strokeStyle = T.gold; ctx.lineWidth = 5;
    ctx.setLineDash([34, 26]);
    ctx.beginPath(); ctx.moveTo(0, 676); ctx.lineTo(SG.VW, 676); ctx.stroke();
    ctx.restore();
  }

  /* ---------- 纸片剧场：手绘 / 水粉 / 北欧 / 纸片 ---------- */
  function bgPaper(ctx, T, t) {
    var g = ctx.createLinearGradient(0, 0, 0, 520);
    g.addColorStop(0, SG.shade(T.bg1, 18)); g.addColorStop(1, T.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, SG.VW, 720);

    // 层叠纸片山（每层：纸边 + 硬投影）
    var layers = [
      { y: 470, col: T.hill1, amp: 60, ph: 0 },
      { y: 540, col: T.hill2, amp: 48, ph: 1.4 },
      { y: 600, col: T.hill3, amp: 36, ph: 2.6 },
      { y: 656, col: SG.shade(T.hill3, 12), amp: 22, ph: 3.8 }
    ];
    layers.forEach(function (L2, li) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-20, L2.y);
      for (var x2 = 0; x2 <= SG.VW; x2 += 40) {
        var yy2 = L2.y - Math.sin(x2 / 190 + L2.ph) * L2.amp - Math.sin(x2 / 70 + L2.ph * 2) * 8;
        ctx.lineTo(x2, yy2);
      }
      ctx.lineTo(1300, 740); ctx.lineTo(-20, 740); ctx.closePath();
      // 硬投影
      ctx.fillStyle = hexA(T.ink, .18);
      ctx.save(); ctx.translate(0, 9); ctx.fill(); ctx.restore();
      ctx.fillStyle = L2.col; ctx.fill();
      ctx.strokeStyle = hexA(T.ink, .16); ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();
    });

    // 纸纹
    ctx.save(); ctx.globalAlpha = .05; ctx.strokeStyle = T.ink; ctx.lineWidth = 1;
    for (var p2 = 0; p2 < 70; p2++) {
      var py2 = (p2 * 37) % 720;
      ctx.beginPath(); ctx.moveTo(0, py2); ctx.lineTo(SG.VW, py2 + 2); ctx.stroke();
    }
    ctx.restore();

    // 纸片树
    function pTree(tx, ty, sc) {
      ctx.fillStyle = hexA(T.ink, .16);
      ctx.fillRect(tx - sc * .05 + 6, ty - sc * .72 + 8, sc * .10, sc * .74);
      ctx.fillStyle = SG.shade(T.dirt, 10);
      ctx.fillRect(tx - sc * .05, ty - sc * .72, sc * .10, sc * .74);
      [[0, -.98, .30], [-.22, -.84, .24], [.22, -.84, .24]].forEach(function (b) {
        ctx.beginPath();
        ctx.arc(tx + b[0] * sc, ty + b[1] * sc, b[2] * sc, 0, Math.PI * 2);
        ctx.fillStyle = SG.shade(T.hill2, 18); ctx.fill();
        ctx.strokeStyle = hexA(T.ink, .14); ctx.lineWidth = 1.4; ctx.stroke();
      });
    }
    pTree(110, 700, 92); pTree(1180, 706, 78);
  }

  /* ---------- 微缩景 / HD-2D：低细节 3D + 柔焦光 ---------- */
  function bgDiorama(ctx, T, t) {
    var g = ctx.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, SG.shade(T.bg1, 20)); g.addColorStop(.6, T.bg1); g.addColorStop(1, T.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, SG.VW, 720);

    // 太阳 + 光晕
    var sunX = 1010, sunY = 130;
    var sg2 = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 240);
    sg2.addColorStop(0, hexA(T.gold, .55)); sg2.addColorStop(1, hexA(T.gold, 0));
    ctx.fillStyle = sg2; ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
    ctx.beginPath(); ctx.arc(sunX, sunY, 40, 0, Math.PI * 2);
    ctx.fillStyle = hexA(T.sky3, .9); ctx.fill();

    // 远景低细节山（大块多边形，柔化）
    ctx.save(); ctx.globalAlpha = .85;
    for (var m = 0; m < 4; m++) {
      var mx = m * 380 - 80, mh = 150 + (m % 2) * 70;
      ctx.beginPath();
      ctx.moveTo(mx, 560);
      ctx.lineTo(mx + 190, 560 - mh);
      ctx.lineTo(mx + 380, 560);
      ctx.closePath();
      ctx.fillStyle = SG.shade(T.hill1, -6 + m * 4); ctx.fill();
    }
    ctx.restore();

    // 中景丘陵（柔和分层）
    ctx.beginPath();
    ctx.moveTo(0, 596);
    ctx.quadraticCurveTo(300, 552, 640, 594);
    ctx.quadraticCurveTo(980, 632, SG.VW, 586);
    ctx.lineTo(SG.VW, 720); ctx.lineTo(0, 720); ctx.closePath();
    ctx.fillStyle = T.hill2; ctx.fill();

    // 前景台地
    ctx.beginPath();
    ctx.moveTo(0, 660);
    ctx.quadraticCurveTo(320, 634, 660, 664);
    ctx.quadraticCurveTo(980, 690, SG.VW, 654);
    ctx.lineTo(SG.VW, 720); ctx.lineTo(0, 720); ctx.closePath();
    ctx.fillStyle = T.hill3; ctx.fill();
    ctx.fillStyle = hexA(SG.shade(T.hill3, 20), .5);
    ctx.fillRect(0, 660, SG.VW, 5);

    // 低细节树（两个色块的锥/球）
    function dTree(tx, ty, sc) {
      ctx.fillStyle = SG.shade(T.dirt, -18);
      ctx.fillRect(tx - sc * .05, ty - sc * .34, sc * .10, sc * .34);
      ctx.beginPath(); ctx.arc(tx, ty - sc * .58, sc * .26, 0, Math.PI * 2);
      ctx.fillStyle = SG.shade(T.hill2, 10); ctx.fill();
      ctx.beginPath(); ctx.arc(tx - sc * .12, ty - sc * .46, sc * .18, 0, Math.PI * 2);
      ctx.fillStyle = SG.shade(T.hill3, 8); ctx.fill();
    }
    dTree(120, 700, 96); dTree(1176, 706, 84); dTree(1080, 716, 58);

    // 光斑 / 景深粒子
    ctx.save();
    for (var i = 0; i < 22; i++) {
      var a2 = t * .3 + i * 1.7;
      var px2 = (i * 137 + 60) % SG.VW + Math.sin(a2) * 14;
      var py2 = 80 + ((i * 71) % 520) + Math.cos(a2 * .8) * 10;
      var rr2 = 2 + (i % 4) * 1.6;
      ctx.beginPath(); ctx.arc(px2, py2, rr2, 0, Math.PI * 2);
      ctx.fillStyle = hexA(T.sky3, .34); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- 漫画：网点 + 放射线 ---------- */
  function bgComic(ctx, T, t) {
    var g = ctx.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, T.bg1); g.addColorStop(1, T.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, SG.VW, 720);

    // 放射线
    ctx.save();
    ctx.translate(640, 300); ctx.globalAlpha = .13;
    for (var r = 0; r < 24; r++) {
      ctx.rotate(Math.PI / 12);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(900, -40); ctx.lineTo(900, 40); ctx.closePath();
      ctx.fillStyle = T.ink; ctx.fill();
    }
    ctx.restore();

    // 半调网点（下密上疏）
    ctx.save();
    for (var gy2 = 300; gy2 < 660; gy2 += 14) {
      var dens = (gy2 - 300) / 360;
      for (var gx2 = 0; gx2 < SG.VW; gx2 += 14) {
        if (((gx2 / 14) + (gy2 / 14)) % 2 > 0) continue;
        if ((gx2 * 7 + gy2 * 13) % 100 > dens * 70) continue;
        ctx.beginPath(); ctx.arc(gx2, gy2, 1.2 + dens * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = hexA(T.ink, .12 + dens * .12); ctx.fill();
      }
    }
    ctx.restore();

    // 粗线山丘
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(280, 486, 560, 548);
    ctx.quadraticCurveTo(860, 616, SG.VW, 540);
    ctx.lineTo(SG.VW, 720); ctx.lineTo(0, 720); ctx.closePath();
    ctx.fillStyle = T.hill2; ctx.fill();
    ctx.strokeStyle = T.ink; ctx.lineWidth = 5; ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 646);
    ctx.quadraticCurveTo(320, 616, 640, 650);
    ctx.quadraticCurveTo(980, 680, SG.VW, 640);
    ctx.lineTo(SG.VW, 720); ctx.lineTo(0, 720); ctx.closePath();
    ctx.fillStyle = T.hill3; ctx.fill();
    ctx.strokeStyle = T.ink; ctx.lineWidth = 5; ctx.stroke();

    // 漫画云（粗线 + 白）
    function cCloud(cx, cy, sc) {
      ctx.beginPath();
      [[0, 0, 1], [-1, .22, .72], [1, .22, .72], [-.52, -.34, .62], [.52, -.34, .62]].forEach(function (b) {
        ctx.moveTo(cx + b[0] * 34 * sc + b[2] * 30 * sc, cy + b[1] * 30 * sc);
        ctx.arc(cx + b[0] * 34 * sc, cy + b[1] * 30 * sc, b[2] * 30 * sc, 0, Math.PI * 2);
      });
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.strokeStyle = T.ink; ctx.lineWidth = 4; ctx.stroke();
    }
    cCloud(190, 110, 1.1); cCloud(760, 86, .82);
  }

  SG.drawBg = function (ctx, t) {
    if (SG._skipBg) return;                 /* 窄屏：背景已由 cover 层画过 */
    var st = SG.state.style;
    var sd = (SG.styleById ? SG.styleById(st) : null);
    var fam = (sd && sd.bg) || 'garden';
    var T = (SG.U && SG.U.T) || SG.THEME.cozy;
    if (fam === 'pixel') bgPixel(ctx, T, t);
    else if (fam === 'voxel') bgVoxel(ctx, T, t);
    else if (fam === 'ink') bgInk(ctx, T, t);
    else if (fam === 'street') bgStreet(ctx, T, t);
    else if (fam === 'paper') bgPaper(ctx, T, t);
    else if (fam === 'diorama') bgDiorama(ctx, T, t);
    else if (fam === 'comic') bgComic(ctx, T, t);
    else bgGarden(ctx, T, t);
  };

  /* ============================================================
   * 顶栏
   * ============================================================ */
  function drawTop(ctx, s, t) {
    var U = SG.U, T = U.T;
    if (T.style === 'soft') {
      U.rect(ctx, 0, 0, SG.VW, 64, 0, hexA(T.panel, .95), T.line, T.bw || 2, { shadow: false });
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(0, 62, SG.VW, 2);
    } else if (T.style === 'hard') {
      ctx.fillStyle = '#2A2038'; ctx.fillRect(0, 0, SG.VW, 66);
      ctx.fillStyle = T.panel; ctx.fillRect(0, 0, SG.VW, 60);
      ctx.fillStyle = 'rgba(255,255,255,.30)'; ctx.fillRect(0, 0, SG.VW, 4);
      ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(0, 56, SG.VW, 4);
    } else {
      ctx.fillStyle = '#8E8E8E'; ctx.fillRect(0, 0, SG.VW, 64);
      ctx.fillStyle = '#B8B8B8'; ctx.fillRect(0, 0, SG.VW, 56);
      ctx.fillStyle = 'rgba(255,255,255,.34)'; ctx.fillRect(0, 0, SG.VW, 4);
      ctx.fillStyle = 'rgba(0,0,0,.20)'; ctx.fillRect(0, 52, SG.VW, 6);
      ctx.strokeStyle = '#5A5A5A'; ctx.lineWidth = 2; ctx.strokeRect(0, 1, SG.VW, 58);
    }

    // 标题（横屏刘海在左侧，避让安全区）
    var padL = (SG.SAFE && SG.SAFE.l) || 0;
    var padR = (SG.SAFE && SG.SAFE.r) || 0;
    var VW = SG.VW;
    var x = 14 + padL * .8;
    U.txt(ctx, '战斗吧！史莱姆', x, 23, 19, T.text, 'left', 800);
    U.txt(ctx, 'BATTLE SLIME V4', x + 1, 44, 8.5, T.soft, 'left', 700, false);

    /* 货币：整组放大，跟着标题走，后面渐变到关卡卡 */
    var cy = 11, chh = 42, cx1 = x + 142;
    U.chip(ctx, 'coin', cx1, cy, 112, chh, '币', SG.FMT(s.coins), T.gold, { size: 15.5 });
    U.chip(ctx, 'gem', cx1 + 119, cy, 92, chh, '钻', '' + s.gems, T.blue, { size: 15.5 });
    U.chip(ctx, 'kills', cx1 + 218, cy, 100, chh, '⚔', SG.FMT(s.kills), '#C07C36', { size: 15.5 });

    /* 右侧功能组全部贴右：屏幕越宽，按钮越往右，不会挤在中间 */
    var right = VW - 12 - padR;
    var menus = [['gallery', '图鉴'], ['achievements', '成就'], ['genes', '基因'], ['buffs', '属性'], ['settings', '设置']];
    var mgap = 6, mw = 56, mh = 42;
    var menuW = menus.length * mw + (menus.length - 1) * mgap;
    var tailW = 50 + 6 + 50 + 6 + 48 + 6 + 96;
    var groupX = right - (menuW + 12 + tailW);
    var bx = groupX;
    menus.forEach(function (m) {
      U.btn(ctx, 'menu-' + m[0], bx, 10, mw, mh, m[1], { color: T.accent2, size: 14 });
      bx += mw + mgap;
    });

    /* 关卡卡：吃掉中间的空档 → 宽屏时自动拉长，把顶栏填满 */
    var sx = cx1 + 320, sy = 6, sh = 52;
    var sw = Math.max(150, groupX - 10 - sx);
    U.rect(ctx, sx, sy, sw, sh, 12, T.field, T.line, 1.6, { shadow: false });
    var dm = SG.diffMul();
    U.tag(ctx, sx + 8, sy + 6, dm.name, dm.color, 9);
    var total = s.endless ? null : SG.wavesForStage(s.stage);
    U.txt(ctx, s.endless ? '无尽' : '第 ' + s.stage + ' 关', sx + 46, sy + 15, 15, T.text, 'left', 800);
    var waveTxt = s.endless ? ('第 ' + s.wave + ' 波') : ('第 ' + s.wave + ' / ' + total + ' 波');
    U.txt(ctx, waveTxt, sx + sw - 8, sy + 15, 10.5, T.soft, 'right', 700, false);
    // 波次进度 + 场上数量（同一行，互不压字）
    var prog = s.endless ? Math.min(1, (s.enemies.length + s.spawnQueue.length) / Math.max(1, 5 + SG.effStage() * 2 + s.wave * 2))
      : (s.wave - 1 + (s.waveActive ? 0.5 : 1)) / Math.max(1, total);
    U.progress(ctx, sx + 8, sy + 35, sw - 78, 7, Math.max(0, Math.min(1, prog)), dm.color);
    U.txt(ctx, s.enemies.length ? ('场上 ' + s.enemies.length) : '待命', sx + sw - 8, sy + 38, 9.5, T.faint, 'right', 700, false);

    var hx0 = groupX + menuW + 12;
    U.btn(ctx, 'home-btn', hx0, 10, 50, 42, '首页', { color: T.purple, size: 12.5 });
    U.btn(ctx, 'pause', hx0 + 56, 10, 50, 42, s.paused ? '继续' : '暂停', { color: T.accent2, size: 12.5 });
    U.btn(ctx, 'speed', hx0 + 112, 10, 48, 42, '×' + s.speed, { color: T.gold, size: 13.5, textColor: '#6B4A00' });
    var cur = null;
    SG.STYLES.forEach(function (st) { if (st.id === s.style) cur = st; });
    U.btn(ctx, 'quick-style', hx0 + 166, 10, 96, 42, '画风·' + (cur ? cur.name : '治愈'), { color: T.accent, size: 11.5 });
  }

  /* ============================================================
   * 左侧图鉴列
   * ============================================================ */
  function drawHeroList(ctx, s, t) {
    var U = SG.U, T = U.T;
    U.panel(ctx, R.LIST.x, R.LIST.y, R.LIST.w, R.LIST.h, {});
    var un = Object.keys(s.unlocked).length;
    /* 窄栏：只保留头像 + 等级 + 名字，去掉冗余留白 */
    U.txt(ctx, '图鉴', R.LIST.x + 9, R.LIST.y + 18, 11, T.text, 'left', 800);
    U.txt(ctx, un + '/100', R.LIST.x + R.LIST.w - 8, R.LIST.y + 18, 9, T.soft, 'right', 700, false);

    var rowH = 46, top = R.LIST.y + 30, areaH = R.LIST.h - 38;
    var visible = Math.ceil(areaH / rowH);
    var maxScroll = Math.max(0, 100 - visible);
    if (SG.ui.scroll > maxScroll) SG.ui.scroll = maxScroll;
    SG.ui.reg('list-scroll', R.LIST.x + 4, top, R.LIST.w - 8, areaH);
    ctx.save();
    ctx.beginPath(); ctx.rect(R.LIST.x + 4, top, R.LIST.w - 8, areaH); ctx.clip();
    for (var i = 0; i <= visible; i++) {
      var idx = Math.floor(SG.ui.scroll) + i;
      if (idx >= 100) break;
      var ry = top + 3 + i * rowH - (SG.ui.scroll % 1) * rowH;
      var level = idx + 1;
      var info = SG.slimeInfo(level);
      var locked = !s.unlocked[level];
      var rcL2 = [T.soft, T.blue, T.purple, T.gold][info.rarity];
      var bgc = locked ? (T.style === 'soft' ? '#F7F1E7' : T.panel2) : (idx % 2 ? T.panel2 : T.panel);
      U.rect(ctx, R.LIST.x + 5, ry + 1, R.LIST.w - 10, rowH - 5, 9, bgc, locked ? 'rgba(0,0,0,.05)' : T.line, 1.2, { shadow: false });
      U.rect(ctx, R.LIST.x + 8, ry + 8, 2, rowH - 20, 1, locked ? U.alpha(rcL2, .35) : rcL2, null, 0, { shadow: false });
      art().slime(ctx, R.LIST.x + 28, ry + 23, 13, level, { t: t, seed: idx, gray: locked, badge: false });
      U.txt(ctx, 'Lv.' + level, R.LIST.x + 46, ry + 16, 10, locked ? '#9A9488' : T.text, 'left', 700);
      U.txt(ctx, locked ? '？？？' : info.name, R.LIST.x + 46, ry + 32, 8.5, locked ? '#A8A296' : T.soft, 'left', 600, false);
      /* 战斗页只做预览：不登记行点击，整块用于滑动 */
    }
    ctx.restore();
    // 滚动条
    U.rect(ctx, R.LIST.x + R.LIST.w - 5, top + 4, 3, areaH - 8, 2, 'rgba(0,0,0,.08)', null, 0, { shadow: false });
    var th = Math.max(24, (visible / 100) * (areaH - 8));
    var sy = top + 4 + (SG.ui.scroll / Math.max(1, maxScroll)) * (areaH - 8 - th);
    U.rect(ctx, R.LIST.x + R.LIST.w - 5, sy, 3, th, 2, T.soft, null, 0, { shadow: false });

  }

  /* ============================================================
   * 合成区
   * ============================================================ */
  function drawMerge(ctx, s, t) {
    var U = SG.U, T = U.T, g = L.grid;
    U.panel(ctx, R.MERGE.x, R.MERGE.y, R.MERGE.w, R.MERGE.h, { title: '合成城堡', accent: T.accent });
    U.txt(ctx, '同级 → 升级 · 点击角标可卖出', R.MERGE.x + R.MERGE.w - 14, R.MERGE.y + 27, 10, T.soft, 'right', 700, false);

    var full = SG.gridFull();
    for (var i = 0; i < 9; i++) {
      var cx = g.x + (i % 3) * (g.cell + g.gap), cy = g.y + Math.floor(i / 3) * (g.cell + g.gap);
      U.rect(ctx, cx, cy, g.cell, g.cell, 13, s.grid[i] ? T.panel2 : T.slot, T.line, 1.8);
      if (!s.grid[i]) {
        ctx.save(); ctx.globalAlpha = .5;
        ctx.strokeStyle = T.faint; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx + g.cell / 2, cy + g.cell / 2, 15, 0, Math.PI * 2); ctx.stroke();
        U.txt(ctx, '+', cx + g.cell / 2, cy + g.cell / 2, 22, T.faint, 'center', 700, false);
        ctx.restore();
        SG.ui.reg('grid-empty', cx, cy, g.cell, g.cell, i);
      } else {
        art().slime(ctx, cx + g.cell / 2 - 2, cy + g.cell / 2 + 3, 29, s.grid[i].level, { t: t, seed: i, weaponScale: .78 });
        U.txt(ctx, 'Lv.' + s.grid[i].level, cx + 6, cy + 11, 9, T.soft, 'left', 700, false);
        if (s.selected === i) {
          ctx.save(); ctx.strokeStyle = T.accent2; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
          U.rr(ctx, cx + 2, cy + 2, g.cell - 4, g.cell - 4, 11); ctx.stroke(); ctx.restore();
        }
        SG.ui.reg('grid', cx, cy, g.cell, g.cell, i);
        // 出售角标（右下角，避开史莱姆与武器）
        var sellR = 11;
        var sxp = cx + g.cell - sellR - 4, syp = cy + g.cell - sellR - 4;
        ctx.beginPath(); ctx.arc(sxp, syp, sellR, 0, Math.PI * 2);
        ctx.fillStyle = T.white; ctx.fill();
        ctx.strokeStyle = T.gold; ctx.lineWidth = 1.6; ctx.stroke();
        U.txt(ctx, '卖', sxp, syp + 1, 9.5, T.style === 'soft' ? '#A8761F' : '#6B4A00', 'center', 800, false);
        SG.ui.reg('sell', sxp - sellR - 2, syp - sellR - 2, sellR * 2 + 4, sellR * 2 + 4, i);
      }
    }

    var cost = SG.buyCost();
    U.btn(ctx, 'buy', g.x, 434, 96, 46, '招募 ' + cost, { color: T.blue, disabled: s.coins < cost, size: 13 });
    U.btn(ctx, 'merge', g.x + 104, 434, 96, 46, full ? '一键合成' : '合 成', { color: full ? T.gold : T.accent, size: 14, textColor: full ? '#6B4A00' : '#fff' });
    U.btn(ctx, 'hero-ad', g.x + 208, 434, 96, 46, '广告·最高级', { color: T.purple, size: 11 });

    /* ---- 老虎机 ---- */
    var sx = g.x - 8, sy = 490, sw = 312, sh = 212;
    U.rect(ctx, sx, sy, sw, sh, 14, T.style === 'soft' ? '#FFF6E8' : T.field, T.line, 1.8);
    U.txt(ctx, 'BUFF 老虎机', sx + 12, sy + 16, 12, T.text, 'left', 800);
    U.txt(ctx, 'CD ' + Math.ceil(s.slot.cd) + 's · ' + SG.slotCost() + ' 币', sx + sw - 56, sy + 16, 10, T.soft, 'right', 700, false);

    var rw = 82, gap = 6, rsx = sx + 10;
    for (var r = 0; r < 3; r++) {
      var rx = rsx + r * (rw + gap), ry = sy + 28;
      U.rect(ctx, rx, ry, rw, 66, 9, T.style === 'soft' ? '#FFFDF7' : T.panel, T.line, 1.6);
      var idx2 = s.slot.reels[r];
      if (idx2 >= 0) {
        var bf = SG.BUFFS[idx2];
        U.orb(ctx, rx + rw / 2, ry + 25, 14, bf, null, 0);
        U.txt(ctx, bf.name, rx + rw / 2, ry + 52, 10, T.soft, 'center', 700, false);
      } else {
        U.txt(ctx, '?', rx + rw / 2, ry + 32, 22, T.faint, 'center', 800, false);
      }
    }
    // 摇杆
    var leverX = sx + sw - 24, pull = (s.leverDrag && s.leverDrag.pull) ? 20 : 0;
    var knobY = sy + 34 + pull;
    ctx.save();
    ctx.strokeStyle = T.style === 'soft' ? '#C9A98A' : T.ink;
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(leverX, sy + 26); ctx.lineTo(leverX, knobY); ctx.stroke();
    var knobCol = s.slot.cd > 0 ? T.faint : T.gold;
    ctx.beginPath(); ctx.arc(leverX, knobY + 8, 10, 0, Math.PI * 2);
    ctx.fillStyle = knobCol; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    SG.ui.reg('lever', leverX - 20, sy + 20, 40, 74);
    if (s.slot.cd > 0) U.txt(ctx, Math.ceil(s.slot.cd) + 's', leverX, knobY + 26, 9, T.soft, 'center', 700, false);

    var res = s.slot.result;
    if (res && s.slot.resultT > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(1, s.slot.resultT);
      U.txt(ctx, res.label + ' · ' + res.desc, sx + 12, sy + 106, 11, res.color, 'left', 800);
      ctx.restore();
    } else {
      U.txt(ctx, '拉摇杆抽 Buff · 越拉越贵', sx + 12, sy + 106, 10, T.soft, 'left', 700, false);
    }    U.btn(ctx, 'spin', sx + 10, sy + 118, 178, 36, '抽取 Buff', { color: T.accent, size: 13 });
    U.btn(ctx, 'spin-ad', sx + 194, sy + 118, 108, 36, '广告免CD', { color: T.purple, size: 11 });

    // 当前 Buff 一览（实心圆，单行排布，留出与按钮的间距）
    var by = sy + 186;
    if (s.buffs.length) {
      U.txt(ctx, 'Buff · 共 ' + s.buffs.length + ' 层', sx + 12, by, 9, T.soft, 'left', 700, false);
      var counts = {};
      s.buffs.forEach(function (b) { counts[b.id] = (counts[b.id] || 0) + 1; });
      var bxx = sx + 122;
      Object.keys(counts).forEach(function (id) {
        var bf2 = SG.buffById(id);
        U.orb(ctx, bxx, by - 3, 10, bf2, { stack: counts[id] }, 0);
        bxx += 27;
      });
    } else {
      U.txt(ctx, 'Buff', sx + 12, by, 9, T.soft, 'left', 700, false);
      U.txt(ctx, '—', sx + 122, by, 11, T.faint, 'left', 700, false);
    }
  }

  /* ============================================================
   * 战场
   * ============================================================ */
  function laneCozy(ctx, ly, t) {
    var U = SG.U;
    var g = ctx.createLinearGradient(0, ly, 0, ly + L.laneH);
    g.addColorStop(0, '#EEF7E6'); g.addColorStop(1, '#DCEECF');
    U.rr(ctx, R.BATTLE.x + 10, ly, R.BATTLE.w - 20, L.laneH - 6, 16);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(150,180,130,.35)'; ctx.lineWidth = 1.6; ctx.stroke();
    // 沙土小径
    ctx.save();
    ctx.beginPath();
    var roadEnd = SG.VW - 22, roadMid = (L.gateX + roadEnd) / 2;
    ctx.moveTo(L.gateX + 24, ly + 78);
    ctx.quadraticCurveTo(roadMid, ly + 66, roadEnd, ly + 78);
    ctx.lineTo(roadEnd, ly + 132);
    ctx.quadraticCurveTo(roadMid, ly + 120, L.gateX + 24, ly + 132);
    ctx.closePath();
    ctx.fillStyle = '#F3E6CE'; ctx.fill();
    ctx.strokeStyle = 'rgba(190,168,132,.35)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.clip();
    ctx.fillStyle = 'rgba(206,184,148,.55)';
    for (var k = 0; L.gateX + 60 + k * 44 < SG.VW - 30; k++) {
      ctx.beginPath(); ctx.ellipse(L.gateX + 60 + k * 44, ly + 92 + (k % 3) * 12, 3.4, 2, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // 草地装饰
    ctx.strokeStyle = '#9BCC84'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    [0.14, 0.42, 0.72].forEach(function (f) {
      var p = [R.BATTLE.x + R.BATTLE.w * f, ly + 152];
      for (var d = -1; d <= 1; d++) {
        ctx.beginPath(); ctx.moveTo(p[0] + d * 5, p[1]);
        ctx.quadraticCurveTo(p[0] + d * 9, p[1] - 9, p[0] + d * 13, p[1] - 14); ctx.stroke();
      }
    });
    spawnPit(ctx, ly, t);
  }

  function lanePixel(ctx, ly, t) {
    ctx.fillStyle = '#3E8A4E'; ctx.fillRect(R.BATTLE.x + 10, ly, R.BATTLE.w - 20, L.laneH - 6);
    ctx.fillStyle = '#4C9C5C';
    for (var q = 0; q < 20; q++) ctx.fillRect(R.BATTLE.x + 14 + q * 34, ly + ((q % 2) * 14), 30, 20);
    // 石板路
    var roadW = R.BATTLE.w - 34;
    ctx.fillStyle = '#8A7A5F'; ctx.fillRect(L.gateX + 22, ly + 58, roadW, 58);
    ctx.fillStyle = '#9C8B6D';
    for (var p = 0; p * 64 < roadW; p++) ctx.fillRect(L.gateX + 28 + p * 64, ly + 62, 56, 22);
    ctx.fillStyle = 'rgba(0,0,0,.14)';
    for (var p2 = 0; p2 * 64 < roadW; p2++) ctx.fillRect(L.gateX + 28 + p2 * 64, ly + 84, 56, 30);
    spawnPit(ctx, ly, t);
  }

  function laneVoxel(ctx, ly, t) {
    var x = R.BATTLE.x + 10, w = R.BATTLE.w - 20;
    var B = 41;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, ly, w, L.laneH - 6); ctx.clip();
    // 草方块地面
    for (var row = 0; row < 4; row++) {
      for (var c = 0; c * B < w; c++) {
        var bx = x + c * B, by = ly + row * B;
        var seed = (c * 7 + row * 13) % 5;
        if (row === 0) {
          ctx.fillStyle = seed < 2 ? '#8B6244' : '#7E583D';
          ctx.fillRect(bx + 1, by + 13, B - 2, B - 14);
          ctx.fillStyle = '#5A9438';
          ctx.fillRect(bx + 1, by + 2, B - 2, 13);
          ctx.fillStyle = '#6FAE45';
          ctx.fillRect(bx + 1, by + 2, B - 2, 6);
          ctx.fillStyle = '#4A7C2D';
          ctx.fillRect(bx + 1, by + 12, B - 2, 3);
          // 草叶
          ctx.fillStyle = '#7FC152';
          for (var bl = 0; bl < 3; bl++) ctx.fillRect(bx + 7 + bl * 11, by - 3, 3, 5);
        } else {
          ctx.fillStyle = seed < 2 ? '#8B6244' : '#7E583D';
          ctx.fillRect(bx + 1, by, B - 2, B - 1);
          ctx.fillStyle = 'rgba(0,0,0,.08)';
          ctx.fillRect(bx + 5 + seed * 4, by + 6 + seed * 5, 7, 5);
          ctx.fillStyle = 'rgba(255,255,255,.07)';
          ctx.fillRect(bx + 22, by + 20, 9, 6);
        }
      }
    }
    // 石径
    var py = ly + 62, ph = 56;
    for (var s = 0; s * B < w; s++) {
      var sx2 = x + s * B;
      var v = (s * 11) % 4;
      ctx.fillStyle = v === 0 ? '#9A9A9A' : (v === 1 ? '#8B8B8B' : '#7F7F7F');
      ctx.fillRect(sx2 + 1, py, B - 2, ph);
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.fillRect(sx2 + 1, py, B - 2, 3);
      ctx.fillStyle = 'rgba(0,0,0,.14)';
      ctx.fillRect(sx2 + 1, py + ph - 4, B - 2, 4);
      ctx.fillStyle = 'rgba(0,0,0,.10)';
      ctx.fillRect(sx2 + 4 + (v * 6), py + 8, 10, 6);
    }
    // 小花
    [[x + 62, ly + 44], [x + 330, ly + 46], [x + 580, ly + 44]].forEach(function (p, i) {
      ctx.fillStyle = '#3E7A28'; ctx.fillRect(p[0], p[1], 2, 9);
      ctx.fillStyle = i % 2 ? '#E05A4A' : '#F2C14E';
      ctx.fillRect(p[0] - 2, p[1] - 3, 6, 4);
    });
    ctx.restore();
    spawnPit(ctx, ly, t);
  }

  /* 右侧敌人洞口：让空地有归属，也让"敌人从右边来"一眼看懂 */
  function spawnPit(ctx, ly, t) {
    if (!SG.U) return;
    var T = SG.U.T, id = T.id;
    var right = R.BATTLE.x + R.BATTLE.w - 12;
    var gx = right - 26, gy = ly + L.laneH / 2 - 4;
    ctx.save();
    if (id === 'voxel') {
      // 黑曜石拱门：8px 方块拼出来，内部是深不见底的洞
      var B2 = 8, ox = gx - 16, oy = gy - 34;
      for (var r2 = 0; r2 < 7; r2++) {
        for (var c2 = 0; c2 < 5; c2++) {
          var solid = r2 === 0 || c2 === 0 || c2 === 4 || (r2 < 3 && (c2 === 1 || c2 === 3));
          if (!solid) continue;
          ctx.fillStyle = ((c2 * 3 + r2 * 5) % 4 === 0) ? '#3A2F46' : '#2A2231';
          ctx.fillRect(ox + c2 * B2, oy + r2 * B2, B2, B2);
        }
      }
      // 洞口深空 + 紫色微光
      ctx.fillStyle = '#120E18'; ctx.fillRect(ox + B2, oy + B2, B2 * 3, B2 * 6);
      ctx.fillStyle = 'rgba(150,96,224,.20)'; ctx.fillRect(ox + B2, oy + B2, B2 * 3, 6);
      ctx.fillStyle = 'rgba(150,96,224,.34)'; ctx.fillRect(ox + B2, oy + B2 + 6, B2 * 3, 3);
      // 门口两块碎石
      ctx.fillStyle = '#6E6E74';
      ctx.fillRect(ox - 5, oy + B2 * 6, 6, 6);
      ctx.fillStyle = '#585860';
      ctx.fillRect(ox + B2 * 5 - 1, oy + B2 * 6, 5, 5);
    } else if (id === 'pixel') {
      ctx.fillStyle = '#1E1E24';
      ctx.fillRect(gx - 16, gy - 24, 32, 46);
      ctx.fillRect(gx - 22, gy - 30, 44, 8);
      ctx.fillStyle = '#0B0B10'; ctx.fillRect(gx - 9, gy - 16, 18, 36);
      ctx.fillStyle = '#4B3A6A'; ctx.fillRect(gx - 16, gy - 24, 32, 3);
    } else {
      // 治愈：一丛灌木 + 圆润洞口
      ctx.beginPath(); ctx.arc(gx - 14, gy - 16, 17, 0, Math.PI * 2); ctx.fillStyle = '#8FCB86'; ctx.fill();
      ctx.beginPath(); ctx.arc(gx + 12, gy - 12, 14, 0, Math.PI * 2); ctx.fillStyle = '#7CBE76'; ctx.fill();
      ctx.beginPath(); ctx.arc(gx - 14, gy - 16, 17, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(90,140,90,.45)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(gx + 12, gy - 12, 14, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(90,140,90,.45)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx - 22, gy + 18);
      ctx.quadraticCurveTo(gx - 22, gy - 12, gx, gy - 13);
      ctx.quadraticCurveTo(gx + 22, gy - 12, gx + 22, gy + 18);
      ctx.closePath();
      ctx.fillStyle = '#5E7C5A'; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(gx - 14, gy + 18);
      ctx.quadraticCurveTo(gx - 14, gy - 4, gx, gy - 5);
      ctx.quadraticCurveTo(gx + 14, gy - 4, gx + 14, gy + 18);
      ctx.closePath();
      ctx.fillStyle = '#3C5440'; ctx.fill();
    }
    ctx.restore();
  }

  function drawGate(ctx, ly, t) {
    var U = SG.U, T = U.T, x = R.BATTLE.x;
    if (T.style === 'soft') {
      ctx.save();
      ctx.fillStyle = 'rgba(150,130,105,.18)';
      ctx.beginPath(); ctx.ellipse(x + 44, ly + 150, 40, 9, 0, 0, Math.PI * 2); ctx.fill();
      U.rr(ctx, x + 14, ly + 32, 60, 110, 13); ctx.fillStyle = '#F7EBD8'; ctx.fill();
      ctx.strokeStyle = 'rgba(170,148,120,.5)'; ctx.lineWidth = 2; ctx.stroke();
      U.rr(ctx, x + 4, ly + 18, 80, 24, 9); ctx.fillStyle = '#E9D6BA'; ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 30, ly + 142); ctx.lineTo(x + 30, ly + 88);
      ctx.quadraticCurveTo(x + 44, ly + 70, x + 58, ly + 88);
      ctx.lineTo(x + 58, ly + 142); ctx.closePath();
      ctx.fillStyle = '#C9A07A'; ctx.fill();
      ctx.strokeStyle = 'rgba(140,110,80,.45)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = '#B98A5E'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x + 44, ly + 16); ctx.lineTo(x + 44, ly - 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 44, ly - 12); ctx.lineTo(x + 68, ly - 2); ctx.lineTo(x + 44, ly + 6);
      ctx.closePath(); ctx.fillStyle = '#EE9E80'; ctx.fill();
      ctx.restore();
    } else if (T.style === 'hard') {
      ctx.save();
      ctx.fillStyle = 'rgba(42,32,56,.22)'; ctx.fillRect(x + 18, ly + 140, 54, 6);
      ctx.fillStyle = '#2A2038'; ctx.fillRect(x + 12, ly + 28, 66, 116);
      ctx.fillStyle = '#B9A07A'; ctx.fillRect(x + 16, ly + 32, 58, 108);
      ctx.fillStyle = '#2A2038'; ctx.fillRect(x + 2, ly + 14, 88, 20);
      ctx.fillStyle = '#D9C39A'; ctx.fillRect(x + 6, ly + 18, 80, 12);
      ctx.fillStyle = '#6B4A2F'; ctx.fillRect(x + 30, ly + 84, 34, 56);
      ctx.fillStyle = '#E0574A'; ctx.fillRect(x + 42, ly - 14, 6, 24);
      ctx.fillStyle = '#F5C542'; ctx.fillRect(x + 48, ly - 14, 20, 10);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = 'rgba(30,30,30,.18)'; ctx.fillRect(x + 18, ly + 144, 56, 6);
      // 石砖塔
      for (var r = 0; r < 4; r++) {
        for (var c = 0; c < 3; c++) {
          var bx = x + 12 + c * 22 + (r % 2) * 4, by = ly + 40 + r * 26;
          ctx.fillStyle = '#BDBDBD'; ctx.fillRect(bx, by, 22, 26);
          ctx.fillStyle = 'rgba(255,255,255,.34)'; ctx.fillRect(bx, by, 22, 4);
          ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(bx, by + 22, 22, 4);
        }
      }
      ctx.fillStyle = '#8B6244'; ctx.fillRect(x + 32, ly + 94, 34, 46);
      ctx.fillStyle = '#6B4A2F'; ctx.fillRect(x + 48, ly + 94, 4, 46);
      ctx.fillStyle = '#5A9438'; ctx.fillRect(x + 6, ly + 28, 84, 12);
      ctx.fillStyle = '#6FAE45'; ctx.fillRect(x + 6, ly + 28, 84, 4);
      ctx.fillStyle = '#C0553F'; ctx.fillRect(x + 42, ly - 12, 6, 32);
      ctx.fillStyle = '#F2C14E'; ctx.fillRect(x + 48, ly - 12, 22, 10);
      ctx.restore();
    }
  }

  function drawBattle(ctx, s, t) {
    var U = SG.U, T = U.T, x = R.BATTLE.x, w = R.BATTLE.w;
    U.panel(ctx, x, R.BATTLE.y, w, R.BATTLE.h, {});
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 3, R.BATTLE.y + 3, w - 6, R.BATTLE.h - 6); ctx.clip();

    // 城堡血条 + Buff 概要
    U.rect(ctx, x + 14, R.BATTLE.y + 10, 380, 40, 11, T.field, T.line, 1.6, { shadow: false });
    U.txt(ctx, '城堡', x + 26, R.BATTLE.y + 30, 12, T.text, 'left', 800);
    U.hp(ctx, x + 68, R.BATTLE.y + 19, 240, 22, s.baseHP / s.maxBaseHP, SG.FMT(Math.ceil(s.baseHP)) + ' / ' + SG.FMT(s.maxBaseHP));
    /* Buff 卡贴右：血条靠左、Buff 靠右，中间留白随屏幕变宽，不挤在一起 */
    var buffX = Math.max(x + 402, SG.VW - 300);
    U.rect(ctx, buffX, R.BATTLE.y + 10, 288, 40, 11, T.field, T.line, 1.6, { shadow: false });
    U.txt(ctx, 'Buff', buffX + 12, R.BATTLE.y + 30, 11, T.soft, 'left', 700, false);
    var seen = {};
    var bx0 = buffX + 46;
    s.buffs.slice(-7).forEach(function (b) {
      if (seen[b.id]) return; seen[b.id] = 1;
      U.orb(ctx, bx0, R.BATTLE.y + 30, 9, SG.buffById(b.id), null, 0);
      bx0 += 22;
    });
    if (!s.buffs.length) U.txt(ctx, s.buffText, buffX + 46, R.BATTLE.y + 30, 10, T.text, 'left', 600, false);
    SG.ui.reg('buff-detail', buffX, R.BATTLE.y + 10, 288, 40);

    for (var lane = 0; lane < 3; lane++) {
      var ly = L.laneTop[lane];
      if (T.style === 'hard') lanePixel(ctx, ly, t);
      else if (T.style === 'bevel') laneVoxel(ctx, ly, t);
      else laneCozy(ctx, ly, t);
      drawGate(ctx, ly, t);

      var bx = L.slimeX, by = ly + 84;
      var b = s.battle[lane];
      if (!b) {
        ctx.save();
        ctx.globalAlpha = .5; ctx.setLineDash([6, 6]); ctx.strokeStyle = T.accent2; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(bx, by + 34, 38, 11, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        U.rect(ctx, bx - 48, by - 28, 96, 26, 13, 'rgba(255,255,255,.8)', T.accent2, 1.4, { shadow: false });
        U.txt(ctx, '拖我上场', bx, by - 15, 11, T.accent2, 'center', 700, false);
        SG.ui.reg('battle-empty', bx - 44, ly + 34, 88, 104, lane);
      } else {
        ctx.save();
        if (b.hurt > 0) ctx.globalAlpha = .8;
        art().slime(ctx, bx, by, 33, b.level, { t: t, seed: lane + 3, dir: 1 });
        ctx.restore();
        U.hp(ctx, bx - 38, ly + 20, 76, 11, b.hpShow, null);
        U.txt(ctx, 'Lv.' + b.level, bx, ly + 142, 10, T.text, 'center', 700, false);
        SG.ui.reg('battle-slime', bx - 44, ly + 34, 88, 104, lane);
      }

      // 敌人
      s.enemies.forEach(function (e) {
        if (e.lane !== lane || e.x < x - 50 || e.x > SG.VW + 20) return;
        var r = e.boss ? 47 : (e.gold ? 23 : (e.type.rarity === 3 ? 37 : 28));
        if (e.boss) {
          // BOSS 光环
          var bg2 = ctx.createRadialGradient(e.x, ly + 84, 6, e.x, ly + 84, r * 1.7);
          bg2.addColorStop(0, 'rgba(217,83,79,.32)'); bg2.addColorStop(1, 'rgba(217,83,79,0)');
          ctx.fillStyle = bg2; ctx.beginPath(); ctx.arc(e.x, ly + 84, r * 1.7, 0, Math.PI * 2); ctx.fill();
        } else if (e.gold) {
          ctx.save(); ctx.globalAlpha = .5;
          ctx.beginPath(); ctx.arc(e.x, ly + 84, r * 1.3, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(242,193,78,.55)'; ctx.fill(); ctx.restore();
        }
        art().goblin(ctx, e.x, ly + 84, r, e, t);
        if (e.boss) {
          U.txt(ctx, 'BOSS · ' + e.type.name, e.x, ly + 22, 10, '#C0392B', 'center', 800, false);
          U.hp(ctx, e.x - 48, ly + 28, 96, 9, e.hpShow, null, '#D9534F');
        } else if (e.hp < e.maxHp) {
          U.hp(ctx, e.x - 24, ly + 22, 48, 7, e.hpShow, null, e.gold ? '#E3B85E' : '#7CBF79');
        }
        // 元素标记：实心圆 + 单字（最多 3 个，横向排开）
        if (e.fx && e.fx.length) {
          var fxArr = e.fx.slice(-3);
          var total2 = fxArr.length;
          var startX = e.x - (total2 - 1) * 11;
          fxArr.forEach(function (fx, fi) {
            var bf = SG.buffById(fx.id);
            var byy = ly + 84 + r * .95 + 16;
            U.orb(ctx, startX + fi * 22, byy, 9, bf, fx, fx.time);
          });
        }
      });
    }

    // 弹道
    s.projectiles.forEach(function (p) {
      ctx.save();
      ctx.beginPath(); ctx.arc(p.x, p.y, p.crit ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = p.color; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.arc(p.x - 1.5, p.y - 1.5, p.crit ? 2.4 : 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    s.particles.forEach(function (q) {
      ctx.save(); ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.fillStyle = q.color;
      if (T.style === 'hard' || T.style === 'bevel') ctx.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2);
      else { ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    });
    s.floats.forEach(function (f) {
      ctx.save(); ctx.globalAlpha = Math.min(1, f.life / .42);
      if (f.orb) {
        U.orb(ctx, f.x, f.y, 13, f.orb, null, 0);
      } else {
        U.txt(ctx, f.text, f.x, f.y, f.size, f.color, 'center', 800);
      }
      ctx.restore();
    });

    // 连击条
    if (s.combo >= 3) {
      var cw = 148, cx2 = x + w - cw - 14, cy2 = R.BATTLE.y + R.BATTLE.h - 42;
      ctx.save();
      ctx.globalAlpha = Math.min(1, s.comboT / .6);
      U.rect(ctx, cx2, cy2, cw, 30, 15, 'rgba(255,255,255,.86)', T.line, 1.4, { shadow: false });
      U.txt(ctx, '连击 ×' + s.combo, cx2 + 12, cy2 + 15, 13, '#E8743B', 'left', 800);
      U.progress(ctx, cx2 + 78, cy2 + 12, 58, 6, s.comboT / 3, '#E8743B');
      ctx.restore();
    }

    ctx.restore();

    // 拖拽跟随
    if (s.drag && s.drag.active) {
      ctx.save(); ctx.globalAlpha = .92;
      art().slime(ctx, s.drag.x, s.drag.y, 30, s.drag.level, { t: t });
      ctx.restore();
    }
  }

  /* ============================================================
   * 浮层
   * ============================================================ */
  function drawOverlays(ctx, s, t) {
    var U = SG.U, T = U.T;
    if (s.toastT > 0 && s.toast) {
      ctx.save(); ctx.globalAlpha = Math.min(1, s.toastT);
      var tw = Math.max(220, s.toast.msg.length * 15 + 44);
      U.rect(ctx, 640 - tw / 2, 668, tw, 34, 14, T.panel, T.line, 1.6);
      U.txt(ctx, s.toast.msg, 640, 685, 13, s.toast.color === '#fff' ? T.text : s.toast.color, 'center', 700, false);
      ctx.restore();
    }
    if (s.bannerT > 0 && s.banner) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, s.bannerT * 1.4);
      var bw = Math.min(360, Math.max(240, s.banner.title.length * 20 + 70));
      var bxx2 = 640, byy2 = 664, bh2 = 40;
      var tc = SG.shade(s.banner.color, -70);
      U.rect(ctx, bxx2 - bw / 2, byy2, bw, bh2, 14, T.panel, s.banner.color, 2.2, { shadow: false });
      var btw = Math.min(360, Math.max(150, s.banner.title.length * 17 + 26));
      U.rect(ctx, bxx2 - btw / 2, byy2, btw, bh2, 12, T.panel, s.banner.color, 2.2, { shadow: false });
      U.txt(ctx, s.banner.title, bxx2, byy2 + 17, 14, tc, 'center', 800);
      U.txt(ctx, s.banner.sub, bxx2, byy2 + 32, 9, T.soft, 'center', 600, false);
      ctx.restore();
    }
    if (s.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (s.flash * .35) + ')'; ctx.fillRect(-(SG.ui.cx || 0), 0, SG.VW, 720); }
  }

  /* ============================================================
   * 激励视频演示层（最顶层，永远盖在所有面板/弹窗之上）
   * 之前它画在 drawOverlays 里，会被 stylePicker / 结算 / 失败面板盖住，
   * 而点击又被 demoAd 分支拦死 → 点不到关闭、也退不出画风墙（死锁）。
   * 现在由 main.js 在主循环最后调用，并自带全屏点击兜底：
   * 点任何空白处 = 关闭（不给奖励），绝不会卡住。
   * ============================================================ */
  SG.drawAdLayer = function (ctx) {
    var ad = SG.ui.demoAd;
    if (!ad) return;
    var U = SG.U, T = U.T, VW = SG.VW;
    var t = performance.now() / 1000;
    var dur = ad.dur || 4;
    var prog = Math.min(1, ad.t / dur);
    var done = prog >= 1;
    var cx = VW / 2;

    ctx.save();
    SG.ui.regOX = 0;
    /* 遮罩：直接按画布像素铺满整张屏（含 4:3 平板上下多出来的背景条、宽屏两侧），
       这样任何尺寸下都不会漏边。画完立刻恢复变换。 */
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(16,12,10,.9)';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();

    var pw = Math.min(620, VW - 64), ph = 380;
    var px = Math.round(cx - pw / 2), py = Math.round((720 - ph) / 2);

    /* 全屏兜底：任何位置都能关（先注册，优先级低于下面的按钮） */
    SG.ui.reg('demo-block', 0, 0, VW, 720);

    /* 卡片 */
    U.panel(ctx, px, py, pw, ph, {});
    U.txt(ctx, '激励视频 · 演示位', cx, py + 44, 23, T.text, 'center', 800);
    U.txt(ctx, '上架后会换成平台的激励视频，这里是 ' + dur + ' 秒模拟', cx, py + 74, 12, T.soft, 'center', 600, false);

    /* 右上角 × */
    var clx = px + pw - 40, cly = py + 14;
    U.rect(ctx, clx - 15, cly - 15, 30, 30, 15, 'rgba(0,0,0,.16)', T.line, 1.2, { shadow: false });
    U.txt(ctx, '✕', clx, cly + 1, 15, T.soft, 'center', 700, false);
    SG.ui.reg('demo-close', clx - 22, cly - 22, 44, 44);

    /* 一排史莱姆 */
    for (var i = 0; i < 6; i++) {
      art().slime(ctx, cx - 230 + i * 92, py + 142 + Math.sin(t * 3 + i) * 9, 24, (i * 13 + 3) % 100 + 1, { t: t, seed: i });
    }

    /* 进度 */
    U.progress(ctx, px + 60, py + 200, pw - 120, 14, prog, T.accent);
    var hint = ad.hintAt && (t - ad.hintAt < 1.5);
    U.txt(ctx,
      hint ? '还差 ' + Math.max(0, Math.ceil(dur - ad.t)) + ' 秒，看完才能领奖励'
        : (done ? '奖励已就绪' : '观看进度 ' + Math.round(prog * 100) + '% · 还需 ' + Math.ceil(dur - ad.t) + ' 秒'),
      cx, py + 232, 13, hint ? T.bad : (done ? T.accent : T.soft), 'center', hint ? 800 : 600, false);

    /* 主按钮：看满 4 秒才能领；没看完点它只提示，不会关掉（想走点空白/×） */
    var bw = 240, bh = 46, bx = Math.round(cx - bw / 2), by = py + 262;
    U.btn(ctx, 'demo-claim', bx, by, bw, bh, done ? '领取奖励' : '观看中… ' + Math.round(prog * 100) + '%',
      { size: 15, disabled: !done, color: T.accent });

    /* 底部：随时可走 */
    U.txt(ctx, done ? '不想要奖励？点任意空白处关闭' : '不想等了？点任意空白处关闭（不发奖励）',
      cx, py + ph - 30, 11, T.soft, 'center', 600, false);

    ctx.restore();
  };

  /* ============================================================
   * 主渲染
   * ============================================================ */
  /* ============================================================
   * 全局后处理：按画风加暗角 / 移轴雾 / 胶片颗粒
   * （哥特=暗角、HD-2D & 微缩景=移轴浅景深、橡皮管=胶片颗粒）
   * ============================================================ */
  SG.postFx = function (ctx) {
    if (!SG.state) return;
    var sd = SG.styleById ? SG.styleById(SG.state.style) : null;
    var deco = (sd && sd.art) || {};
    var T = (SG.U && SG.U.T) || SG.THEME.cozy;
    if (deco.vignette) {
      var vg = ctx.createRadialGradient(SG.VW / 2, 360, 230, SG.VW / 2, 360, 780);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(8,6,10,' + (0.58 * deco.vignette) + ')');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, SG.VW, 720);
    }
    if (deco.tilt) {
      var tg = ctx.createLinearGradient(0, 0, 0, 720);
      tg.addColorStop(0, hexA(T.bg2, .5 * deco.tilt));
      tg.addColorStop(.22, hexA(T.bg2, 0));
      tg.addColorStop(.76, hexA(T.bg2, 0));
      tg.addColorStop(1, hexA(T.bg2, .46 * deco.tilt));
      ctx.fillStyle = tg; ctx.fillRect(0, 0, SG.VW, 720);
    }
    if (deco.grain > .15) {
      ctx.save(); ctx.globalAlpha = .045;
      var sh = (performance.now() * .03) | 0;
      for (var i = 0; i < 140; i++) {
        ctx.fillStyle = i % 2 ? '#FFFFFF' : '#000000';
        ctx.fillRect((i * 97 + sh) % SG.VW, (i * 53 + (sh >> 2)) % 720, 1.6, 1.6);
      }
      ctx.restore();
    }
  };

  /* 首页 / 弹窗 / 浮层仍以 1280 为设计宽度，整体平移居中到动态宽度上。
     战斗 HUD 不走这里 —— 它用 SG.VW 贴右、用 SG.relayout() 动态排布。 */
  function centerUI(ctx, fn) {
    if (SG.SCREENS && SG.SCREENS.sync) SG.SCREENS.sync();
    var ox = SG.ui.cx || 0;
    ctx.save();
    ctx.translate(ox, 0);
    SG.ui.regOX = ox;
    fn();
    SG.ui.regOX = 0;
    ctx.restore();
  }

  SG.render = function (ctx) {
    var s = SG.state, t = performance.now() / 1000;
    /* UI 套件只在画风真的变了才重建：原来每帧新建 40+ 个闭包，手机上纯浪费 */
    if (!SG._uiCache || SG._uiCacheStyle !== s.style) {
      SG._uiCache = SG.makeUI(s.style);
      SG._uiCacheStyle = s.style;
    }
    SG.U = SG._uiCache;
    SG.ui.regions = [];
    SG.ui.cx = (SG.VW - 1280) / 2;
    SG.ui.regOX = 0;
    if (SG.relayout) SG.relayout();
    if (SG.MODE !== 'narrow') ctx.clearRect(0, 0, SG.VW, 720);
    ctx.save();

    if (s.home) {
      SG.drawBg(ctx, t);
      centerUI(ctx, function () { SG.SCREENS.home(ctx, s, t); });
      centerUI(ctx, function () { drawOverlays(ctx, s, t); });
      if (s.screen) centerUI(ctx, function () { SG.SCREENS.panel(ctx, s, t); });
      if (!s.stylePicked || SG.ui.stylePick) centerUI(ctx, function () { SG.SCREENS.stylePicker(ctx, s, t); });
      if (s.offline) centerUI(ctx, function () { SG.SCREENS.offlineModal(ctx, s, t); });
      ctx.restore();
      return;
    }

    ctx.save();
    if (s.shake > 0) ctx.translate((Math.random() - .5) * s.shake, (Math.random() - .5) * s.shake);
    SG.drawBg(ctx, t);
    drawTop(ctx, s, t);
    drawHeroList(ctx, s, t);
    drawMerge(ctx, s, t);
    drawBattle(ctx, s, t);
    ctx.restore();

    centerUI(ctx, function () { drawOverlays(ctx, s, t); });
    if (s.paused && !s.gameOver && !s.stageClear) centerUI(ctx, function () { SG.SCREENS.pauseModal(ctx, s, t); });
    if (s.gameOver) centerUI(ctx, function () { SG.SCREENS.gameOver(ctx, s, t); });
    if (s.screen) centerUI(ctx, function () { SG.SCREENS.panel(ctx, s, t); });
    if (s.stageClear) centerUI(ctx, function () { SG.SCREENS.stageClear(ctx, s.stageClear, t); });
    if (!s.stylePicked || SG.ui.stylePick) centerUI(ctx, function () { SG.SCREENS.stylePicker(ctx, s, t); });
    ctx.restore();
  };

  /* 幂等：已经在播就不再重置，避免连点把进度刷回 0 */
  SG.ui.showDemoAd = function (cb) {
    if (SG.ui.demoAd) return;
    SG.ui.demoAd = { t: 0, cb: cb, dur: 4 };
  };
})(typeof window !== 'undefined' ? window : globalThis);
