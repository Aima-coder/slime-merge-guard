/* ============================================================
 * 三画风角色美术（V4）
 * 同一套「造型参数」→ 三种渲染后端：
 *   soft  : 治愈温馨（矢量果冻，柔光、奶油色、低饱和）
 *   pixel : 像素复古（真横条像素剪影 + 硬边描边）
 *   voxel : 方块世界（Minecraft 同款方块 + 三面明暗 + 草方块地面）
 * 每只史莱姆 = 颜色 × 体型 × 眼睛 × 嘴 × 头饰 × 衣服 × 武器 × 图案
 * ============================================================ */
(function (global) {
  'use strict';
  var SG = global.SG = global.SG || {};
  var MAT = SG.MAT;

  /* ---------------- 工具 ---------------- */
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    if (r < 0.6) { ctx.rect(x, y, w, h); return; }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function poly(ctx, pts, close) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (close !== false) ctx.closePath();
  }
  function grayify(hex) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var v = Math.round(r * .32 + g * .5 + b * .18);
    v = Math.round(v * .55 + 150 * .45);
    return '#' + ((1 << 24) + (v << 16) + (v << 8) + v).toString(16).slice(1);
  }
  function lighten(hex, p) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.round(r + (255 - r) * p); g = Math.round(g + (255 - g) * p); b = Math.round(b + (255 - b) * p);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function darken(hex, p) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.round(r * (1 - p)); g = Math.round(g * (1 - p)); b = Math.round(b * (1 - p));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function soften(hex, amt) {
    if (!amt) return hex;
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var l = r * .30 + g * .59 + b * .11;
    r = r + (l - r) * amt * .82; g = g + (l - g) * amt * .82; b = b + (l - b) * amt * .82;
    r = r + (248 - r) * amt * .32; g = g + (244 - g) * amt * .32; b = b + (236 - b) * amt * .32;
    return '#' + ((1 << 24) + ((r | 0) << 16) + ((g | 0) << 8) + (b | 0)).toString(16).slice(1);
  }
  /* 饱和度调整：amt<0 去饱和，>0 加饱和（保持亮度） */
  function saturate(hex, amt) {
    if (!amt || !hex || hex.charAt(0) !== '#') return hex;
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var l = r * .299 + g * .587 + b * .114;
    r = l + (r - l) * (1 + amt); g = l + (g - l) * (1 + amt); b = l + (b - l) * (1 + amt);
    r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
    return '#' + ((1 << 24) + ((r | 0) << 16) + ((g | 0) << 8) + (b | 0)).toString(16).slice(1);
  }
  function rgbaOf(hex, a) {
    if (!hex || hex.charAt(0) !== '#') return hex;
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  /* 稳定伪随机：同一角色同一参数每帧一致，不闪烁 */
  function jitter(seed, i) {
    var v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    return v - Math.floor(v);
  }

  SG.artUtil = { rr: rr, poly: poly, lighten: lighten, darken: darken, grayify: grayify, soften: soften, saturate: saturate };

  /* ============================================================
   * 武器：在 100 单位设计空间里绘制，握把在原点，向上延伸
   * mode: soft | flat（像素/方块用扁平 + 粗边）
   * ============================================================ */
  function drawWeapon(ctx, cls, matId, L, mode) {
    var m = MAT[matId] || MAT.iron;
    var soft = mode === 'soft';
    ctx.save();
    ctx.scale(L / 100, L / 100);
    var sw = mode === 'pixel' ? 9 : (mode === 'voxel' ? 8 : 4);

    function body(fillCol) {
      ctx.fillStyle = fillCol || m.mid;
      ctx.fill();
      ctx.strokeStyle = m.edge;
      ctx.lineWidth = mode === 'soft' ? 3.2 : sw;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    function shine(pts) {
      if (mode === 'pixel') return;
      poly(ctx, pts); ctx.fillStyle = 'rgba(255,255,255,.30)'; ctx.fill();
    }
    function shaft(len, w) {
      rr(ctx, -w / 2, -len, w, len + 6, w / 2);
      body(m.mid);
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ctx.fillRect(-w / 2 + 1.5, -len, Math.max(1.5, w * .28), len);
    }

    switch (cls) {
      case 'club': {
        shaft(62, 12);
        // 头部
        ctx.beginPath();
        ctx.moveTo(-16, -58);
        ctx.bezierCurveTo(-24, -74, -20, -100, 0, -100);
        ctx.bezierCurveTo(20, -100, 24, -74, 16, -58);
        ctx.closePath();
        body(m.mid);
        ctx.beginPath(); ctx.ellipse(-5, -86, 6, 9, -.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
        // 钉子
        ctx.fillStyle = m.edge;
        [-72, -60].forEach(function (yy) { ctx.fillRect(-15, yy, 4, 4); ctx.fillRect(11, yy, 4, 4); });
        break;
      }
      case 'blade': case 'dagger': {
        var bl = cls === 'dagger' ? 62 : 96;
        // 刃（主色用中间调，避免近白糊成纸片）
        poly(ctx, [[-8, -26], [8, -26], [6, -bl + 6], [0, -bl - 6], [-6, -bl + 6]]);
        body(m.mid);
        // 刃口高光
        poly(ctx, [[-6, -32], [-1, -32], [-1, -bl + 8], [-4, -bl + 6]]);
        ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.fill();
        // 血槽
        ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(1.5, -34); ctx.lineTo(1.5, -bl + 10); ctx.stroke();
        // 护手
        rr(ctx, -21, -30, 42, 9, 3); body(m.lo);
        // 握把
        rr(ctx, -5, -22, 10, 26, 4); body(darken(m.lo, .18));
        // 宝石
        ctx.beginPath(); ctx.arc(0, -26, 4, 0, Math.PI * 2);
        ctx.fillStyle = m.hi; ctx.fill();
        break;
      }
      case 'axe': {
        shaft(96, 11);
        // 右侧大斧刃
        ctx.beginPath();
        ctx.moveTo(3, -94);
        ctx.bezierCurveTo(34, -102, 52, -86, 47, -60);
        ctx.bezierCurveTo(30, -64, 10, -70, 3, -62);
        ctx.closePath();
        body(m.mid);
        ctx.beginPath();
        ctx.moveTo(6, -90);
        ctx.bezierCurveTo(34, -96, 47, -84, 43, -64);
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.stroke();
        // 左侧小刃
        ctx.beginPath();
        ctx.moveTo(-3, -92);
        ctx.bezierCurveTo(-24, -96, -32, -80, -26, -64);
        ctx.bezierCurveTo(-16, -68, -6, -70, -3, -64);
        ctx.closePath();
        body(m.lo);
        break;
      }
      case 'spear': {
        shaft(112, 8);
        poly(ctx, [[-11, -100], [11, -100], [0, -130]]);
        body(m.mid);
        poly(ctx, [[-4, -102], [1, -102], [0, -126]]);
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
        ctx.fillStyle = m.lo; ctx.fillRect(-13, -101, 26, 6);
        break;
      }
      case 'bow': {
        ctx.beginPath();
        ctx.moveTo(2, -8);
        ctx.quadraticCurveTo(46, -54, 2, -100);
        ctx.lineWidth = mode === 'soft' ? 7 : 10;
        ctx.strokeStyle = m.mid; ctx.lineCap = 'round'; ctx.stroke();
        if (mode !== 'soft') { ctx.strokeStyle = m.edge; ctx.lineWidth = 3; ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(2, -10); ctx.lineTo(2, -98);
        ctx.strokeStyle = 'rgba(250,250,240,.9)'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = m.lo; ctx.fillRect(-4, -56, 12, 16);
        break;
      }
      case 'staff': {
        shaft(100, 9);
        ctx.beginPath(); ctx.arc(0, -104, 15, 0, Math.PI * 2);
        body(m.hi);
        ctx.beginPath(); ctx.arc(-4, -108, 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
        // 环绕小环
        ctx.strokeStyle = m.mid; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, -104, 22, -.9, .9); ctx.stroke();
        break;
      }
      case 'wand': {
        shaft(56, 8);
        // 星
        ctx.beginPath();
        for (var i = 0; i < 10; i++) {
          var a = -Math.PI / 2 + i * Math.PI / 5;
          var rad = i % 2 ? 9 : 21;
          var px = Math.cos(a) * rad, py = -78 + Math.sin(a) * rad;
          if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        }
        ctx.closePath();
        body(m.hi);
        break;
      }
      case 'shield': {
        ctx.beginPath();
        ctx.moveTo(-28, -88);
        ctx.lineTo(28, -88);
        ctx.quadraticCurveTo(30, -34, 0, -12);
        ctx.quadraticCurveTo(-30, -34, -28, -88);
        ctx.closePath();
        body(m.mid);
        ctx.beginPath();
        ctx.moveTo(0, -84); ctx.lineTo(0, -22); ctx.moveTo(-22, -64); ctx.lineTo(22, -64);
        ctx.strokeStyle = m.hi; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -64, 7, 0, Math.PI * 2); ctx.fillStyle = m.hi; ctx.fill();
        break;
      }
      case 'gun': {
        // 握把
        rr(ctx, -6, -20, 12, 24, 3); body(m.lo);
        // 枪身
        rr(ctx, -10, -46, 52, 22, 4); body(m.mid);
        rr(ctx, 40, -42, 12, 14, 2); body(m.hi);
        // 弹匣
        rr(ctx, 4, -26, 12, 20, 2); body(m.lo);
        break;
      }
      case 'cannon': {
        rr(ctx, -18, -52, 46, 36, 8); body(m.mid);
        rr(ctx, 26, -50, 20, 32, 6); body(m.hi);
        ctx.beginPath(); ctx.arc(0, -52, 12, Math.PI, Math.PI * 2); body(m.lo);
        ctx.fillStyle = m.edge;
        ctx.beginPath(); ctx.arc(-10, -18, 9, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(18, -18, 9, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'scythe': {
        shaft(112, 8);
        ctx.beginPath();
        ctx.moveTo(2, -108);
        ctx.quadraticCurveTo(-44, -128, -52, -74);
        ctx.quadraticCurveTo(-30, -96, 2, -92);
        ctx.closePath();
        body(m.mid);
        ctx.beginPath();
        ctx.moveTo(0, -104);
        ctx.quadraticCurveTo(-38, -120, -46, -80);
        ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3; ctx.stroke();
        break;
      }
      case 'hammer': {
        shaft(74, 11);
        rr(ctx, -30, -104, 60, 34, 6); body(m.mid);
        rr(ctx, -30, -104, 60, 10, 4); body(m.hi);
        ctx.fillStyle = m.edge; ctx.fillRect(-4, -104, 8, 34);
        break;
      }
      default: shaft(80, 10);
    }
    ctx.restore();
  }

  /* ============================================================
   * 头饰：mode soft / block
   * x,y = 头顶中心
   * ============================================================ */
  function drawHat(ctx, kind, x, y, r, info, mode) {
    var soft = mode === 'soft';
    var gold = '#F2C14E', goldD = '#B98A18';
    var block = !soft;
    function dot(cx, cy, rad, col) {
      if (block) { ctx.fillStyle = col; ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
      else { ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }
    }
    function outl(col, w) { ctx.strokeStyle = col; ctx.lineWidth = w || (block ? 3 : 2); ctx.stroke(); }

    switch (kind) {
      case 'leaf': {
        ctx.strokeStyle = '#6B9E43'; ctx.lineWidth = block ? 3 : 2.4;
        ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x + r * .1, y - r * .34); ctx.stroke();
        ctx.save(); ctx.translate(x + r * .1, y - r * .34); ctx.rotate(-.5);
        ctx.beginPath(); ctx.ellipse(0, 0, r * .22, r * .11, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#87C64F'; ctx.fill(); outl('#4E7A2B', 2); ctx.restore();
        break;
      }
      case 'sprout': {
        ctx.strokeStyle = '#6B9E43'; ctx.lineWidth = block ? 3 : 2.4;
        ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x, y - r * .3); ctx.stroke();
        [[-.32, -.55], [.32, -.55]].forEach(function (d, i) {
          ctx.beginPath(); ctx.ellipse(x + d[0] * r * .5, y + d[1] * r * .5, r * .2, r * .1, i ? .6 : -.6, 0, Math.PI * 2);
          ctx.fillStyle = i ? '#79BE58' : '#8FD062'; ctx.fill(); outl('#4E7A2B', 2);
        });
        break;
      }
      case 'flower': {
        for (var i = 0; i < 5; i++) {
          var a = i * Math.PI * 2 / 5 - Math.PI / 2;
          dot(x + Math.cos(a) * r * .22, y - r * .18 + Math.sin(a) * r * .22, r * .12, '#FFB6C9');
        }
        dot(x, y - r * .18, r * .1, '#FFE066');
        outl('#D98AA0', 2);
        break;
      }
      case 'straw': {
        // 宽草帽
        ctx.beginPath(); ctx.ellipse(x, y - r * .06, r * .92, r * .2, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#E8CB84'; ctx.fill(); outl('#B08D45', 2);
        ctx.beginPath(); ctx.ellipse(x, y - r * .3, r * .46, r * .24, 0, Math.PI, Math.PI * 2);
        ctx.fillStyle = '#F2DA9E'; ctx.fill(); outl('#B08D45', 2);
        ctx.fillStyle = '#D9604F'; ctx.fillRect(x - r * .46, y - r * .28, r * .92, r * .09);
        break;
      }
      case 'hood': {
        ctx.beginPath(); ctx.arc(x, y + r * .1, r * .72, Math.PI * 1.02, Math.PI * 1.98);
        ctx.fillStyle = '#5C8F5B'; ctx.fill(); outl('#33602F', 2);
        break;
      }
      case 'horn': {
        // 短粗双角：根部嵌在头顶，向上外张，不再悬空成 "U"
        [[-1, 1], [1, 1]].forEach(function (d) {
          var bx = x + d[0] * r * .28, by = y + r * .08;
          ctx.beginPath();
          ctx.moveTo(bx - d[0] * r * .17, by);
          ctx.quadraticCurveTo(bx + d[0] * r * .04, by - r * .26, bx + d[0] * r * .30, by - r * .38);
          ctx.quadraticCurveTo(bx + d[0] * r * .19, by - r * .16, bx + d[0] * r * .19, by);
          ctx.closePath();
          ctx.fillStyle = '#F2E4CB'; ctx.fill(); outl('#B09A72', 2);
        });
        break;
      }
      case 'crown': {
        poly(ctx, [[x - r * .44, y - r * .22], [x - r * .44, y - r * .6], [x - r * .2, y - r * .4],
          [x, y - r * .72], [x + r * .2, y - r * .4], [x + r * .44, y - r * .6], [x + r * .44, y - r * .22]]);
        ctx.fillStyle = gold; ctx.fill(); outl(goldD, 2.4);
        dot(x, y - r * .4, r * .07, '#7FE3D4');
        dot(x - r * .3, y - r * .33, r * .05, '#FF7A8A');
        dot(x + r * .3, y - r * .33, r * .05, '#FF7A8A');
        break;
      }
      case 'wizard': {
        ctx.beginPath(); ctx.ellipse(x, y - r * .12, r * .74, r * .16, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#5E4A96'; ctx.fill(); outl('#382A62', 2);
        poly(ctx, [[x - r * .42, y - r * .14], [x + r * .42, y - r * .14], [x + r * .1, y - r * .95]]);
        ctx.fillStyle = '#755DB4'; ctx.fill(); outl('#382A62', 2);
        dot(x + r * .12, y - r * .7, r * .07, gold);
        break;
      }
      case 'helmet': {
        ctx.beginPath(); ctx.arc(x, y + r * .06, r * .68, Math.PI, Math.PI * 2);
        ctx.fillStyle = '#C7D0DA'; ctx.fill(); outl('#77838F', 2.2);
        ctx.fillStyle = '#8E99A6'; ctx.fillRect(x - r * .68, y + r * .02, r * 1.36, r * .13);
        dot(x, y - r * .18, r * .08, '#8E99A6');
        break;
      }
      case 'headphone': {
        ctx.beginPath(); ctx.arc(x, y + r * .18, r * .56, Math.PI * 1.04, Math.PI * 1.96);
        ctx.strokeStyle = '#4A4558'; ctx.lineWidth = block ? 7 : 6; ctx.stroke();
        dot(x - r * .55, y + r * .18, r * .17, '#5C5670');
        dot(x + r * .55, y + r * .18, r * .17, '#5C5670');
        dot(x - r * .55, y + r * .18, r * .08, '#FF8FA8');
        dot(x + r * .55, y + r * .18, r * .08, '#8FD8FF');
        break;
      }
      case 'ribbon': {
        ctx.save(); ctx.translate(x + r * .42, y - r * .26); ctx.rotate(-.3);
        [[-1, 0], [1, 0]].forEach(function (d) {
          ctx.beginPath(); ctx.ellipse(d[0] * r * .2, 0, r * .2, r * .13, d[0] * .4, 0, Math.PI * 2);
          ctx.fillStyle = '#FF9DB6'; ctx.fill(); outl('#C2566F', 2);
        });
        dot(0, 0, r * .07, '#FFC9D9');
        ctx.restore();
        break;
      }
      case 'icecream': {
        poly(ctx, [[x - r * .16, y - r * .3], [x + r * .16, y - r * .3], [x, y + r * .04]]);
        ctx.fillStyle = '#D9A05B'; ctx.fill(); outl('#9E6B32', 2);
        dot(x, y - r * .42, r * .19, '#FFD3DE');
        dot(x, y - r * .58, r * .14, '#FFF0B8');
        break;
      }
      case 'mushroom': {
        ctx.beginPath(); ctx.ellipse(x, y - r * .28, r * .6, r * .34, 0, Math.PI, Math.PI * 2);
        ctx.fillStyle = '#EE7A6A'; ctx.fill(); outl('#A84A3C', 2);
        ctx.fillRect(x - r * .4, y - r * .3, r * .8, r * .08);
        dot(x - r * .24, y - r * .38, r * .08, '#FFF0E4');
        dot(x + r * .18, y - r * .44, r * .06, '#FFF0E4');
        break;
      }
      case 'cat': {
        [[-1, 1], [1, 1]].forEach(function (d) {
          poly(ctx, [[x + d[0] * r * .2, y - r * .28], [x + d[0] * r * .56, y - r * .74], [x + d[0] * r * .62, y - r * .2]]);
          ctx.fillStyle = info.c2 || '#8ADC96'; ctx.fill(); outl(info.c3 || '#4E9F5E', 2);
        });
        break;
      }
      case 'band': {
        ctx.fillStyle = '#D9604F';
        ctx.fillRect(x - r * .7, y - r * .2, r * 1.4, r * .16);
        if (block) ctx.fillRect(x - r * .7, y - r * .2, r * 1.4, r * .05);
        break;
      }
      case 'antenna': {
        ctx.strokeStyle = '#7C8A99'; ctx.lineWidth = block ? 3 : 2.2;
        ctx.beginPath(); ctx.moveTo(x, y - r * .2);
        ctx.quadraticCurveTo(x + r * .1, y - r * .7, x + r * .28, y - r * .86); ctx.stroke();
        dot(x + r * .28, y - r * .86, r * .1, '#FFD93D');
        outl('#C49A00', 1.6);
        break;
      }
      default: break;
    }
  }

  /* ============================================================
   * 衣服
   * ============================================================ */
  function drawCloth(ctx, kind, x, y, r, info, mode) {
    var block = mode !== 'soft';
    var cc = info.clothColor || '#E86A5B';
    // 躯干衣服整体下移，避免盖住下巴与嘴
    if (kind !== 'cape') y = y + r * .06;
    function ol(c, w) { ctx.strokeStyle = c; ctx.lineWidth = w || (block ? 3 : 2); ctx.stroke(); }
    switch (kind) {
      case 'scarf': {
        ctx.beginPath();
        rr(ctx, x - r * .56, y + r * .54, r * 1.12, r * .18, r * .09);
        ctx.fillStyle = cc; ctx.fill(); ol(darken(cc, .28), 1.8);
        if (!block) { ctx.fillStyle = 'rgba(255,255,255,.30)'; ctx.fillRect(x - r * .52, y + r * .57, r * 1.04, r * .05); }
        // 飘带
        poly(ctx, [[x - r * .24, y + r * .68], [x - r * .04, y + r * .70], [x - r * .10, y + r * .95]]);
        ctx.fillStyle = darken(cc, .10); ctx.fill(); ol(darken(cc, .3), 1.6);
        break;
      }
      case 'cape': {
        ctx.beginPath();
        ctx.moveTo(x - r * .72, y + r * .2);
        ctx.quadraticCurveTo(x - r * 1.0, y + r * .9, x - r * .78, y + r * 1.1);
        ctx.lineTo(x + r * .78, y + r * 1.1);
        ctx.quadraticCurveTo(x + r * 1.0, y + r * .9, x + r * .72, y + r * .2);
        ctx.closePath();
        ctx.fillStyle = info.c3 || '#4E9F5E'; ctx.fill(); ol('rgba(0,0,0,.15)');
        break;
      }
      case 'apron': {
        rr(ctx, x - r * .32, y + r * .46, r * .64, r * .44, r * .08);
        ctx.fillStyle = '#FFF6E4'; ctx.fill(); ol('rgba(120,100,80,.28)');
        ctx.fillStyle = '#E8A0A0'; ctx.fillRect(x - r * .32, y + r * .46, r * .64, r * .08);
        break;
      }
      case 'vest': {
        rr(ctx, x - r * .48, y + r * .44, r * .96, r * .42, r * .1);
        ctx.fillStyle = '#6B5A48'; ctx.fill(); ol('rgba(0,0,0,.2)');
        ctx.fillStyle = '#8C7660';
        ctx.fillRect(x - r * .11, y + r * .44, r * .22, r * .42);
        break;
      }
      case 'armor': {
        rr(ctx, x - r * .56, y + r * .44, r * 1.12, r * .42, r * .12);
        ctx.fillStyle = '#C7D0DA'; ctx.fill(); ol('#7A8590', 2.4);
        ctx.fillStyle = '#8E99A6';
        ctx.fillRect(x - r * .56, y + r * .44, r * 1.12, r * .07);
        ctx.fillRect(x - r * .56, y + r * .78, r * 1.12, r * .07);
        break;
      }
      case 'bell': {
        ctx.beginPath(); ctx.arc(x, y + r * .92, r * .16, 0, Math.PI * 2);
        ctx.fillStyle = '#F2C14E'; ctx.fill(); ol('#B98A18', 1.8);
        ctx.fillStyle = '#8A6A10'; ctx.fillRect(x - r * .03, y + r * 1.0, r * .06, r * .1);
        break;
      }
      case 'bib': {
        poly(ctx, [[x - r * .36, y + r * .46], [x + r * .36, y + r * .46], [x, y + r * .86]]);
        ctx.fillStyle = lighten(cc, .35); ctx.fill(); ol(darken(cc, .18), 1.6);
        break;
      }
      case 'tie': {
        poly(ctx, [[x - r * .12, y + r * .42], [x + r * .12, y + r * .42], [x + r * .06, y + r * .74], [x, y + r * .86], [x - r * .06, y + r * .74]]);
        ctx.fillStyle = cc; ctx.fill(); ol(darken(cc, .28), 1.6);
        break;
      }
      case 'overall': {
        var bl = cc, blD = darken(cc, .30);
        ctx.fillStyle = bl;
        ctx.fillRect(x - r * .34, y + r * .22, r * .11, r * .30);
        ctx.fillRect(x + r * .23, y + r * .22, r * .11, r * .30);
        rr(ctx, x - r * .38, y + r * .48, r * .76, r * .40, r * .08);
        ctx.fillStyle = bl; ctx.fill(); ol(blD);
        ctx.fillStyle = 'rgba(255,255,255,.30)';
        ctx.fillRect(x - r * .32, y + r * .54, r * .24, r * .055);
        ctx.fillStyle = 'rgba(255,255,255,.22)';
        rr(ctx, x - r * .11, y + r * .62, r * .22, r * .15, r * .04); ctx.fill();
        break;
      }
      default: break;
    }
  }

  /* ============================================================
   * 表情：大眼 + 嘴
   * dir: 瞳孔朝向（-1 左 / 1 右）
   * ============================================================ */
  function drawFaceSoft(ctx, x, y, r, info, dir, gray, deco) {
    deco = deco || {};
    var dark = gray ? '#6E675C' : (deco.ink && deco.inkW >= 4 ? deco.ink : (info.rarity >= 2 ? '#3A2E3C' : '#433A46'));
    var white = gray ? '#F2EFE9' : '#FFFFFF';
    var ex = r * .35, ey = y - r * .06;
    var eyeR = r * .30;
    var eyes = info.eyes;

    function bigEye(cx, cy, sc) {
      sc = sc || 1;
      // 眼白（切角眼用于橡皮管卡通风）
      var erx = eyeR * .88 * sc, ery = eyeR * sc;
      ctx.beginPath();
      if (deco.cutEye) {
        ctx.moveTo(cx - erx, cy);
        ctx.bezierCurveTo(cx - erx, cy - ery * 1.55, cx + erx, cy - ery * 1.55, cx + erx, cy);
        ctx.lineTo(cx + erx * .92, cy + ery * .82);
        ctx.quadraticCurveTo(cx, cy + ery * 1.14, cx - erx * .92, cy + ery * .82);
        ctx.closePath();
      } else {
        ctx.ellipse(cx, cy, erx, ery, 0, 0, Math.PI * 2);
      }
      ctx.fillStyle = white; ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1.4, r * .05); ctx.stroke();
      // 瞳孔
      var px = cx + dir * eyeR * .22, py = cy + eyeR * .10;
      ctx.beginPath(); ctx.ellipse(px, py, eyeR * .52, eyeR * .58, 0, 0, Math.PI * 2);
      ctx.fillStyle = dark; ctx.fill();
      // 高光
      ctx.beginPath(); ctx.arc(px - eyeR * .22, py - eyeR * .26, eyeR * .19, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.beginPath(); ctx.arc(px + eyeR * .22, py + eyeR * .22, eyeR * .09, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill();
      // 上眼睑（让眼睛更“有神”）
      ctx.beginPath();
      ctx.arc(cx, cy + eyeR * .1, eyeR * .94 * sc, Math.PI * 1.12, Math.PI * 1.88);
      ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1.6, r * .045); ctx.lineCap = 'round'; ctx.stroke();
    }

    if (eyes === 'happy') {
      [-1, 1].forEach(function (d) {
        ctx.beginPath();
        ctx.arc(x + d * ex, ey + r * .04, eyeR * .74, Math.PI * 1.12, Math.PI * 1.88);
        ctx.strokeStyle = dark; ctx.lineWidth = Math.max(2.2, r * .1); ctx.lineCap = 'round'; ctx.stroke();
      });
    } else if (eyes === 'wink') {
      bigEye(x - ex, ey);
      ctx.beginPath();
      ctx.arc(x + ex, ey + r * .04, eyeR * .64, Math.PI * 1.12, Math.PI * 1.88);
      ctx.strokeStyle = dark; ctx.lineWidth = Math.max(2.2, r * .1); ctx.lineCap = 'round'; ctx.stroke();
    } else if (eyes === 'sleepy') {
      [-1, 1].forEach(function (d) {
        ctx.beginPath();
        ctx.arc(x + d * ex, ey - r * .02, eyeR * .62, Math.PI * .15, Math.PI * .85);
        ctx.strokeStyle = dark; ctx.lineWidth = Math.max(2.4, r * .1); ctx.lineCap = 'round'; ctx.stroke();
      });
    } else if (eyes === 'angry') {
      [-1, 1].forEach(function (d) { bigEye(x + d * ex, ey + r * .02, .9); });
      ctx.strokeStyle = dark; ctx.lineWidth = Math.max(2.4, r * .1); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - ex - eyeR * .6, ey - eyeR * .95); ctx.lineTo(x - ex + eyeR * .5, ey - eyeR * .62); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + ex + eyeR * .6, ey - eyeR * .95); ctx.lineTo(x + ex - eyeR * .5, ey - eyeR * .62); ctx.stroke();
    } else if (eyes === 'sparkle') {
      [-1, 1].forEach(function (d) {
        bigEye(x + d * ex, ey);
        var sx = x + d * ex + dir * eyeR * .22, sy = ey + eyeR * .1;
        ctx.fillStyle = '#FFF3A0';
        poly(ctx, [[sx, sy - eyeR * .3], [sx + eyeR * .1, sy], [sx, sy + eyeR * .3], [sx - eyeR * .1, sy]]);
        ctx.fill();
      });
    } else {
      [-1, 1].forEach(function (d) { bigEye(x + d * ex, ey); });
    }

    // 腮红
    if (!gray) {
      ctx.save(); ctx.globalAlpha = .45;
      [-1, 1].forEach(function (d) {
        ctx.beginPath();
        ctx.ellipse(x + d * (ex + eyeR * .1), ey + eyeR * 1.15, eyeR * .42, eyeR * .24, 0, 0, Math.PI * 2);
        ctx.fillStyle = info.c3; ctx.fill();
      });
      ctx.restore();
    }

    // 嘴
    var my = ey + eyeR * 1.35, mw = eyeR * .46;
    ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1.6, r * .055); ctx.lineCap = 'round';
    ctx.fillStyle = dark;
    switch (info.mouth) {
      case 'open':
        ctx.beginPath(); ctx.ellipse(x, my + 1, mw * .8, mw * .95, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#7A3B44'; ctx.fill();
        ctx.beginPath(); ctx.ellipse(x, my + mw * .45, mw * .5, mw * .35, 0, 0, Math.PI);
        ctx.fillStyle = '#FF8FA0'; ctx.fill();
        break;
      case 'tiny':
        ctx.beginPath(); ctx.arc(x, my, mw * .32, 0, Math.PI * 2);
        ctx.fillStyle = dark; ctx.fill();
        break;
      case 'cat':
        ctx.beginPath();
        ctx.moveTo(x - mw, my);
        ctx.quadraticCurveTo(x - mw * .4, my + mw * .7, x, my);
        ctx.quadraticCurveTo(x + mw * .4, my + mw * .7, x + mw, my);
        ctx.stroke();
        break;
      case 'grin':
        ctx.beginPath();
        ctx.moveTo(x - mw * 1.1, my - 1);
        ctx.quadraticCurveTo(x, my + mw * 1.3, x + mw * 1.1, my - 1);
        ctx.closePath();
        ctx.fillStyle = '#7A3B44'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - mw * .7, my + mw * .1); ctx.lineTo(x + mw * .7, my + mw * .1);
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(1.4, r * .05); ctx.stroke();
        break;
      case 'o':
        ctx.beginPath(); ctx.ellipse(x, my, mw * .45, mw * .62, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#7A3B44'; ctx.fill();
        break;
      default:
        ctx.beginPath();
        ctx.arc(x, my - mw * .5, mw, Math.PI * .18, Math.PI * .82);
        ctx.stroke();
    }
  }

  /* ============================================================
   * 图案（斑点/条纹/爱心/气泡/星星）
   * ============================================================ */
  function drawPattern(ctx, x, y, w, h, info, mode) {
    var k = info.pattern;
    if (k === 'plain' || !k) return;
    ctx.save();
    ctx.globalAlpha = mode === 'soft' ? .30 : .26;
    ctx.fillStyle = mode === 'soft' ? '#FFFFFF' : lighten(info.c1, .35);
    if (k === 'spots') {
      [[-.42, -.02, .12], [.3, -.3, .09], [.34, .28, .11]].forEach(function (s) {
        ctx.beginPath(); ctx.ellipse(x + s[0] * w, y + s[1] * h, w * s[2], h * s[2] * 1.05, 0, 0, Math.PI * 2); ctx.fill();
      });
    } else if (k === 'bubble') {
      [[-.4, .1, .1], [.42, -.12, .13], [.1, -.4, .07]].forEach(function (s) {
        ctx.beginPath(); ctx.arc(x + s[0] * w, y + s[1] * h, w * s[2], 0, Math.PI * 2); ctx.fill();
      });
    } else if (k === 'stripe') {
      // 斜条纹（绝不用红线，避免出现“红条”）
      ctx.save();
      ctx.beginPath(); ctx.ellipse(x, y, w * .95, h * .95, 0, 0, Math.PI * 2); ctx.clip();
      for (var i = -2; i <= 2; i++) {
        ctx.save(); ctx.translate(x + i * w * .34, y); ctx.rotate(.4);
        ctx.fillRect(-w * .05, -h, w * .1, h * 2);
        ctx.restore();
      }
      ctx.restore();
    } else if (k === 'heart') {
      ctx.beginPath();
      var s = w * .16;
      ctx.moveTo(x, y + s * .9);
      ctx.bezierCurveTo(x - s * 1.6, y - s * .2, x - s * .5, y - s * 1.3, x, y - s * .4);
      ctx.bezierCurveTo(x + s * .5, y - s * 1.3, x + s * 1.6, y - s * .2, x, y + s * .9);
      ctx.fill();
    } else if (k === 'star') {
      for (var q = 0; q < 5; q++) {
        var a = -Math.PI / 2 + q * Math.PI * 2 / 5;
        var a2 = a + Math.PI / 5;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * w * .34, y + Math.sin(a) * h * .34);
        ctx.lineTo(x + Math.cos(a2) * w * .14, y + Math.sin(a2) * h * .14);
        ctx.lineTo(x + Math.cos(a2 + Math.PI / 5) * w * .34, y + Math.sin(a2 + Math.PI / 5) * h * .34);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }

  /* ============================================================
   * 软萌史莱姆
   * ============================================================ */
  function softSlime(ctx, x, y, r, level, o) {
    o = o || {};
    var info = SG.slimeInfo(level);
    var deco = o.deco || {};
    var gray = !!o.gray;
    var dim = o.dim || 0;
    var dir = o.dir || 1;
    var sat = deco.sat || 0;
    var c1 = gray ? '#E4DFD6' : soften(saturate(info.c1, sat), dim);
    var c2 = gray ? '#C8C2B7' : soften(saturate(info.c2, sat), dim);
    var c3 = gray ? '#988F82' : soften(saturate(info.c3, sat), dim);
    var flatFill = deco.fill === 'flat' || deco.fill === 'paper';
    var bodyMode = deco.body || 'blob';
    var faceMode = deco.face || 'soft';
    var inkCol = gray ? '#8E877A' : (deco.ink || c3);
    var inkW = (deco.inkW === 0 || deco.ink === null) ? 0 : (deco.inkW ? Math.max(1.2, r * deco.inkW / 22) : Math.max(1.8, r * .052));

    var bw, bh;
    switch (info.shape) {
      case 'egg': bw = r * .84; bh = r * .98; break;
      case 'wide': bw = r * 1.10; bh = r * .80; break;
      case 'tall': bw = r * .76; bh = r * 1.10; break;
      case 'royal': bw = r * 1.04; bh = r * .96; break;
      default: bw = r * .98; bh = r * .92;
    }
    // 风格体型比例：同一只史莱姆在不同画风里高矮胖瘦不同
    var pr = deco.prop || null;
    if (pr) { bw *= (pr[0] || 1); bh *= (pr[1] || 1); }
    // 轻微呼吸
    var wob = o.t ? Math.sin(o.t * 2.6 + level) * .02 : 0;
    bh *= 1 + wob;

    ctx.save();
    var prevFilter = ctx.filter;
    if (deco.charFilter) ctx.filter = deco.charFilter;
    // 地面阴影
    ctx.beginPath(); ctx.ellipse(x, y + bh * .96, bw * .82, bh * .16, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(96,80,62,.14)'; ctx.fill();

    // 披风（在身后）
    if (info.cloth === 'cape' && !o.noWeapon) drawCloth(ctx, 'cape', x, y, r, { c3: c3 }, 'soft');

    // 果冻身体：圆润顶部 + 微微下坠的底部
    function bodyPath() {
      var wb = deco.wobble || 0;
      function j(n) { return wb ? (jitter(level * 3.17, n) - .5) * wb : 0; }
      ctx.beginPath();
      ctx.moveTo(x - bw + j(1), y + bh * .62 + j(2));
      ctx.bezierCurveTo(x - bw * 1.02 + j(3), y + bh * .06 + j(4), x - bw * .74 + j(5), y - bh * .99 + j(6), x - bw * .20 + j(7), y - bh + j(8));
      ctx.bezierCurveTo(x - bw * .04 + j(9), y - bh * 1.02 + j(10), x + bw * .12 + j(11), y - bh * 1.0 + j(12), x + bw * .32 + j(13), y - bh * .965 + j(14));
      ctx.bezierCurveTo(x + bw * .80 + j(15), y - bh * .84 + j(16), x + bw * 1.02 + j(17), y + bh * .04 + j(18), x + bw + j(19), y + bh * .62 + j(20));
      ctx.bezierCurveTo(x + bw * .99 + j(21), y + bh * 1.0 + j(22), x + bw * .52 + j(23), y + bh * 1.04 + j(24), x + j(25), y + bh * 1.03 + j(26));
      ctx.bezierCurveTo(x - bw * .52 + j(27), y + bh * 1.04 + j(28), x - bw * .99 + j(29), y + bh * 1.0 + j(30), x - bw + j(31), y + bh * .62 + j(32));
      ctx.closePath();
    }
    // 纸片身体：后层纸片（更深、偏移），做出「剪两层纸叠起来」的效果
    if (bodyMode === 'paper') {
      ctx.save();
      ctx.translate(r * .12, r * .14);
      bodyPath();
      ctx.fillStyle = rgbaOf(darken(c3, .30), .55);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(-r * .05, -r * .05);
      bodyPath();
      ctx.fillStyle = lighten(c2, .18);
      ctx.fill();
      ctx.strokeStyle = rgbaOf(inkCol, .28); ctx.lineWidth = Math.max(1.2, inkW * .6);
      ctx.stroke();
      ctx.restore();
    }
    // 纸片风格：偏移硬投影（纸片剧场）
    if (deco.flatPaper) {
      ctx.save();
      ctx.translate(r * .10, r * .16);
      bodyPath();
      ctx.fillStyle = rgbaOf(darken(c3, .25), .26);
      ctx.fill();
      ctx.restore();
    }
    // 贴纸风格：先画一圈白边（外扩），做出贴纸剪下的手感
    if (deco.sticker) {
      bodyPath();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = deco.sticker * 2.2;
      ctx.stroke();
    }
    bodyPath();
    if (deco.glow) {
      ctx.save();
      ctx.shadowColor = c2; ctx.shadowBlur = 16 * deco.glow;
      ctx.fillStyle = c2; ctx.fill();
      ctx.restore();
    }
    if (flatFill) {
      ctx.fillStyle = c2; ctx.fill();
      // 手工感：叠一层中间调，仍是平涂（不是渐变）
      ctx.save(); bodyPath(); ctx.clip();
      ctx.fillStyle = rgbaOf(lighten(c2, .12), .45);
      ctx.fillRect(x - bw * 1.1, y - bh * 1.1, bw * 2.2, bh * .95);
      ctx.restore();
    } else if (deco.band) {
      // toon 硬光带：上半亮、下半暗，中间一条硬边（不做渐变）
      ctx.fillStyle = lighten(c2, .18); ctx.fill();
      ctx.save(); bodyPath(); ctx.clip();
      ctx.fillStyle = darken(c2, .14);
      ctx.beginPath();
      ctx.moveTo(x - bw * 1.2, y + bh * .10);
      ctx.quadraticCurveTo(x, y + bh * .34, x + bw * 1.2, y + bh * .02);
      ctx.lineTo(x + bw * 1.2, y + bh * 1.3); ctx.lineTo(x - bw * 1.2, y + bh * 1.3); ctx.closePath();
      ctx.fill();
      // 高光块（硬边）
      ctx.fillStyle = rgbaOf('#FFFFFF', .35);
      ctx.beginPath();
      ctx.ellipse(x - bw * .38, y - bh * .48, bw * .30, bh * .17, -.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      var g = ctx.createLinearGradient(x - bw * .45, y - bh, x + bw * .35, y + bh);
      g.addColorStop(0, lighten(c1, .26));
      g.addColorStop(.48, c2);
      g.addColorStop(1, darken(c2, .12));
      ctx.fillStyle = g; ctx.fill();
    }

    // 内部光晕（果冻通透感）—— 平涂风格只留很淡的一层
    ctx.save(); bodyPath(); ctx.clip();
    var hg = ctx.createRadialGradient(x - bw * .30, y - bh * .42, r * .06, x - bw * .12, y + bh * .1, bw * 1.55);
    hg.addColorStop(0, flatFill ? 'rgba(255,255,255,.20)' : 'rgba(255,255,255,.62)');
    hg.addColorStop(.42, 'rgba(255,255,255,.14)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg; ctx.fillRect(x - bw * 1.1, y - bh * 1.1, bw * 2.2, bh * 2.2);
    // 底部透光
    ctx.beginPath(); ctx.ellipse(x, y + bh * .78, bw * .56, bh * .2, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill();
    ctx.restore();

    // 描边（用同色系深色，不再用死板的棕线）
    if (inkW > 0) {
      bodyPath();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = inkCol; ctx.lineWidth = inkW; ctx.stroke();
    }

    /* ---- 轮廓光：右侧一道柔亮边（糖果 / HD-2D 的软弹感） ---- */
    if (deco.rimLight) {
      ctx.save(); bodyPath(); ctx.clip();
      ctx.beginPath();
      ctx.moveTo(x + bw * 1.02, y + bh * .58);
      ctx.bezierCurveTo(x + bw * 1.04, y + bh * .04, x + bw * .78, y - bh * .98, x + bw * .22, y - bh * .99);
      ctx.strokeStyle = rgbaOf('#FFFFFF', .55 * deco.rimLight);
      ctx.lineWidth = Math.max(2.4, r * .09);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    /* ---- 墨线身体：块面墨块 + 边缘渗透（哥特 / 民间传说 / 彩绘漫画） ---- */
    if (bodyMode === 'inky') {
      ctx.save(); bodyPath(); ctx.clip();
      ctx.fillStyle = rgbaOf(inkCol, .20);
      ctx.beginPath();
      ctx.moveTo(x - bw, y + bh * .62);
      ctx.quadraticCurveTo(x - bw * .35, y + bh * .30, x + bw * .2, y + bh * .55);
      ctx.quadraticCurveTo(x + bw * .6, y + bh * .74, x + bw, y + bh * .52);
      ctx.lineTo(x + bw, y + bh * 1.06); ctx.lineTo(x - bw, y + bh * 1.06); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /* ---- 风格后处理：排线 / 网点 / 颗粒 / 干刷毛边 ---- */
    if (deco.rough) {
      ctx.save(); bodyPath(); ctx.clip();
      ctx.setLineDash([r * .16, r * .11]);
      ctx.strokeStyle = rgbaOf(lighten(c1, .45), .45 * deco.rough);
      ctx.lineWidth = Math.max(1.2, inkW * 1.5);
      ctx.stroke();
      ctx.restore();
    }
    if (deco.hatch || deco.dots || deco.grain) {
      ctx.save(); bodyPath(); ctx.clip();
      var bx0 = x - bw * 1.1, bx1 = x + bw * 1.1, by0 = y - bh * 1.1, by1 = y + bh * 1.1;
      if (deco.hatch) {
        ctx.strokeStyle = rgbaOf(deco.ink || darken(c3, .5), .16 * deco.hatch);
        ctx.lineWidth = Math.max(1, r * .030);
        var step = Math.max(4, r * .20);
        for (var hx = bx0 - (by1 - by0); hx < bx1; hx += step) {
          ctx.beginPath(); ctx.moveTo(hx, by1); ctx.lineTo(hx + (by1 - by0), by0); ctx.stroke();
        }
        if (deco.hatch > .35) {
          ctx.strokeStyle = rgbaOf(deco.ink || darken(c3, .5), .10 * deco.hatch);
          for (var hx2 = bx0; hx2 < bx1 + (by1 - by0); hx2 += step * 1.7) {
            ctx.beginPath(); ctx.moveTo(hx2, by0); ctx.lineTo(hx2 - (by1 - by0), by1); ctx.stroke();
          }
        }
      }
      if (deco.dots) {
        ctx.fillStyle = rgbaOf(deco.ink || darken(c3, .55), .13 * deco.dots);
        var ds = Math.max(4, r * .13), dr = Math.max(1, r * .022);
        for (var dy2 = by0; dy2 < by1; dy2 += ds) {
          for (var dx2 = bx0 + (((dy2 / ds) | 0) % 2 ? ds / 2 : 0); dx2 < bx1; dx2 += ds) {
            ctx.beginPath(); ctx.arc(dx2, dy2, dr, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      if (deco.grain) {
        for (var gi = 0; gi < 70; gi++) {
          var gx2 = bx0 + jitter(level * 1.7, gi) * (bx1 - bx0);
          var gy2 = by0 + jitter(level * 2.3, gi + 40) * (by1 - by0);
          ctx.fillStyle = jitter(level, gi) > .5 ? 'rgba(255,255,255,' + (.18 * deco.grain) + ')' : 'rgba(0,0,0,' + (.12 * deco.grain) + ')';
          ctx.fillRect(gx2, gy2, Math.max(1, r * .035), Math.max(1, r * .035));
        }
      }
      ctx.restore();
    }
    // 左上轮廓光
    ctx.save(); bodyPath(); ctx.clip();
    ctx.beginPath();
    ctx.moveTo(x - bw * 1.02, y + bh * .5);
    ctx.bezierCurveTo(x - bw * 1.04, y + bh * .02, x - bw * .76, y - bh * 1.0, x - bw * .18, y - bh * 1.0);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = Math.max(2.4, r * .07); ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    drawPattern(ctx, x + bw * .02, y + bh * .18, bw, bh * .8, info, 'soft');
    if (!o.gray && dim < .4 && info.rarity >= 2) {
      ctx.save(); ctx.globalAlpha = .6;
      for (var s = 0; s < 4; s++) {
        var a = (o.t || 0) * .8 + s * Math.PI / 2;
        var sx = x + Math.cos(a) * bw * 1.04, sy = y - bh * .1 + Math.sin(a) * bh * .82;
        ctx.beginPath(); ctx.arc(sx, sy, r * .045, 0, Math.PI * 2);
        ctx.fillStyle = '#FFF3B0'; ctx.fill();
      }
      ctx.restore();
    }

    // 高光（纸片/平涂风格不画立体高光）
    if (!deco.flatPaper) {
    ctx.save();
    ctx.translate(x - bw * .34, y - bh * .44); ctx.rotate(-.32);
    var sg2 = ctx.createRadialGradient(0, 0, 1, 0, 0, bw * .42);
    sg2.addColorStop(0, 'rgba(255,255,255,.78)');
    sg2.addColorStop(.6, 'rgba(255,255,255,.22)');
    sg2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath(); ctx.ellipse(0, 0, bw * .40, bh * .27, 0, 0, Math.PI * 2);
    ctx.fillStyle = sg2; ctx.fill();
    ctx.restore();
    // 硬高光点
    ctx.beginPath(); ctx.ellipse(x - bw * .44, y - bh * .60, r * .10, r * .075, -.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
    }

    function withGearStyle(fn) {
      var prev = ctx.filter;
      if (deco.gearFilter) ctx.filter = deco.gearFilter;
      fn();
      ctx.filter = prev;
    }
    if (!o.noWeapon) withGearStyle(function () {
      drawCloth(ctx, info.cloth === 'cape' ? 'none' : info.cloth, x, y, r, info, deco.mode || 'soft');
    });
    var fr = r * (deco.faceScale || 1);
    if (faceMode === 'ink') drawFaceInk(ctx, x, y, fr, info, dir, gray, deco);
    else if (faceMode === 'paper') drawFacePaper(ctx, x, y, fr, info, dir, gray, deco);
    else drawFaceSoft(ctx, x, y, fr, info, dir, gray, deco);
    if (!o.noWeapon) withGearStyle(function () {
      drawHat(ctx, info.hat, x, y - bh * .96, r, info, deco.mode || 'soft');
    });

    // 武器
    if (!o.noWeapon) {
      var cls = info.weapon.cls;
      var wk = o.weaponScale || 1;
      if (cls === 'gun' || cls === 'cannon' || cls === 'shield') wk *= 1.18;
      var L = r * 1.32 * wk;
      var wx = x + bw * 1.0, wy = y + bh * .52;
      ctx.save();
      ctx.translate(wx, wy);
      if (cls === 'shield') { ctx.rotate(.24); ctx.translate(r * .12, -r * .18); }
      else ctx.rotate(.22);
      withGearStyle(function () {
        drawWeapon(ctx, cls, gray ? 'stone' : info.weapon.mat, L, deco.mode || 'soft');
      });
      ctx.restore();
    }
    ctx.filter = prevFilter;
    ctx.restore();
  }

  /* ---------- 墨线脸：墨点眼 + 粗眉 + 短弧嘴（哥特 / 民间传说 / 彩绘漫画） ---------- */
  function drawFaceInk(ctx, x, y, r, info, dir, gray, deco) {
    var ink = gray ? '#6E675C' : (deco.ink || '#141018');
    var ex = r * .33, ey = y - r * .05, er = r * .235;
    var angry = info.eyes === 'angry';
    var eyes = info.eyes;
    ctx.save();
    if (eyes === 'happy' || eyes === 'wink') {
      [-1, 1].forEach(function (d, i) {
        if (eyes === 'wink' && d > 0) {
          ctx.beginPath(); ctx.arc(x + d * ex, ey - er * .1, er * .78, Math.PI * .15, Math.PI * .85);
          ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, r * .07); ctx.lineCap = 'round'; ctx.stroke();
          return;
        }
        ctx.beginPath();
        ctx.arc(x + d * ex, ey + er * .2, er * .9, Math.PI * 1.08, Math.PI * 1.92);
        ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2.4, r * .085); ctx.lineCap = 'round'; ctx.stroke();
      });
    } else if (eyes === 'sleepy') {
      [-1, 1].forEach(function (d) {
        ctx.beginPath();
        ctx.arc(x + d * ex, ey - er * .3, er * .85, Math.PI * .12, Math.PI * .88);
        ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2.2, r * .075); ctx.lineCap = 'round'; ctx.stroke();
      });
      ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.6, r * .05);
      [-1, 1].forEach(function (d) {
        ctx.beginPath(); ctx.moveTo(x + d * (ex + er * .9), ey - er * 1.5); ctx.lineTo(x + d * (ex + er * 1.3), ey - er * 1.62); ctx.stroke();
      });
    } else {
    [-1, 1].forEach(function (d) {
      // 墨点眼（下重上轻，像钢笔墨水积在底部）
      ctx.beginPath();
      ctx.ellipse(x + d * ex, ey, er * .80, er, 0, 0, Math.PI * 2);
      ctx.fillStyle = ink; ctx.fill();
      // 白色高光点
      ctx.beginPath();
      ctx.arc(x + d * ex - er * .26, ey - er * .32, er * .28, 0, Math.PI * 2);
      ctx.fillStyle = gray ? '#F7F3EA' : '#FFFFFF'; ctx.fill();
      // 粗眉
      ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, r * .065); ctx.lineCap = 'round';
      ctx.beginPath();
      if (angry) {
        ctx.moveTo(x + d * (ex + er * .9), ey - er * 1.5);
        ctx.lineTo(x + d * (ex - er * .7), ey - er * .95);
      } else {
        ctx.moveTo(x + d * (ex - er * .8), ey - er * 1.42);
        ctx.quadraticCurveTo(x + d * ex, ey - er * 1.72, x + d * (ex + er * .8), ey - er * 1.36);
      }
      ctx.stroke();
    });
    }
    // 短弧嘴
    var my = y + r * .27;
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.8, r * .055); ctx.lineCap = 'round';
    ctx.beginPath();
    if (info.expr === 'grin' || info.mouth === 'grin') {
      ctx.moveTo(x - r * .17, my - r * .02);
      ctx.quadraticCurveTo(x, my + r * .12, x + r * .17, my - r * .02);
    } else if (info.mouth === 'o') {
      ctx.arc(x, my, r * .075, 0, Math.PI * 2);
    } else {
      ctx.moveTo(x - r * .13, my);
      ctx.quadraticCurveTo(x, my + r * .085, x + r * .13, my);
    }
    ctx.stroke();
    ctx.restore();
  }

  /* ---------- 纸片脸：实心圆点眼 + 小弧嘴 + 腮红（水粉 / 北欧 / 纸片 / 手绘） ---------- */
  function drawFacePaper(ctx, x, y, r, info, dir, gray, deco) {
    var ink = gray ? '#8E877A' : (deco.ink || darken(deco.tone || '#6A5A48', .35));
    var ex = r * .32, ey = y - r * .04, er = r * .105;
    ctx.save();
    // 腮红
    if (!gray) {
      ctx.fillStyle = rgbaOf(deco.blush || '#E8908A', .30);
      ctx.beginPath(); ctx.ellipse(x - r * .46, y + r * .16, r * .14, r * .09, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + r * .46, y + r * .16, r * .14, r * .09, 0, 0, Math.PI * 2); ctx.fill();
    }
    // 圆点眼
    if (info.eyes === 'happy') {
      [-1, 1].forEach(function (d) {
        ctx.beginPath();
        ctx.arc(x + d * ex, ey + r * .03, r * .10, Math.PI * 1.12, Math.PI * 1.88);
        ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, r * .065); ctx.lineCap = 'round'; ctx.stroke();
      });
    } else {
      [-1, 1].forEach(function (d) {
        ctx.beginPath(); ctx.arc(x + d * ex, ey, er, 0, Math.PI * 2);
        ctx.fillStyle = ink; ctx.fill();
        if (!gray) {
          ctx.beginPath(); ctx.arc(x + d * ex - er * .3, ey - er * .34, er * .34, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
        }
      });
    }
    // 小弧嘴
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.6, r * .045); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r * .10, y + r * .24);
    ctx.quadraticCurveTo(x, y + r * .31, x + r * .10, y + r * .24);
    ctx.stroke();
    ctx.restore();
  }

  /* ============================================================
   * 像素史莱姆（横条像素剪影 + 硬描边）
   * ============================================================ */
  function pixelSlime(ctx, x, y, r, level, o) {
    o = o || {};
    var info = SG.slimeInfo(level);
    var deco = o.deco || {};
    var gray = !!o.gray;
    var dim = o.dim || 0;
    var sat = deco.sat || 0;
    var c1 = gray ? '#E4DFD6' : soften(saturate(lighten(info.c1, .1), sat), dim);
    var c2 = gray ? '#A8A296' : soften(saturate(info.c2, sat), dim);
    var c3 = gray ? '#6E675C' : soften(saturate(info.c3, sat), dim);
    var ink = gray ? '#4A4238' : (deco.ink || darken(c3, .35));

    var bw, bh;
    switch (info.shape) {
      case 'egg': bw = r * .82; bh = r * .96; break;
      case 'wide': bw = r * 1.06; bh = r * .76; break;
      case 'tall': bw = r * .72; bh = r * 1.06; break;
      case 'royal': bw = r * 1.0; bh = r * .94; break;
      default: bw = r * .94; bh = r * .88;
    }
    var N = deco.rows || 14, top = y - bh * .99, H = bh * 1.96;
    var step = H / N;
    ctx.save();
    // 发光底（HD-2D 的体积光）
    if (deco.glow) {
      var bg3 = ctx.createRadialGradient(x, y - bh * .1, r * .1, x, y - bh * .1, bw * 2.1);
      bg3.addColorStop(0, rgbaOf(c2, .30 * deco.glow));
      bg3.addColorStop(1, rgbaOf(c2, 0));
      ctx.fillStyle = bg3;
      ctx.fillRect(x - bw * 2.2, y - bh * 2.2, bw * 4.4, bh * 4.4);
    }
    // 阴影
    ctx.fillStyle = 'rgba(40,32,24,.16)';
    ctx.fillRect(Math.round(x - bw * .8), Math.round(y + bh * .82), Math.round(bw * 1.6), Math.max(3, Math.round(r * .12) * 2));

    if (info.cloth === 'cape' && !o.noWeapon) {
      ctx.fillStyle = darken(c3, .1);
      ctx.fillRect(Math.round(x - bw * .95), Math.round(y + bh * .2), Math.round(bw * 1.9), Math.round(bh * .8));
    }

    // 身体：从上到下的横条（圆润顶部 + 铺开的底部）
    for (var i = 0; i < N; i++) {
      var yy = top + i * step;
      var rel = Math.max(-1, Math.min(1, (yy + step * .5 - y) / bh));
      var prof = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(rel), 3.0)));
      var halfw = bw * Math.max(.42, prof);
      if (halfw < 1) halfw = bw * .42;
      var col = i < 3 ? c1 : (i < N * .58 ? c2 : darken(c2, .14));
      var rx = Math.round(x - halfw), rw = Math.round(halfw * 2);
      // 描边
      ctx.fillStyle = ink;
      ctx.fillRect(rx - 2, Math.round(yy), rw + 4, Math.ceil(step) + 1);
      ctx.fillStyle = col;
      ctx.fillRect(rx, Math.round(yy), rw, Math.ceil(step) + 1);
      // 左侧高光
      if (!gray && i > 1) {
        ctx.fillStyle = 'rgba(255,255,255,.26)';
        ctx.fillRect(rx + 3, Math.round(yy), Math.max(3, Math.round(rw * .13)), Math.ceil(step));
      }
    }
    // 顶部高光块
    if (!gray) {
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.fillRect(Math.round(x - bw * .5), Math.round(top + step * 1.2), Math.max(4, Math.round(bw * .28)), Math.max(3, Math.round(step * 1.4)));
    }
    // 扫描线（PC-98 / CRT 质感）
    if (deco.scan) {
      ctx.save(); ctx.globalAlpha = .10 * deco.scan; ctx.fillStyle = '#000000';
      for (var sy2 = Math.round(top); sy2 < Math.round(y + bh * .9); sy2 += 3) {
        ctx.fillRect(Math.round(x - bw * 1.02), sy2, Math.round(bw * 2.04), 1);
      }
      ctx.restore();
    }
    // 图案
    if (info.pattern !== 'plain' && !gray) {
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      var q = Math.max(3, Math.round(r * .12));
      if (info.pattern === 'spots') ctx.fillRect(Math.round(x - bw * .3), Math.round(y - bh * .2), q, q);
      else if (info.pattern === 'bubble') { ctx.fillRect(Math.round(x + bw * .2), Math.round(y - bh * .1), q, q); ctx.fillRect(Math.round(x + bw * .35), Math.round(y + bh * .25), q * .7, q * .7); }
      else if (info.pattern === 'stripe') {
        for (var s2 = 0; s2 < 3; s2++) ctx.fillRect(Math.round(x - bw * .5 + s2 * q * 2.4), Math.round(y + bh * .1), q, Math.round(bh * .5));
      } else if (info.pattern === 'heart') { ctx.fillRect(Math.round(x - q), Math.round(y - q), q * 2, q); ctx.fillRect(Math.round(x - q * 1.6), Math.round(y - q * 1.8), q, q); ctx.fillRect(Math.round(x + q * .6), Math.round(y - q * 1.8), q, q); }
    }

    // 眼睛（大块像素眼）
    var ex = Math.round(r * .40), ey = Math.round(y - r * .08);
    var ew = Math.max(5, Math.round(r * .34)), eh = Math.max(6, Math.round(r * .40));
    [-1, 1].forEach(function (d) {
      ctx.fillStyle = ink;
      ctx.fillRect(x + d * ex - ew / 2 - 2, ey - eh / 2 - 2, ew + 4, eh + 4);
      if (info.eyes === 'happy') {
        ctx.fillStyle = ink;
        ctx.fillRect(x + d * ex - ew / 2, ey - 1, ew, Math.max(2, Math.round(eh * .3)));
      } else if (info.eyes === 'sleepy') {
        ctx.fillStyle = ink;
        ctx.fillRect(x + d * ex - ew / 2, ey + 1, ew, Math.max(2, Math.round(eh * .25)));
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + d * ex - ew / 2, ey - eh / 2, ew, eh);
        ctx.fillStyle = ink;
        var pw = Math.max(3, Math.round(ew * .56));
        ctx.fillRect(x + d * ex - pw / 2 + (o.dir || 1) * 2, ey - eh * .16, pw, Math.max(3, Math.round(eh * .58)));
        ctx.fillStyle = 'rgba(255,255,255,.92)';
        ctx.fillRect(x + d * ex - pw / 2 + (o.dir || 1) * 2, ey - eh * .12, Math.max(2, pw * .4), Math.max(2, pw * .4));
      }
    });
    // 嘴
    var mx = Math.round(x), my = Math.round(ey + r * .40);
    ctx.fillStyle = ink;
    if (info.mouth === 'open' || info.mouth === 'grin') {
      ctx.fillRect(mx - Math.round(r * .15), my, Math.round(r * .30), Math.max(4, Math.round(r * .14)));
      ctx.fillStyle = '#FF8FA0';
      ctx.fillRect(mx - Math.round(r * .10), my + Math.round(r * .07), Math.round(r * .20), Math.max(2, Math.round(r * .06)));
    } else if (info.mouth === 'cat') {
      ctx.fillRect(mx - Math.round(r * .18), my, Math.round(r * .12), 3);
      ctx.fillRect(mx + Math.round(r * .06), my, Math.round(r * .12), 3);
    } else if (info.mouth === 'o') {
      ctx.fillRect(mx - Math.round(r * .07), my, Math.round(r * .14), Math.max(4, Math.round(r * .12)));
    } else {
      ctx.fillRect(mx - Math.round(r * .13), my, Math.round(r * .26), Math.max(3, Math.round(r * .06)));
    }
    // 腮红
    if (!gray) {
      ctx.fillStyle = 'rgba(255,140,160,.35)';
      [-1, 1].forEach(function (d) {
        ctx.fillRect(x + d * Math.round(r * .55) - 3, Math.round(ey + r * .18), 6, 4);
      });
    }

    if (!o.noWeapon) drawHat(ctx, info.hat, x, y - bh * .98, r, info, 'pixel');
    if (!o.noWeapon) drawCloth(ctx, info.cloth === 'cape' ? 'none' : info.cloth, x, y, r, info, 'pixel');

    if (!o.noWeapon) {
      var L = r * 1.5 * (o.weaponScale || 1);
      ctx.save();
      ctx.translate(Math.round(x + bw * .8), Math.round(y + bh * .3));
      drawWeapon(ctx, info.weapon.cls, gray ? 'stone' : info.weapon.mat, L, 'pixel');
      ctx.restore();
    }
    ctx.restore();
  }

  /* ============================================================
   * 方块史莱姆（Minecraft 同款立方体 + 三面明暗）
   * ============================================================ */
  function cube(ctx, x, y, w, h, d, topC, frontC, sideC, ink) {
    // 顶面（向右上偏移的平行四边形）
    poly(ctx, [[x - w / 2, y], [x - w / 2 + d, y - d], [x + w / 2 + d, y - d], [x + w / 2, y]]);
    ctx.fillStyle = topC; ctx.fill();
    // 右侧面
    poly(ctx, [[x + w / 2, y], [x + w / 2 + d, y - d], [x + w / 2 + d, y - d + h], [x + w / 2, y + h]]);
    ctx.fillStyle = sideC; ctx.fill();
    // 正面
    ctx.fillStyle = frontC; ctx.fillRect(x - w / 2, y, w, h);
    if (ink) {
      ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.strokeRect(x - w / 2 + 1, y + 1, w - 2, h - 2);
      poly(ctx, [[x - w / 2, y], [x - w / 2 + d, y - d], [x + w / 2 + d, y - d], [x + w / 2, y]]); ctx.stroke();
      poly(ctx, [[x + w / 2, y], [x + w / 2 + d, y - d], [x + w / 2 + d, y - d + h], [x + w / 2, y + h]]); ctx.stroke();
    }
  }

  function voxelSlime(ctx, x, y, r, level, o) {
    o = o || {};
    var info = SG.slimeInfo(level);
    var deco = o.deco || {};
    var gray = !!o.gray;
    var dim = o.dim || 0;
    var sat = deco.sat || 0;
    var c1 = gray ? '#E4DFD6' : soften(saturate(info.c1, sat), dim);
    var c2 = gray ? '#B6B0A4' : soften(saturate(info.c2, sat), dim);
    var c3 = gray ? '#787064' : soften(saturate(info.c3, sat), dim);
    var ink = gray ? '#4A4238' : (deco.ink || darken(soften(info.c3, dim), .45));

    var w, h;
    switch (info.shape) {
      case 'egg': w = r * 1.74; h = r * 1.74; break;
      case 'wide': w = r * 2.04; h = r * 1.44; break;
      case 'tall': w = r * 1.60; h = r * 1.86; break;
      case 'royal': w = r * 1.92; h = r * 1.62; break;
      default: w = r * 1.86; h = r * 1.64;
    }
    var d = r * .40;
    var y0 = y - h * .34 - d;

    ctx.save();
    // 阴影（方块状）
    ctx.fillStyle = 'rgba(30,30,30,.20)';
    ctx.fillRect(Math.round(x - w * .6), Math.round(y + h * .62), Math.round(w * 1.2), Math.max(4, Math.round(r * .16)));

    if (info.cloth === 'cape' && !o.noWeapon) {
      ctx.fillStyle = darken(c3, .2);
      ctx.fillRect(Math.round(x - w * .62), Math.round(y0 + h * .3), Math.round(w * 1.2), Math.round(h * .72));
    }

    // 主体方块
    cube(ctx, x, y0, w, h, d, lighten(c2, .30), c2, darken(c2, .28), ink);

    // 果冻质感：左侧竖向透光条 + 底部反光
    ctx.save();
    ctx.beginPath(); ctx.rect(x - w / 2 + 2, y0 + 2, w - 4, h - 4); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.fillRect(x - w / 2 + 4, y0 + 4, Math.max(4, w * .12), h - 8);
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.fillRect(x - w / 2 + 4, y0 + h * .74, w - 8, Math.max(4, h * .10));
    ctx.restore();

    // 像素纹理
    ctx.fillStyle = 'rgba(255,255,255,.09)';
    for (var ty = 0; ty < h - 6; ty += 9) {
      for (var tx = 0; tx < w - 6; tx += 9) {
        if ((tx * 3 + ty * 7) % 13 === 0) ctx.fillRect(Math.round(x - w / 2 + tx + 2), Math.round(y0 + ty + 2), 4, 4);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,.06)';
    for (var ty2 = 0; ty2 < h - 6; ty2 += 11) {
      for (var tx2 = 0; tx2 < w - 6; tx2 += 11) {
        if ((tx2 * 5 + ty2 * 3) % 17 === 0) ctx.fillRect(Math.round(x - w / 2 + tx2 + 4), Math.round(y0 + ty2 + 4), 4, 4);
      }
    }

    // 脸：大方眼
    var ew = Math.round(r * .38), eh = Math.round(r * .42);
    var ex = Math.round(r * .44), ey = Math.round(y0 + h * .40);
    [-1, 1].forEach(function (dirS) {
      if (info.eyes === 'happy') {
        ctx.fillStyle = ink;
        ctx.fillRect(x + dirS * ex - ew / 2, ey - 1, ew, Math.max(3, Math.round(eh * .22)));
      } else if (info.eyes === 'sleepy') {
        ctx.fillStyle = ink;
        ctx.fillRect(x + dirS * ex - ew / 2, ey + 2, ew, Math.max(3, Math.round(eh * .18)));
      } else {
        ctx.fillStyle = ink;
        ctx.fillRect(x + dirS * ex - ew / 2 - 2, ey - eh / 2 - 2, ew + 4, eh + 4);
        ctx.fillStyle = '#F7F7F2';
        ctx.fillRect(x + dirS * ex - ew / 2, ey - eh / 2, ew, eh);
        var pw = Math.max(3, Math.round(ew * .58));
        ctx.fillStyle = ink;
        ctx.fillRect(x + dirS * ex - pw / 2 + (o.dir || 1) * 2, ey - eh * .10, pw, Math.max(3, Math.round(eh * .52)));
        ctx.fillStyle = 'rgba(255,255,255,.95)';
        ctx.fillRect(x + dirS * ex - pw / 2 + (o.dir || 1) * 2, ey - eh * .06, Math.max(2, Math.round(pw * .38)), Math.max(2, Math.round(pw * .38)));
        if (info.eyes === 'sparkle') {
          ctx.fillStyle = '#FFF3A0';
          ctx.fillRect(x + dirS * ex - pw / 2, ey - eh * .06, 4, 4);
        }
      }
    });
    // 嘴
    ctx.fillStyle = ink;
    var mw2 = Math.max(8, Math.round(r * .32)), mh2 = Math.max(4, Math.round(r * .12));
    if (info.mouth === 'open' || info.mouth === 'grin') {
      ctx.fillRect(Math.round(x - mw2 / 2), Math.round(y0 + h * .68), mw2, mh2 + 2);
      ctx.fillStyle = '#FF8FA0';
      ctx.fillRect(Math.round(x - mw2 / 2 + 2), Math.round(y0 + h * .68 + mh2), mw2 - 4, 3);
    } else if (info.mouth === 'cat') {
      ctx.fillRect(Math.round(x - mw2 * .55), Math.round(y0 + h * .68), Math.round(mw2 * .35), mh2);
      ctx.fillRect(Math.round(x + mw2 * .2), Math.round(y0 + h * .68), Math.round(mw2 * .35), mh2);
    } else {
      ctx.fillRect(Math.round(x - mw2 / 2), Math.round(y0 + h * .68), mw2, mh2);
    }
    // 腮红方块
    if (!gray) {
      ctx.fillStyle = 'rgba(255,150,170,.30)';
      [-1, 1].forEach(function (dirS) {
        ctx.fillRect(Math.round(x + dirS * (ex + ew * .5)) - 4, Math.round(ey + eh * .55), 8, 6);
      });
    }

    if (!o.noWeapon) drawHat(ctx, info.hat, x, y0 - d - 2, r, info, 'voxel');
    if (!o.noWeapon) drawCloth(ctx, info.cloth === 'cape' ? 'none' : info.cloth, x, y0, r, info, 'voxel');

    if (!o.noWeapon) {
      var L = r * 1.55 * (o.weaponScale || 1);
      ctx.save();
      ctx.translate(Math.round(x + w * .52), Math.round(y0 + h * .34));
      drawWeapon(ctx, info.weapon.cls, gray ? 'stone' : info.weapon.mat, L, 'voxel');
      ctx.restore();
    }
    ctx.restore();
  }

  /* ============================================================
   * 哥布林：胖瘦高矮 + 表情 + 服装 + 武器
   * ============================================================ */
  /* ============================================================
   * 低多边形史莱姆（面片平涂 + 可见棱边）
   * 低多边形 / 极简几何 3D 两个风格共用
   * ============================================================ */
  function lowpolySlime(ctx, x, y, r, level, o) {
    o = o || {};
    var info = SG.slimeInfo(level);
    var deco = o.deco || {};
    var gray = !!o.gray;
    var dim = o.dim || 0;
    var dir = o.dir || 1;
    var sat = deco.sat || 0;
    var c1 = gray ? '#E4DFD6' : soften(saturate(info.c1, sat), dim);
    var c2 = gray ? '#B6B0A4' : soften(saturate(info.c2, sat), dim);
    var c3 = gray ? '#787064' : soften(saturate(info.c3, sat), dim);
    var inkCol = gray ? '#6E675C' : (deco.ink || darken(c3, .28));
    var edgeW = deco.inkW ? Math.max(.8, r * deco.inkW / 26) : Math.max(.8, r * .028);

    var bw, bh;
    switch (info.shape) {
      case 'egg': bw = r * .86; bh = r * 1.02; break;
      case 'wide': bw = r * 1.12; bh = r * .82; break;
      case 'tall': bw = r * .78; bh = r * 1.12; break;
      case 'royal': bw = r * 1.06; bh = r * .98; break;
      default: bw = r * 1.0; bh = r * .94;
    }
    var wob = o.t ? Math.sin(o.t * 2.6 + level) * .018 : 0;
    bh *= 1 + wob;

    var N = deco.faces || 10;
    var prof = N <= 7
      ? [[-1, .58], [-.90, -.34], [-.18, -.99], [.62, -.80], [.96, .10], [.62, 1.0], [-.62, 1.0]]
      : [[-1, .60], [-.97, -.10], [-.70, -.72], [-.22, -.99], [.32, -.95],
         [.78, -.66], [.97, -.06], [1, .60], [.55, 1.0], [-.55, 1.0]];
    var pts = [];
    for (var i = 0; i < N; i++) {
      pts.push([x + prof[i][0] * bw, y + prof[i][1] * bh]);
    }

    ctx.save();
    if (deco.glow) {
      var gb = ctx.createRadialGradient(x, y, r * .2, x, y, bw * 1.9);
      gb.addColorStop(0, rgbaOf(c2, .26 * deco.glow));
      gb.addColorStop(1, rgbaOf(c2, 0));
      ctx.fillStyle = gb; ctx.fillRect(x - bw * 2, y - bh * 2, bw * 4, bh * 4);
    }
    // 软阴影（极简几何 3D 用柔和大投影）
    ctx.beginPath();
    ctx.ellipse(x, y + bh * 1.02, bw * .72, bh * (deco.shadowY ? .18 : .14), 0, 0, Math.PI * 2);
    ctx.fillStyle = rgbaOf('#5A5040', deco.shadowY ? .16 : .13);
    ctx.fill();

    // 三角面扇
    var cx = x, cy = y + bh * .16;
    for (var k = 0; k < N; k++) {
      var a = pts[k], b = pts[(k + 1) % N];
      var mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy;
      // 光源在左上：法线近似 → 明度
      var lit = .5 + .5 * Math.max(-1, Math.min(1, (mx * -.6 + my * -.8) / (bw * .9)));
      var col;
      if (lit > .72) col = lighten(c2, .26 * (lit - .72) / .28);
      else if (lit > .42) col = c2;
      else col = darken(c2, .10 + (0.42 - lit) * .34);
      poly(ctx, [a, b, [cx, cy]]);
      ctx.fillStyle = col; ctx.fill();
      ctx.strokeStyle = rgbaOf(inkCol, .38);
      ctx.lineWidth = Math.max(.8, edgeW * .7);
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    // 外轮廓
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var m = 1; m < N; m++) ctx.lineTo(pts[m][0], pts[m][1]);
    ctx.closePath();
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = edgeW;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 顶点高光（左上两个面）
    if (!gray) {
      ctx.fillStyle = rgbaOf('#FFFFFF', .34);
      poly(ctx, [pts[2], pts[3], [cx, cy]]); ctx.fill();
      ctx.fillStyle = rgbaOf('#FFFFFF', .22);
      poly(ctx, [pts[1], pts[2], [cx, cy]]); ctx.fill();
    }

    if (!o.noWeapon) drawCloth(ctx, info.cloth === 'cape' ? 'none' : info.cloth, x, y, r, info, 'soft');
    if (deco.face === 'ink') drawFaceInk(ctx, x, y, r * .94, info, dir, gray, deco);
    else if (deco.face === 'paper') drawFacePaper(ctx, x, y, r * .94, info, dir, gray, deco);
    else drawFaceSoft(ctx, x, y, r * .94, info, dir, gray, deco);
    if (!o.noWeapon) drawHat(ctx, info.hat, x, y - bh * .96, r * .92, info, 'soft');
    if (!o.noWeapon) {
      var cls = info.weapon.cls;
      var wk = o.weaponScale || 1;
      var L = r * 1.28 * wk;
      ctx.save();
      ctx.translate(x + bw * 1.0, y + bh * .5);
      ctx.rotate(.22);
      drawWeapon(ctx, cls, gray ? 'stone' : info.weapon.mat, L, 'soft');
      ctx.restore();
    }
    ctx.restore();
  }

  function goblinSoft(ctx, x, y, r, ent, t, deco) {
    var ty = ent.type || ent;
    deco = deco || {};
    var sk = ty.skin || ['#A8DE72', '#5E9B36'];
    var skin = [saturate(sk[0], deco.sat || 0), saturate(sk[1], deco.sat || 0)];
    var inkCol = deco.ink || null;
    var walk = ent.walk || 0;
    var hurt = (ent.hurt || 0) > 0;
    var body = ty.body || 'normal';
    var bob = Math.sin(walk * 1.6) * r * .05;

    var bw, bh, hw, hh;
    switch (body) {
      case 'slim': bw = r * .42; bh = r * .82; hw = r * .52; hh = r * .58; break;
      case 'fat': bw = r * .74; bh = r * .62; hw = r * .60; hh = r * .60; break;
      case 'tall': bw = r * .50; bh = r * .96; hw = r * .52; hh = r * .56; break;
      case 'short': bw = r * .60; bh = r * .48; hw = r * .62; hh = r * .60; break;
      default: bw = r * .56; bh = r * .70; hw = r * .56; hh = r * .58;
    }
    // 风格体型比例：同一只哥布林在不同画风里高矮胖瘦不同
    if (deco.prop) {
      bw *= deco.prop[0] || 1;
      bh *= deco.prop[1] || 1;
      hw *= (0.55 + (deco.prop[0] || 1) * 0.45);
      hh *= (0.7 + (deco.prop[1] || 1) * 0.3);
    }
    var headY = y - r * .34 + bob, bodyY = y + r * .46;
    var skinD = skin[1], skinL = skin[0];
    var outfit = deco.outfit || ty.outfit || '#B98B5E';

    ctx.save();
    if (deco.charFilter) ctx.filter = deco.charFilter;
    // 影子
    ctx.beginPath(); ctx.ellipse(x, y + r * .92, r * .62, r * .14, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(60,50,40,.16)'; ctx.fill();

    // 披风
    if (ty.acc === 'cape' || ty.acc === 'wings') {
      ctx.beginPath();
      ctx.moveTo(x - bw * .9, bodyY - bh * .2);
      ctx.quadraticCurveTo(x - bw * 1.6, bodyY + bh * .7, x - bw * .7, bodyY + bh * .9);
      ctx.lineTo(x + bw * .7, bodyY + bh * .9);
      ctx.quadraticCurveTo(x + bw * 1.6, bodyY + bh * .7, x + bw * .9, bodyY - bh * .2);
      ctx.closePath();
      ctx.fillStyle = ty.acc === 'wings' ? '#7A3A2E' : '#7A3E8C';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 2; ctx.stroke();
    }

    // 腿
    ctx.strokeStyle = darken(skinD, .18); ctx.lineWidth = Math.max(3, r * .12); ctx.lineCap = 'round';
    [-1, 1].forEach(function (d) {
      ctx.beginPath();
      ctx.moveTo(x + d * bw * .45, bodyY + bh * .3);
      ctx.lineTo(x + d * bw * .5, y + r * .8);
      ctx.stroke();
    });

    // 纸片身体：先垫一层偏移的深色纸片（纸剧场）
    if (deco.body === 'paper') {
      ctx.save();
      ctx.translate(r * .07, r * .12);
      rr(ctx, x - bw, bodyY - bh * .35, bw * 2, bh * 1.2, r * .10);
      ctx.fillStyle = rgbaOf(darken(outfit, .38), .55);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(-r * .035, -r * .03);
      rr(ctx, x - bw, bodyY - bh * .35, bw * 2, bh * 1.2, r * .12);
      ctx.fillStyle = lighten(outfit, .12);
      ctx.fill();
      ctx.restore();
    }
    // 身体（衣服）
    if (deco.sticker) {
      rr(ctx, x - bw, bodyY - bh * .35, bw * 2, bh * 1.2, r * .12);
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = deco.sticker * 2; ctx.stroke();
    }
    rr(ctx, x - bw, bodyY - bh * .35, bw * 2, bh * 1.2, r * .12);
    ctx.fillStyle = outfit; ctx.fill();
    ctx.strokeStyle = inkCol ? rgbaOf(inkCol, .55) : 'rgba(0,0,0,.18)';
    ctx.lineWidth = inkCol ? Math.max(2, r * .035) : 2; ctx.stroke();
    // 腰带
    ctx.fillStyle = darken(ty.outfit || '#B98B5E', .18);
    ctx.fillRect(x - bw, bodyY + bh * .35, bw * 2, Math.max(3, r * .08));

    // 手臂
    ctx.strokeStyle = skinD; ctx.lineWidth = Math.max(3.5, r * .15); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - bw * .9, bodyY - bh * .1);
    ctx.lineTo(x - bw * 1.25, bodyY + bh * .4);
    ctx.stroke();

    // 耳朵（在头后面）
    [-1, 1].forEach(function (d) {
      if (deco.body === 'paper') {
        // 纸片耳朵：一枚三角纸片 + 偏移硬投影（坐标是绝对坐标，不能 translate）
        poly(ctx, [[x + d * hw * .74 + 3, headY - hh * .10 + 4],
                   [x + d * hw * 1.84 + 3, headY - hh * .48 + 4],
                   [x + d * hw * 1.0 + 3, headY + hh * .22 + 4]]);
        ctx.fillStyle = rgbaOf(darken(skinD, .32), .45); ctx.fill();
        poly(ctx, [[x + d * hw * .74, headY - hh * .10],
                   [x + d * hw * 1.84, headY - hh * .48],
                   [x + d * hw * 1.0, headY + hh * .22]]);
        ctx.fillStyle = skin[0]; ctx.fill();
        if (deco.inkW !== 0) {
          ctx.strokeStyle = inkCol || darken(skinD, .15);
          ctx.lineWidth = Math.max(1.4, r * .022); ctx.stroke();
        }
        return;
      }
      ctx.beginPath();
      ctx.moveTo(x + d * hw * .8, headY - hh * .1);
      ctx.quadraticCurveTo(x + d * hw * 2.0, headY - hh * .55, x + d * hw * 1.95, headY - hh * .02);
      ctx.quadraticCurveTo(x + d * hw * 1.5, headY + hh * .2, x + d * hw * .8, headY + hh * .22);
      ctx.closePath();
      ctx.fillStyle = skin[0]; ctx.fill();
      ctx.strokeStyle = darken(skinD, .15); ctx.lineWidth = 1.8; ctx.stroke();
      // 耳内
      ctx.beginPath();
      ctx.ellipse(x + d * hw * 1.3, headY + hh * .02, hw * .3, hh * .14, d * .3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(200,120,120,.35)'; ctx.fill();
    });

    // 头（纸片风格用 10 边剪影，其他用椭圆）
    function headPath() {
      ctx.beginPath();
      if (deco.body === 'paper') {
        var pts = [];
        for (var a2 = 0; a2 < 8; a2++) {
          var ang = -Math.PI / 2 + a2 * Math.PI * 2 / 8;
          var rr2 = a2 % 2 ? 1.07 : .93;
          pts.push([x + Math.cos(ang) * hw * rr2, headY + Math.sin(ang) * hh * rr2]);
        }
        poly(ctx, pts);
      } else {
        ctx.ellipse(x, headY, hw, hh, 0, 0, Math.PI * 2);
      }
    }
    headPath();
    if (deco.sticker) {
      headPath();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = deco.sticker * 2;
      ctx.lineJoin = 'round';
      ctx.stroke();
      headPath();
    }
    if (deco.fill === 'flat' || deco.fill === 'paper') {
      ctx.fillStyle = skinL; ctx.fill();
      // 平涂：下半块压一档暗色，模拟硬光
      ctx.save(); ctx.clip();
      ctx.fillStyle = rgbaOf(skinD, .55);
      ctx.beginPath(); ctx.ellipse(x + hw * .1, headY + hh * .55, hw * 1.2, hh * .8, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.restore();
    } else {
      var hg = ctx.createLinearGradient(x - hw, headY - hh, x + hw * .6, headY + hh);
      hg.addColorStop(0, skinL); hg.addColorStop(1, skinD);
      ctx.fillStyle = hg; ctx.fill();
    }
    if (deco.inkW !== 0) {
      ctx.strokeStyle = inkCol || darken(skinD, .2);
      ctx.lineWidth = inkCol ? Math.max(2, r * .042) : Math.max(1.6, r * .026);
      ctx.stroke();
    }

    // 鼻子
    ctx.beginPath();
    ctx.ellipse(x + hw * .06, headY + hh * .18, hw * .2, hh * .19, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(skinL, .04); ctx.fill();
    ctx.strokeStyle = darken(skinD, .12); ctx.lineWidth = 1.4; ctx.stroke();

    // 眼睛（软萌大眼 / 墨点 / 纸片圆点 · 按画风语法）
    var ex = hw * .44, ey = headY - hh * .12;
    var ew = hw * .3, eh = hh * .34;
    var eyeInk = deco.ink || '#2E2A20';
    if (deco.face === 'ink') {
      [-1, 1].forEach(function (d) {
        ctx.beginPath();
        ctx.ellipse(x + d * ex, ey, ew * .84, eh * .98, 0, 0, Math.PI * 2);
        ctx.fillStyle = eyeInk; ctx.fill();
        ctx.beginPath();
        ctx.arc(x + d * ex - ew * .30, ey - eh * .28, ew * .24, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF'; ctx.fill();
        ctx.strokeStyle = eyeInk; ctx.lineWidth = Math.max(2, r * .055); ctx.lineCap = 'round';
        ctx.beginPath();
        if (ty.expr === 'angry') {
          ctx.moveTo(x + d * (ex + ew * .95), ey - eh * 1.32);
          ctx.lineTo(x + d * (ex - ew * .62), ey - eh * .84);
        } else if (ty.expr === 'wink' && d > 0) {
          ctx.arc(x + d * ex, ey - eh * .1, ew * .78, Math.PI * .12, Math.PI * .88);
        } else {
          ctx.moveTo(x + d * (ex - ew * .72), ey - eh * 1.26);
          ctx.quadraticCurveTo(x + d * ex, ey - eh * 1.52, x + d * (ex + ew * .72), ey - eh * 1.18);
        }
        ctx.stroke();
      });
    } else if (deco.face === 'paper') {
      ctx.fillStyle = rgbaOf(deco.blush || '#C8847E', .30);
      ctx.beginPath(); ctx.ellipse(x - hw * .74, headY + hh * .28, hw * .22, hh * .11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + hw * .74, headY + hh * .28, hw * .22, hh * .11, 0, 0, Math.PI * 2); ctx.fill();
      [-1, 1].forEach(function (d) {
        ctx.beginPath();
        ctx.arc(x + d * ex, ey, ew * .36, 0, Math.PI * 2);
        ctx.fillStyle = eyeInk; ctx.fill();
        ctx.beginPath();
        ctx.arc(x + d * ex - ew * .12, ey - eh * .12, ew * .13, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fill();
      });
    } else if (ty.expr === 'sleepy') {
      ctx.strokeStyle = '#2E2A20'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      [-1, 1].forEach(function (d) {
        ctx.beginPath(); ctx.arc(x + d * ex, ey + 2, ew * .8, Math.PI * .1, Math.PI * .9); ctx.stroke();
      });
    } else {
      [-1, 1].forEach(function (d) {
        ctx.beginPath(); ctx.ellipse(x + d * ex, ey, ew, eh, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFF6E2'; ctx.fill();
        ctx.strokeStyle = '#3A3028'; ctx.lineWidth = 1.6; ctx.stroke();
        // 瞳孔朝左（看史莱姆）
        ctx.beginPath(); ctx.arc(x + d * ex - ew * .35, ey + eh * .1, ew * .48, 0, Math.PI * 2);
        ctx.fillStyle = ty.expr === 'angry' ? '#B03030' : '#2E2A20'; ctx.fill();
        ctx.beginPath(); ctx.arc(x + d * ex - ew * .48, ey - eh * .2, ew * .18, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF'; ctx.fill();
        // 怒眉
        if (ty.expr === 'angry') {
          ctx.strokeStyle = '#3A3028'; ctx.lineWidth = Math.max(2.4, r * .09); ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x + d * (ex + ew), ey - eh * 1.05);
          ctx.lineTo(x + d * (ex - ew * .7), ey - eh * .62);
          ctx.stroke();
        } else if (ty.expr === 'wink' && d > 0) {
          ctx.strokeStyle = '#3A3028'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(x + d * ex, ey, ew * .7, Math.PI * .2, Math.PI * .8); ctx.stroke();
        }
      });
    }

    // 嘴 + 尖牙（同样按画风语法）
    var my = headY + hh * .46;
    if (deco.face === 'ink') {
      ctx.strokeStyle = eyeInk; ctx.lineWidth = Math.max(1.8, r * .055); ctx.lineCap = 'round';
      ctx.beginPath();
      if (ty.expr === 'grin') {
        ctx.moveTo(x - hw * .24, my - hh * .02);
        ctx.quadraticCurveTo(x, my + hh * .18, x + hw * .24, my - hh * .02);
      } else if (ty.expr === 'angry') {
        ctx.moveTo(x - hw * .18, my + hh * .04);
        ctx.quadraticCurveTo(x, my - hh * .06, x + hw * .18, my + hh * .04);
      } else {
        ctx.moveTo(x - hw * .14, my);
        ctx.quadraticCurveTo(x, my + hh * .10, x + hw * .14, my);
      }
      ctx.stroke();
    } else if (deco.face === 'paper') {
      ctx.strokeStyle = eyeInk; ctx.lineWidth = Math.max(1.4, r * .042); ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - hw * .11, my - hh * .02);
      ctx.quadraticCurveTo(x, my + hh * .08, x + hw * .11, my - hh * .02);
      ctx.stroke();
    } else {
    var my = headY + hh * .46;
    ctx.fillStyle = '#5A2F30';
    if (ty.expr === 'grin') {
      ctx.beginPath();
      ctx.moveTo(x - hw * .34, my);
      ctx.quadraticCurveTo(x, my + hh * .2, x + hw * .34, my);
      ctx.closePath(); ctx.fill();
      // 牙
      ctx.fillStyle = '#FFF6E2';
      poly(ctx, [[x - hw * .26, my + 1], [x - hw * .16, my + 1], [x - hw * .21, my + hh * .12]]); ctx.fill();
      poly(ctx, [[x + hw * .16, my + 1], [x + hw * .26, my + 1], [x + hw * .21, my + hh * .12]]); ctx.fill();
    } else if (ty.expr === 'angry') {
      ctx.beginPath(); ctx.ellipse(x, my + 2, hw * .26, hh * .13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF6E2';
      poly(ctx, [[x - hw * .2, my - 4], [x - hw * .1, my - 4], [x - hw * .15, my + 4]]); ctx.fill();
      poly(ctx, [[x + hw * .1, my - 4], [x + hw * .2, my - 4], [x + hw * .15, my + 4]]); ctx.fill();
    } else if (ty.expr === 'wink') {
      ctx.strokeStyle = '#5A2F30'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, my, hw * .2, Math.PI * .15, Math.PI * .85); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(x, my - hw * .06, hw * .2, Math.PI * .12, Math.PI * .88); ctx.stroke();
    }
    }

    // 帽子
    var hats = {
      straw: function () {
        ctx.beginPath(); ctx.ellipse(x, headY - hh * .78, hw * 1.5, hh * .3, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#E8CB84'; ctx.fill(); ctx.strokeStyle = '#B08D45'; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x, headY - hh * 1.0, hw * .8, hh * .34, 0, Math.PI, Math.PI * 2);
        ctx.fillStyle = '#F2DA9E'; ctx.fill(); ctx.stroke();
      },
      hood: function () {
        ctx.beginPath(); ctx.arc(x, headY, hw * 1.12, Math.PI * 1.05, Math.PI * 1.95);
        ctx.fillStyle = '#4F7D46'; ctx.fill(); ctx.strokeStyle = '#2E4D28'; ctx.lineWidth = 2; ctx.stroke();
      },
      helmet: function () {
        ctx.beginPath(); ctx.arc(x, headY + hh * .1, hw * 1.02, Math.PI, Math.PI * 2);
        ctx.fillStyle = '#C7D0DA'; ctx.fill(); ctx.strokeStyle = '#77838F'; ctx.lineWidth = 2.2; ctx.stroke();
        ctx.fillStyle = '#8E99A6'; ctx.fillRect(x - hw * 1.02, headY, hw * 2.04, hh * .14);
      },
      knight: function () {
        ctx.beginPath(); ctx.arc(x, headY + hh * .05, hw * 1.06, Math.PI, Math.PI * 2);
        ctx.fillStyle = '#AEB7C0'; ctx.fill(); ctx.strokeStyle = '#6C7783'; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.fillStyle = '#6C7783'; ctx.fillRect(x - hw * 1.06, headY - hh * .02, hw * 2.12, hh * .16);
        // 面甲缝
        ctx.fillStyle = '#3B434C';
        ctx.fillRect(x - hw * .6, headY + hh * .16, hw * 1.2, 3);
      },
      horn: function () {
        [-1, 1].forEach(function (d) {
          ctx.beginPath();
          ctx.moveTo(x + d * hw * .5, headY - hh * .62);
          ctx.quadraticCurveTo(x + d * hw * 1.1, headY - hh * 1.3, x + d * hw * .8, headY - hh * 1.55);
          ctx.quadraticCurveTo(x + d * hw * .8, headY - hh * 1.1, x + d * hw * .3, headY - hh * .7);
          ctx.closePath();
          ctx.fillStyle = '#F0E2C8'; ctx.fill(); ctx.strokeStyle = '#B09A72'; ctx.lineWidth = 1.8; ctx.stroke();
        });
      },
      crown: function () {
        poly(ctx, [[x - hw * .8, headY - hh * .72], [x - hw * .8, headY - hh * 1.3], [x - hw * .38, headY - hh * 1.02],
          [x, headY - hh * 1.55], [x + hw * .38, headY - hh * 1.02], [x + hw * .8, headY - hh * 1.3], [x + hw * .8, headY - hh * .72]]);
        ctx.fillStyle = '#F2C14E'; ctx.fill(); ctx.strokeStyle = '#B98A18'; ctx.lineWidth = 2.4; ctx.stroke();
      },
      wizard: function () {
        ctx.beginPath(); ctx.ellipse(x, headY - hh * .78, hw * 1.3, hh * .26, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#6B5AA8'; ctx.fill(); ctx.strokeStyle = '#3E3366'; ctx.lineWidth = 2; ctx.stroke();
        poly(ctx, [[x - hw * .78, headY - hh * .8], [x + hw * .78, headY - hh * .8], [x + hw * .2, headY - hh * 2.0]]);
        ctx.fillStyle = '#7C69BC'; ctx.fill(); ctx.strokeStyle = '#3E3366'; ctx.lineWidth = 2; ctx.stroke();
      },
      visor: function () {
        ctx.fillStyle = '#5B6470';
        ctx.fillRect(x - hw * 1.02, headY - hh * .7, hw * 2.04, hh * .34);
        ctx.strokeStyle = '#2E343C'; ctx.lineWidth = 2; ctx.strokeRect(x - hw * 1.02, headY - hh * .7, hw * 2.04, hh * .34);
        ctx.fillStyle = '#E04545';
        ctx.fillRect(x - hw * .6, headY - hh * .58, hw * .55, hh * .12);
        ctx.fillRect(x + hw * .06, headY - hh * .58, hw * .55, hh * .12);
      },
      horncrown: function () {
        [-1, 1].forEach(function (d) {
          poly(ctx, [[x + d * hw * .3, headY - hh * .8], [x + d * hw * .95, headY - hh * 1.7], [x + d * hw * .95, headY - hh * .8]]);
          ctx.fillStyle = '#3E3352'; ctx.fill(); ctx.strokeStyle = '#1E1730'; ctx.lineWidth = 2; ctx.stroke();
        });
        ctx.fillStyle = '#8B3A66';
        ctx.fillRect(x - hw * .8, headY - hh * .86, hw * 1.6, hh * .14);
      },
      dragon: function () {
        [-1, 1].forEach(function (d) {
          poly(ctx, [[x + d * hw * .3, headY - hh * .7], [x + d * hw * .7, headY - hh * 1.9], [x + d * hw * 1.0, headY - hh * .7]]);
          ctx.fillStyle = '#C9A227'; ctx.fill(); ctx.strokeStyle = '#8A6C12'; ctx.lineWidth = 2; ctx.stroke();
        });
        ctx.fillStyle = '#8C3A2E';
        ctx.fillRect(x - hw * .9, headY - hh * .84, hw * 1.8, hh * .12);
      },
      plume: function () {
        ctx.fillStyle = '#C77B4A'; ctx.fillRect(x - hw * .9, headY - hh * .82, hw * 1.8, hh * .18);
        ctx.fillStyle = '#E04E4E';
        poly(ctx, [[x, headY - hh * .95], [x + hw * .34, headY - hh * 1.6], [x + hw * .5, headY - hh * .95]]); ctx.fill();
      },
      band: function () {
        ctx.fillStyle = '#D9604F';
        ctx.fillRect(x - hw * 1.0, headY - hh * .58, hw * 2.0, hh * .14);
      },
      goggles: function () {
        ctx.strokeStyle = '#6B5A48'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x - hw * .44, headY - hh * .18, hw * .34, 0, Math.PI * 2);
        ctx.arc(x + hw * .44, headY - hh * .18, hw * .34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(140,220,255,.45)';
        ctx.beginPath(); ctx.arc(x - hw * .44, headY - hh * .18, hw * .28, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + hw * .44, headY - hh * .18, hw * .28, 0, Math.PI * 2); ctx.fill();
      }
    };
    var prevGear = ctx.filter;
    if (deco.gearFilter) ctx.filter = deco.gearFilter;
    if (hats[ty.hat]) hats[ty.hat]();

    // 武器
    if (ty.gear) {
      ctx.save();
      ctx.translate(x + bw * 1.18, bodyY + bh * .2);
      ctx.rotate(.22 + (ty.gear === 'shield' || ty.gear === 'ironshield' ? .18 : 0));
      drawWeapon(ctx, ty.gear, gearMat(ty.gear), r * 1.25, deco.mode || 'soft');
      ctx.filter = prevGear;
      ctx.restore();
      // 手臂到武器
      ctx.strokeStyle = skinD; ctx.lineWidth = Math.max(3, r * .13); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + bw * .85, bodyY); ctx.lineTo(x + bw * 1.15, bodyY + bh * .28); ctx.stroke();
    }

    // 受伤闪白
    if (hurt) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }

  function gearMat(gear) {
    var map = {
      club: 'wood', spear: 'wood', bow: 'wood', staff: 'wood', fork: 'iron',
      blade: 'steel', shield: 'candy', ironshield: 'iron', axe: 'iron', hammer: 'iron',
      gun: 'dark', cannon: 'dark', scythe: 'dark', sword: 'steel', steelshield: 'steel'
    };
    return map[gear] || 'iron';
  }

  function goblinPixel(ctx, x, y, r, ent, t, deco) {
    var ty = ent.type || ent;
    deco = deco || {};
    var skin = [saturate((ty.skin || ['#A8DE72', '#5E9B36'])[0], deco.sat || 0),
                saturate((ty.skin || ['#A8DE72', '#5E9B36'])[1], deco.sat || 0)];
    var ink = deco.ink || '#241C34';
    var body = ty.body || 'normal';
    var bw, bh, hw, hh;
    switch (body) {
      case 'slim': bw = r * .34; bh = r * .74; hw = r * .46; hh = r * .52; break;
      case 'fat': bw = r * .66; bh = r * .56; hw = r * .56; hh = r * .54; break;
      case 'tall': bw = r * .42; bh = r * .88; hw = r * .46; hh = r * .5; break;
      case 'short': bw = r * .54; bh = r * .44; hw = r * .56; hh = r * .54; break;
      default: bw = r * .48; bh = r * .62; hw = r * .5; hh = r * .52;
    }
    if (deco.prop) {
      bw *= deco.prop[0] || 1; bh *= deco.prop[1] || 1;
      hw *= (0.55 + (deco.prop[0] || 1) * 0.45);
      hh *= (0.7 + (deco.prop[1] || 1) * 0.3);
    }
    var headY = y - r * .36, bodyY = y + r * .42;
    var q = Math.max(2, Math.round(r / 12));

    ctx.save();
    if (deco.charFilter) ctx.filter = deco.charFilter;
    ctx.fillStyle = 'rgba(40,32,24,.18)';
    ctx.fillRect(x - r * .6, y + r * .8, r * 1.2, q);

    // 身体
    ctx.fillStyle = ink;
    ctx.fillRect(x - bw - q, bodyY - bh * .4 - q, bw * 2 + q * 2, bh * 1.2 + q * 2);
    ctx.fillStyle = ty.outfit || '#B98B5E';
    ctx.fillRect(x - bw, bodyY - bh * .4, bw * 2, bh * 1.2);
    // 腿
    ctx.fillStyle = darken(skin[1], .2);
    [-1, 1].forEach(function (d) {
      ctx.fillRect(x + d * bw * .5 - q, bodyY + bh * .7, q * 2, r * .3);
    });
    // 耳朵
    [-1, 1].forEach(function (d) {
      ctx.fillStyle = ink;
      poly(ctx, [[x + d * hw * .8, headY - q], [x + d * hw * 2.1, headY - hh * .5], [x + d * hw * .8, headY + hh * .3]]);
      ctx.fill();
      ctx.fillStyle = skin[0];
      poly(ctx, [[x + d * hw * .85, headY], [x + d * hw * 1.95, headY - hh * .45], [x + d * hw * .85, headY + hh * .25]]);
      ctx.fill();
    });
    // 头
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.ellipse(x, headY, hw + q, hh + q, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, headY, hw, hh, 0, 0, Math.PI * 2);
    ctx.fillStyle = skin[0]; ctx.fill();
    // 下半脸阴影
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, headY, hw, hh, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = skin[1]; ctx.fillRect(x - hw, headY + hh * .45, hw * 2, hh);
    ctx.restore();
    // 眼睛
    var ew = Math.max(4, Math.round(hw * .36)), eh = Math.max(4, Math.round(hh * .34));
    [-1, 1].forEach(function (d) {
      ctx.fillStyle = ink;
      ctx.fillRect(x + d * hw * .46 - ew / 2 - 1, headY - eh / 2 - 1, ew + 2, eh + 2);
      ctx.fillStyle = '#FFF6E2';
      ctx.fillRect(x + d * hw * .46 - ew / 2, headY - eh / 2, ew, eh);
      ctx.fillStyle = ink;
      ctx.fillRect(x + d * hw * .46 - ew / 2, headY - eh * .1, Math.max(2, ew * .55), Math.max(2, eh * .45));
    });
    // 鼻
    ctx.fillStyle = darken(skin[0], .06);
    ctx.fillRect(x - q, headY + hh * .16, q * 2, q * 2);
    // 嘴
    ctx.fillStyle = '#5A2F30';
    ctx.fillRect(x - hw * .3, headY + hh * .5, hw * .6, q);
    if (ty.expr === 'grin') {
      ctx.fillStyle = '#FFF6E2';
      ctx.fillRect(x - hw * .22, headY + hh * .5, q, q);
      ctx.fillRect(x + hw * .12, headY + hh * .5, q, q);
    }
    // 帽子
    if (ty.hat === 'straw') {
      ctx.fillStyle = ink; ctx.fillRect(x - hw * 1.6, headY - hh * .86, hw * 3.2, q * 2);
      ctx.fillStyle = '#E8CB84'; ctx.fillRect(x - hw * 1.5, headY - hh * .82, hw * 3, q);
      ctx.fillStyle = '#F2DA9E'; ctx.fillRect(x - hw * .7, headY - hh * 1.4, hw * 1.4, hh * .6);
    } else if (ty.hat === 'crown' || ty.hat === 'horncrown') {
      ctx.fillStyle = '#F2C14E';
      for (var c = -2; c <= 2; c++) ctx.fillRect(x + c * q * 2, headY - hh * 1.2 + (c % 2 ? q : 0), q, hh * .6);
      ctx.fillRect(x - hw * .8, headY - hh * .75, hw * 1.6, q * 2);
    } else if (ty.hat === 'helmet' || ty.hat === 'knight') {
      ctx.fillStyle = ink; ctx.fillRect(x - hw * 1.1, headY - hh * 1.1, hw * 2.2, hh * .5);
      ctx.fillStyle = '#B7C0C9'; ctx.fillRect(x - hw, headY - hh * 1.05, hw * 2, hh * .4);
      ctx.fillStyle = '#8E99A6'; ctx.fillRect(x - hw, headY - hh * .78, hw * 2, q);
    } else if (ty.hat === 'hood') {
      ctx.fillStyle = '#3E6B36';
      ctx.fillRect(x - hw * 1.1, headY - hh * 1.1, hw * 2.2, hh * .55);
    } else if (ty.hat === 'wizard') {
      ctx.fillStyle = '#6B5AA8'; ctx.fillRect(x - hw * 1.2, headY - hh * .9, hw * 2.4, q * 2);
      poly(ctx, [[x - hw * .8, headY - hh * .9], [x + hw * .8, headY - hh * .9], [x, headY - hh * 2.0]]);
      ctx.fill();
    }
    // 武器
    if (ty.gear) {
      ctx.save();
      ctx.translate(Math.round(x + bw * 1.3), Math.round(bodyY + bh * .2));
      drawWeapon(ctx, ty.gear, gearMat(ty.gear), r * 1.3, 'pixel');
      ctx.restore();
    }
    ctx.restore();
  }

  function goblinVoxel(ctx, x, y, r, ent, t, deco) {
    var ty = ent.type || ent;
    deco = deco || {};
    var skin = [saturate((ty.skin || ['#A8DE72', '#5E9B36'])[0], deco.sat || 0),
                saturate((ty.skin || ['#A8DE72', '#5E9B36'])[1], deco.sat || 0)];
    var ink = '#26201A';
    var body = ty.body || 'normal';
    var bw, bh, hw, hh;
    switch (body) {
      case 'slim': bw = r * .34; bh = r * .70; hw = r * .44; hh = r * .48; break;
      case 'fat': bw = r * .66; bh = r * .52; hw = r * .54; hh = r * .50; break;
      case 'tall': bw = r * .40; bh = r * .86; hw = r * .44; hh = r * .46; break;
      case 'short': bw = r * .52; bh = r * .42; hw = r * .54; hh = r * .50; break;
      default: bw = r * .46; bh = r * .58; hw = r * .48; hh = r * .48;
    }
    if (deco.prop) {
      bw *= deco.prop[0] || 1; bh *= deco.prop[1] || 1;
      hw *= (0.55 + (deco.prop[0] || 1) * 0.45);
      hh *= (0.7 + (deco.prop[1] || 1) * 0.3);
    }
    var headY = y - r * .36, bodyY = y + r * .40;
    var d = r * .2;

    ctx.save();
    if (deco.charFilter) ctx.filter = deco.charFilter;
    ctx.fillStyle = 'rgba(30,30,30,.22)';
    ctx.fillRect(x - r * .6, y + r * .78, r * 1.2, Math.max(4, r * .14));

    // 身体方块
    cube(ctx, x, bodyY - bh * .35, bw * 2, bh * 1.1, d, lighten(ty.outfit || '#B98B5E', .24), ty.outfit || '#B98B5E', darken(ty.outfit || '#B98B5E', .26), ink);
    // 腿
    ctx.fillStyle = darken(skin[1], .24);
    [-1, 1].forEach(function (s) {
      ctx.fillRect(x + s * bw * .55 - r * .09, bodyY + bh * .62, r * .18, r * .28);
    });
    // 头
    cube(ctx, x, headY - hh * .8, hw * 2, hh * 1.7, d, lighten(skin[0], .22), skin[0], darken(skin[1], .12), ink);
    // 耳朵（方块耳）
    [-1, 1].forEach(function (s) {
      ctx.fillStyle = skin[0]; ctx.strokeStyle = ink; ctx.lineWidth = 2;
      ctx.fillRect(s < 0 ? x - hw * 2.0 : x + hw, headY - hh * .35, hw * 1.0, hh * .5);
      ctx.strokeRect(s < 0 ? x - hw * 2.0 : x + hw, headY - hh * .35, hw * 1.0, hh * .5);
    });
    // 眼睛
    var ew = Math.max(5, Math.round(hw * .34)), eh = Math.max(5, Math.round(hh * .34));
    [-1, 1].forEach(function (s) {
      ctx.fillStyle = ink;
      ctx.fillRect(x + s * hw * .48 - ew / 2 - 1, headY - eh / 2 - 1, ew + 2, eh + 2);
      ctx.fillStyle = '#F7F3E8';
      ctx.fillRect(x + s * hw * .48 - ew / 2, headY - eh / 2, ew, eh);
      ctx.fillStyle = ty.expr === 'angry' ? '#B03030' : '#2A241C';
      ctx.fillRect(x + s * hw * .48 - ew / 2, headY - eh * .05, Math.max(2, ew * .55), Math.max(2, eh * .5));
    });
    // 鼻
    ctx.fillStyle = darken(skin[0], .08);
    ctx.fillRect(x - r * .06, headY + hh * .18, r * .12, r * .12);
    // 嘴
    ctx.fillStyle = '#5A2F30';
    ctx.fillRect(x - hw * .3, headY + hh * .52, hw * .6, Math.max(3, r * .08));
    // 帽子
    if (ty.hat === 'crown' || ty.hat === 'horncrown') {
      ctx.fillStyle = '#F2C14E';
      for (var c = -1; c <= 1; c++) {
        ctx.fillRect(x + c * hw * .5 - r * .06, headY - hh * 1.35 + (c === 0 ? -r * .1 : 0), r * .12, r * .3);
      }
      ctx.fillRect(x - hw * .85, headY - hh * .95, hw * 1.7, r * .1);
    } else if (ty.hat === 'helmet' || ty.hat === 'knight') {
      ctx.fillStyle = '#B7C0C9';
      ctx.fillRect(x - hw * 1.05, headY - hh * 1.05, hw * 2.1, hh * .35);
      ctx.fillStyle = ink; ctx.fillRect(x - hw * 1.05, headY - hh * .78, hw * 2.1, 2);
    } else if (ty.hat === 'straw') {
      ctx.fillStyle = '#E8CB84';
      ctx.fillRect(x - hw * 1.7, headY - hh * .92, hw * 3.4, r * .12);
      ctx.fillRect(x - hw * .7, headY - hh * 1.35, hw * 1.4, r * .3);
    } else if (ty.hat === 'hood') {
      ctx.fillStyle = '#3E6B36';
      ctx.fillRect(x - hw * 1.05, headY - hh * 1.12, hw * 2.1, hh * .3);
    }
    // 武器
    if (ty.gear) {
      ctx.save();
      ctx.translate(Math.round(x + bw * 1.4), Math.round(bodyY + bh * .1));
      drawWeapon(ctx, ty.gear, gearMat(ty.gear), r * 1.3, 'voxel');
      ctx.restore();
    }
    ctx.restore();
  }

  /* ============================================================
   * 导出
   * ============================================================ */
  SG.ART = {
    soft: {
      id: 'soft',
      slime: softSlime,
      goblin: goblinSoft,
      weapon: drawWeapon,
      hat: drawHat,
      face: drawFaceSoft
    },
    pixel: {
      id: 'pixel',
      slime: pixelSlime,
      goblin: goblinPixel,
      weapon: drawWeapon,
      hat: drawHat
    },
    voxel: {
      id: 'voxel',
      slime: voxelSlime,
      goblin: goblinVoxel,
      weapon: drawWeapon,
      hat: drawHat
    },
    lowpoly: {
      id: 'lowpoly',
      slime: lowpolySlime,
      goblin: goblinSoft,
      weapon: drawWeapon,
      hat: drawHat
    }
  };

  /* 风格 id → 渲染器（按注册表里的 shape 分派，并把风格参数透传下去） */
  SG.artOf = function (styleId) {
    var st = (SG.styleById ? SG.styleById(styleId) : null);
    var deco = (st && st.art) || {};
    var shape = deco.shape || 'soft';
    var base = shape === 'pixel' ? SG.ART.pixel
      : shape === 'voxel' ? SG.ART.voxel
      : shape === 'lowpoly' ? SG.ART.lowpoly
      : SG.ART.soft;
    return {
      id: styleId,
      slime: function (ctx, x, y, r, lv, o) {
        o = o || {};
        o.deco = deco;
        return base.slime(ctx, x, y, r, lv, o);
      },
      goblin: function (ctx, x, y, r, ent, t) {
        return base.goblin(ctx, x, y, r, ent, t, deco);
      },
      weapon: drawWeapon,
      hat: drawHat
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
