/* ============================================================
 * 三画风 UI 套件（V4）
 * 治愈温馨 / 像素复古 / 方块世界 —— 全部界面元素统一从这里绘制
 * 文字阴影统一收敛：偏移 ≤1px、透明度 ≤0.22，不再糊成一片
 * ============================================================ */
(function (global) {
  'use strict';
  var SG = global.SG = global.SG || {};

  var FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif';

  /* 主题全部来自 styles.js 的注册表，新增画风不用改这里 */
  var THEME = {};
  (SG.STYLES || []).forEach(function (st) {
    var t = { id: st.id, style: st.style, dark: !!st.dark };
    for (var k in st.theme) if (Object.prototype.hasOwnProperty.call(st.theme, k)) t[k] = st.theme[k];
    THEME[st.id] = t;
  });
  if (!THEME.cozy) {   // 兜底：注册表缺失时至少能跑
    THEME.cozy = {
      id: 'cozy', radius: 16, bw: 2, style: 'soft',
      bg1: '#E6F6F2', bg2: '#CFEAE4', sky3: '#FFF5E2',
      hill1: '#D2E8C4', hill2: '#B6DCA5', hill3: '#9DCF8A', dirt: '#E8D5B6',
      panel: '#FFFDF8', panel2: '#FAF3E7', field: '#F4EDE1', slot: '#ECE2D0',
      ink: '#6A5A48', inkStrong: '#463A2E', line: 'rgba(140,120,98,.26)',
      text: '#4C4034', soft: '#8B7A64', faint: '#B6A792',
      accent: '#66BFA4', accent2: '#EE9E80', gold: '#E3B85E', blue: '#84B6D6',
      purple: '#B098D8', bad: '#D97A6A', good: '#7CBF79', white: '#FFFDF8',
      btnText: '#FFFFFF', shadow: 'rgba(78,62,46,.13)'
    };
  }

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function shade(hex, amt) {
    if (!hex || hex.charAt(0) !== '#') return hex;
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function alpha(hex, a) {
    if (!hex || hex.charAt(0) !== '#') return hex;
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function makeUI(styleId) {
    var T = THEME[styleId] || THEME.cozy;
    var U = { T: T, style: T.id, shade: shade, alpha: alpha, FONT: FONT };

    function rr(ctx, x, y, w, h, r) {
      r = Math.max(0, Math.min(r === undefined ? T.radius : r, w / 2, h / 2));
      ctx.beginPath();
      if (r <= 0.5) { ctx.rect(x, y, w, h); return; }
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    U.rr = rr;

    /* ---------- 基础矩形 ---------- */
    U.rect = function (ctx, x, y, w, h, r, fill, stroke, lw, opts) {
      opts = opts || {};
      var rad = T.style === 'hard' ? 0 : Math.min(r === undefined ? T.radius : r, 24);
      if (opts.shadow !== false) {
        if (T.style === 'soft') {
          ctx.save();
          ctx.shadowColor = 'rgba(120,100,78,.14)';
          ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
          rr(ctx, x, y, w, h, rad);
          ctx.fillStyle = fill || T.panel; ctx.fill();
          ctx.restore();
        } else if (T.style === 'hard') {
          ctx.fillStyle = 'rgba(42,32,56,.42)';
          ctx.fillRect(x + 3, y + 3, w, h);
        } else {
          ctx.fillStyle = 'rgba(30,30,30,.26)';
          ctx.fillRect(x + 3, y + 3, w, h);
        }
      }
      rr(ctx, x, y, w, h, rad);
      if (fill) {
        if (T.style === 'soft' && opts.flat !== true) {
          var g = ctx.createLinearGradient(0, y, 0, y + h);
          g.addColorStop(0, shade(fill, 8)); g.addColorStop(1, fill);
          ctx.fillStyle = g;
        } else ctx.fillStyle = fill;
        ctx.fill();
      }
      if (T.style === 'bevel' && opts.flat !== true) {
        ctx.save(); rr(ctx, x, y, w, h, rad); ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,.30)'; ctx.fillRect(x, y, w, 3);
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(x, y, 3, h);
        ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(x, y + h - 4, w, 4);
        ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fillRect(x + w - 3, y, 3, h);
        ctx.restore();
      }
      if (stroke) {
        rr(ctx, x, y, w, h, rad);
        ctx.lineWidth = lw || T.bw;
        ctx.strokeStyle = stroke; ctx.lineJoin = 'round';
        ctx.stroke();
      }
      return U;
    };

    /* ---------- 文字：阴影收紧 ---------- */
    U.txt = function (ctx, s, x, y, size, color, align, weight, shadow) {
      ctx.save();
      ctx.font = (weight || (T.style === 'soft' ? 600 : 700)) + ' ' + size + 'px ' + FONT;
      ctx.textAlign = align || 'left';
      ctx.textBaseline = 'middle';
      if (shadow !== false) {
        // 只做 1px 内收紧阴影，避免“字幕重叠”般的重影
        ctx.fillStyle = T.style === 'hard' ? 'rgba(42,32,56,.22)' : (T.style === 'bevel' ? 'rgba(0,0,0,.20)' : 'rgba(90,72,54,.13)');
        ctx.fillText(s, x + 0.8, y + 1);
      }
      ctx.fillStyle = color || T.text;
      ctx.fillText(s, x, y);
      ctx.restore();
      return U;
    };

    /* ---------- 大标题：轻微描边替代重投影 ---------- */
    U.title = function (ctx, s, x, y, size, color, align, strokeCol) {
      ctx.save();
      ctx.font = '800 ' + size + 'px ' + FONT;
      ctx.textAlign = align || 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, size * 0.16);
      ctx.strokeStyle = strokeCol || 'rgba(255,255,255,.85)';
      ctx.strokeText(s, x, y);
      ctx.fillStyle = color || T.text;
      ctx.fillText(s, x, y);
      ctx.restore();
      return U;
    };

    /* ---------- 面板 ---------- */
    U.panel = function (ctx, x, y, w, h, opts) {
      opts = opts || {};
      if (T.style === 'hard') {
        ctx.fillStyle = 'rgba(20,14,32,.42)'; ctx.fillRect(x + 5, y + 5, w, h);
        ctx.fillStyle = T.panel; ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = T.ink; ctx.lineWidth = 4; ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
        ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 2; ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
        ctx.fillStyle = T.ink;
        [[x + 7, y + 7], [x + w - 13, y + 7], [x + 7, y + h - 13], [x + w - 13, y + h - 13]].forEach(function (p) {
          ctx.fillRect(p[0], p[1], 6, 6);
        });
      } else if (T.style === 'bevel') {
        // Minecraft 石质面板：像素噪点 + 上亮下暗
        ctx.fillStyle = 'rgba(20,20,20,.26)'; ctx.fillRect(x + 5, y + 5, w, h);
        ctx.fillStyle = T.panel; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(255,255,255,.34)'; ctx.fillRect(x, y, w, 4); ctx.fillRect(x, y, 4, h);
        ctx.fillStyle = 'rgba(0,0,0,.20)'; ctx.fillRect(x, y + h - 5, w, 5); ctx.fillRect(x + w - 5, y, 5, h);
        ctx.save();
        ctx.beginPath(); ctx.rect(x + 4, y + 4, w - 8, h - 8); ctx.clip();
        ctx.fillStyle = 'rgba(0,0,0,.06)';
        for (var by = y + 6; by < y + h - 6; by += 8) {
          for (var bx = x + 4 + ((by / 8) % 2 ? 4 : 0); bx < x + w - 4; bx += 8) {
            if ((bx * 7 + by * 13) % 5 === 0) ctx.fillRect(bx, by, 4, 4);
          }
        }
        ctx.restore();
        ctx.strokeStyle = T.ink; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      } else {
        U.rect(ctx, x, y, w, h, 22, T.panel, T.line, 2);
        U.rr(ctx, x + 8, y + 8, w - 16, h - 16, 16);
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      if (opts.title) U.plaque(ctx, x + 18, y + 14, opts.title, opts.accent || T.accent);
      return U;
    };

    /* ---------- 标题缎带 ---------- */
    U.plaque = function (ctx, x, y, label, color) {
      color = color || T.accent;
      var fs = 15;
      ctx.save(); ctx.font = '700 ' + fs + 'px ' + FONT;
      var tw = ctx.measureText(label).width;
      var w = tw + 34;
      if (T.style === 'hard') {
        ctx.fillStyle = T.ink; ctx.fillRect(x, y, w + 5, 30);
        ctx.fillStyle = color; ctx.fillRect(x + 3, y + 3, w - 1, 24);
        U.txt(ctx, label, x + 3 + (w - 1) / 2, y + 16, fs, '#fff', 'center', 700, false);
      } else if (T.style === 'bevel') {
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x + 3, y + 3, w, 28);
        ctx.fillStyle = color; ctx.fillRect(x, y, w, 28);
        ctx.fillStyle = 'rgba(255,255,255,.30)'; ctx.fillRect(x, y, w, 3);
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x, y + 25, w, 3);
        ctx.strokeStyle = T.ink; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, 28);
        U.txt(ctx, label, x + w / 2, y + 15, fs, '#fff', 'center', 700, false);
      } else {
        var g = ctx.createLinearGradient(x, y, x, y + 28);
        g.addColorStop(0, shade(color, 14)); g.addColorStop(1, shade(color, -8));
        U.rr(ctx, x, y, w, 28, 14); ctx.fillStyle = g; ctx.fill();
        U.txt(ctx, label, x + w / 2, y + 15, fs, '#fff', 'center', 700, false);
      }
      ctx.restore();
      return U;
    };

    /* ---------- 按钮 ---------- */
    U.btn = function (ctx, id, x, y, w, h, label, opts) {
      opts = opts || {};
      var col = opts.disabled ? (T.style === 'soft' ? '#D9CDBC' : (T.style === 'hard' ? '#9C8FA8' : '#9A9A9A')) : (opts.color || T.accent);
      var txtCol = opts.textColor || (opts.disabled ? '#FFFDF8' : T.btnText);
      var fs = opts.size || 16;
      var rad = T.style === 'hard' ? 0 : Math.min(T.style === 'soft' ? 14 : 4, h / 2);

      if (T.style === 'hard') {
        ctx.fillStyle = 'rgba(20,14,32,.45)'; ctx.fillRect(x + 3, y + 3, w, h);
        ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x + 3, y + 3, w - 6, Math.max(3, h * .2));
        ctx.fillStyle = 'rgba(0,0,0,.20)'; ctx.fillRect(x + 3, y + h - 5, w - 6, 3);
        ctx.strokeStyle = T.ink; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
        U.txt(ctx, label, x + w / 2, y + h / 2 + 1, fs, txtCol, 'center', 700, false);
      } else if (T.style === 'bevel') {
        ctx.fillStyle = 'rgba(20,20,20,.30)'; ctx.fillRect(x + 3, y + 3, w, h);
        ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(255,255,255,.34)'; ctx.fillRect(x, y, w, 3); ctx.fillRect(x, y, 3, h);
        ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x, y + h - 4, w, 4); ctx.fillRect(x + w - 4, y, 4, h);
        ctx.strokeStyle = T.ink; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
        U.txt(ctx, label, x + w / 2, y + h / 2 + 1, fs, txtCol, 'center', 700, false);
      } else {
        if (!opts.disabled) {
          ctx.save();
          ctx.shadowColor = 'rgba(110,90,70,.18)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3;
          var g2 = ctx.createLinearGradient(0, y, 0, y + h);
          g2.addColorStop(0, shade(col, 14)); g2.addColorStop(1, shade(col, -10));
          rr(ctx, x, y, w, h, rad); ctx.fillStyle = g2; ctx.fill();
          ctx.restore();
        } else {
          var g3 = ctx.createLinearGradient(0, y, 0, y + h);
          g3.addColorStop(0, shade(col, 6)); g3.addColorStop(1, shade(col, -6));
          rr(ctx, x, y, w, h, rad); ctx.fillStyle = g3; ctx.fill();
        }
        rr(ctx, x + .5, y + .5, w - 1, h - 1, rad);
        ctx.strokeStyle = 'rgba(255,255,255,.30)'; ctx.lineWidth = 1.4; ctx.stroke();
        U.txt(ctx, label, x + w / 2, y + h / 2 + 1, fs, txtCol, 'center', 700, false);
      }
      if (id && SG.ui) SG.ui.reg(id, x, y, w, h, opts.data);
      return U;
    };

    /* ---------- 数值胶囊 ---------- */
    U.chip = function (ctx, id, x, y, w, h, mark, value, color, opts) {
      opts = opts || {};
      var icon = Math.min(h - 12, 24);
      if (T.style === 'hard') {
        ctx.fillStyle = 'rgba(20,14,32,.45)'; ctx.fillRect(x + 3, y + 3, w, h);
        ctx.fillStyle = T.white; ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = T.ink; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
      } else if (T.style === 'bevel') {
        ctx.fillStyle = 'rgba(20,20,20,.28)'; ctx.fillRect(x + 3, y + 3, w, h);
        ctx.fillStyle = T.white; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x, y, w, 3);
        ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(x, y + h - 3, w, 3);
        ctx.strokeStyle = T.ink; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      } else {
        U.rect(ctx, x, y, w, h, h / 2, T.white, T.line, 2);
      }
      // 左侧圆标
      var cx = x + 6 + icon / 2, cy = y + h / 2;
      if (T.style === 'soft') {
        ctx.beginPath(); ctx.arc(cx, cy, icon / 2, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
      } else {
        ctx.fillStyle = color; ctx.fillRect(cx - icon / 2, cy - icon / 2, icon, icon);
      }
      U.txt(ctx, mark, cx, cy + 1, Math.min(13, icon * .55), '#fff', 'center', 700, false);
      U.txt(ctx, value, x + icon + 14, cy + 1, opts.size || 15,
        (SG.shade && SG.shade(T.inkStrong, 18)) || '#3A3444', 'left', 700, false);
      /* 命中区倒序优先：先登记整块 chip，再登记右侧「+」，否则「+」会被 chip 抢走 */
      if (id && SG.ui) SG.ui.reg(id, x, y, w, h);
      if (opts.plus) {
        var pr = Math.min(h, 22) / 2;
        var pxc = x + w - pr - 5, pyc = y + h / 2;
        ctx.beginPath(); ctx.arc(pxc, pyc, pr, 0, Math.PI * 2);
        ctx.fillStyle = color; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.6; ctx.stroke();
        U.txt(ctx, '+', pxc, pyc + 1, pr * 1.5, '#fff', 'center', 800, false);
        if (SG.ui) SG.ui.reg(opts.plus, pxc - pr - 3, pyc - pr - 3, pr * 2 + 6, pr * 2 + 6);
      }
      return U;
    };

    /* ---------- 血条 ---------- */
    U.hp = function (ctx, x, y, w, h, ratio, label, col) {
      ratio = clamp01(ratio);
      var c = col || (ratio > .55 ? T.good : (ratio > .28 ? T.gold : T.bad));
      if (T.style === 'soft') {
        rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = 'rgba(110,92,74,.18)'; ctx.fill();
        if (ratio > 0) {
          var g = ctx.createLinearGradient(0, y, 0, y + h);
          g.addColorStop(0, shade(c, 22)); g.addColorStop(1, shade(c, -6));
          rr(ctx, x + 1.5, y + 1.5, Math.max(2, (w - 3) * ratio), h - 3, (h - 3) / 2);
          ctx.fillStyle = g; ctx.fill();
        }
        rr(ctx, x, y, w, h, h / 2); ctx.strokeStyle = 'rgba(110,92,74,.30)'; ctx.lineWidth = 1.4; ctx.stroke();
      } else {
        ctx.fillStyle = T.ink; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
        ctx.fillStyle = T.style === 'hard' ? '#3B2F4A' : '#6B6B6B'; ctx.fillRect(x, y, w, h);
        var fw = Math.max(0, (w - 4) * ratio);
        if (fw > 0) {
          ctx.fillStyle = c; ctx.fillRect(x + 2, y + 2, fw, h - 4);
          ctx.fillStyle = 'rgba(255,255,255,.32)'; ctx.fillRect(x + 2, y + 2, fw, Math.max(1, (h - 4) / 2));
        }
      }
      if (label) {
        U.txt(ctx, label, x + w / 2, y + h / 2 + 1, Math.min(12, h - 1), '#fff', 'center', 700, false);
      }
      return U;
    };

    /* ---------- 元素实心圆 + 单字 ---------- */
    U.orb = function (ctx, x, y, r, buff, stack, t) {
      var pop = 1 + (stack && stack.pop ? stack.pop * .18 : 0);
      var rr2 = r * pop;
      // 实心圆
      ctx.beginPath(); ctx.arc(x, y, rr2, 0, Math.PI * 2);
      ctx.fillStyle = buff.color; ctx.fill();
      // 内圈微亮（保持实心观感，只做 10% 渐变）
      var g = ctx.createLinearGradient(x, y - rr2, x, y + rr2);
      g.addColorStop(0, 'rgba(255,255,255,.20)');
      g.addColorStop(.55, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(0,0,0,.10)');
      ctx.fillStyle = g; ctx.fill();
      // 描边
      ctx.beginPath(); ctx.arc(x, y, rr2, 0, Math.PI * 2);
      ctx.strokeStyle = T.style === 'soft' ? 'rgba(255,255,255,.9)' : T.ink;
      ctx.lineWidth = T.style === 'soft' ? 2 : 2;
      ctx.stroke();
      // 单字
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 1;
      U.txt(ctx, buff.mark, x, y + 1, Math.round(rr2 * 1.02), '#fff', 'center', 800, false);
      ctx.restore();
      // 叠加数
      if (stack && stack.stack > 1) {
        var bx = x + rr2 * .92, by = y + rr2 * .82;
        ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2);
        ctx.fillStyle = T.style === 'soft' ? '#FFF8E8' : T.ink; ctx.fill();
        ctx.strokeStyle = T.style === 'soft' ? 'rgba(90,72,54,.35)' : T.white; ctx.lineWidth = 1.2; ctx.stroke();
        U.txt(ctx, stack.stack > 9 ? '9' : '' + stack.stack, bx, by + 1, 10, T.style === 'soft' ? '#5A4630' : T.white, 'center', 800, false);
      }
      // 剩余时间环
      if (t > 0) {
        ctx.beginPath();
        ctx.arc(x, y, rr2 + 3.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, t / 3));
        ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2; ctx.stroke();
      }
      return U;
    };

    /* ---------- 开关 ---------- */
    U.toggle = function (ctx, id, x, y, on, label, w, fs) {
      w = w || 62;
      fs = fs || 16;
      var h = Math.max(28, Math.round(fs * 1.6)), tx = x + Math.round(fs * (label.length + 1.4));
      U.txt(ctx, label, x, y + h / 2 + 1, fs, T.text);
      if (T.style === 'hard') {
        ctx.fillStyle = T.ink; ctx.fillRect(tx, y, w + 4, h + 4);
        ctx.fillStyle = on ? T.good : '#8C7A9C'; ctx.fillRect(tx + 2, y + 2, w, h);
        ctx.fillStyle = T.white; ctx.fillRect(on ? tx + 2 + w - 24 : tx + 4, y + 4, 20, h - 4);
      } else if (T.style === 'bevel') {
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(tx + 2, y + 2, w, h);
        ctx.fillStyle = on ? T.good : '#8C8C8C'; ctx.fillRect(tx, y, w, h);
        ctx.strokeStyle = T.ink; ctx.lineWidth = 2; ctx.strokeRect(tx + 1, y + 1, w - 2, h - 2);
        ctx.fillStyle = T.white; ctx.fillRect(on ? tx + w - 24 : tx + 2, y + 2, 22, h - 4);
      } else {
        rr(ctx, tx, y, w, h, h / 2); ctx.fillStyle = on ? T.good : '#D9CDBC'; ctx.fill();
        ctx.beginPath(); ctx.arc(on ? tx + w - h / 2 : tx + h / 2, y + h / 2, h / 2 - 4, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; ctx.fill();
      }
      if (SG.ui) SG.ui.reg(id, tx, y, w, h);
      return U;
    };

    /* ---------- 进度条 ---------- */
    U.progress = function (ctx, x, y, w, h, ratio, color, track) {
      ratio = clamp01(ratio);
      if (T.style === 'soft') {
        rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = track || 'rgba(140,120,98,.16)'; ctx.fill();
        if (ratio > 0) {
          rr(ctx, x, y, Math.max(h, w * ratio), h, h / 2); ctx.fillStyle = color || T.accent; ctx.fill();
        }
      } else {
        ctx.fillStyle = T.style === 'hard' ? T.ink : '#5A5A5A'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        ctx.fillStyle = track || (T.style === 'hard' ? '#3B2F4A' : '#7D7D7D'); ctx.fillRect(x, y, w, h);
        ctx.fillStyle = color || T.accent; ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * ratio), h - 2);
      }
      return U;
    };

    /* ---------- 分隔线 ---------- */
    U.line = function (ctx, x, y, w, col) {
      if (T.style === 'hard') { ctx.fillStyle = col || T.line; ctx.fillRect(x, y, w, 2); }
      else { ctx.fillStyle = col || T.line; ctx.fillRect(x, y, w, 1); }
      return U;
    };

    /* ---------- 小标签 ---------- */
    U.tag = function (ctx, x, y, text, color, size) {
      size = size || 10;
      ctx.save(); ctx.font = '700 ' + size + 'px ' + FONT;
      var w = ctx.measureText(text).width + 12, h = size + 8;
      U.rect(ctx, x, y, w, h, h / 2, color, null, 0, { shadow: false, flat: true });
      U.txt(ctx, text, x + w / 2, y + h / 2 + 1, size, '#fff', 'center', 700, false);
      ctx.restore();
      return w;
    };

    /* ---------- 稀有度星标 ---------- */
    U.stars = function (ctx, x, y, n, size, color) {
      for (var i = 0; i < n; i++) {
        var cx = x + i * (size + 3);
        ctx.beginPath();
        ctx.moveTo(cx, y - size * .5);
        for (var k = 0; k < 5; k++) {
          var a1 = -Math.PI / 2 + k * Math.PI * 2 / 5;
          var a2 = a1 + Math.PI / 5;
          ctx.lineTo(cx + Math.cos(a1) * size * .5, y + Math.sin(a1) * size * .5);
          ctx.lineTo(cx + Math.cos(a2) * size * .22, y + Math.sin(a2) * size * .22);
        }
        ctx.closePath();
        ctx.fillStyle = color || T.gold; ctx.fill();
      }
      return U;
    };

    return U;
  }

  SG.makeUI = makeUI;
  SG.THEME = THEME;
  SG.shade = shade;
})(typeof window !== 'undefined' ? window : globalThis);
