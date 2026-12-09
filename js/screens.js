/* ============================================================
 * 界面：首页 / 图鉴 / 成就 / 基因 / 属性 / 排行 / 每日 / 设置
 * 弹窗只有「关闭」才退出，点四周无反应
 * ============================================================ */
(function (global) {
  'use strict';
  var SG = global.SG = global.SG || {};

  var PX = 76, PY = 56, PW = 1128, PH = 608;
  var HEAD = PY + 78, FOOT = PY + PH - 16;

  /* 屏幕越宽，弹窗也适度变宽；在 1280 基准里居中后由 centerUI 整体平移，
     最终永远居中于真实屏幕。每帧同步一次，旋转 / 分屏都能立刻跟上。 */
  function syncPanelLayout() {
    var W = SG.VW || 1280;
    PW = Math.min(1128 + Math.max(0, W - 1280) * 0.55, 1460);
    PX = Math.round((1280 - PW) / 2);
    HEAD = PY + 78; FOOT = PY + PH - 16;
  }

  var _artCache = {};
  function art() {
    var id = SG.state.style;
    return _artCache[id] || (_artCache[id] = SG.artOf(id));
  }

  /* 画风墙缩略图缓存：20 个格子的史莱姆是静态的，之前每帧重画 20 只
     （还要为每只重建一套 UI + 渐变 + 滤镜），手机上直接掉到 14fps。
     这里把「背景 + 地面 + 角色」一次性烘到离屏 canvas，之后只 drawImage。 */
  var _thumbCache = {};
  function styleThumb(st, open) {
    var key = st.id + (open ? ':1' : ':0');
    var c = _thumbCache[key];
    if (c) return c;
    var W = 80, H = 98, DPR = 2;
    c = document.createElement('canvas');
    c.width = W * DPR; c.height = H * DPR;
    var x = c.getContext('2d');
    x.scale(DPR, DPR);
    var th = SG.THEME[st.id] || SG.THEME.cozy;
    var g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.bg1); g.addColorStop(1, th.sky3);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = th.hill3; x.fillRect(0, H - 26, W, 26);
    var prevU = SG.U;
    SG.U = SG.makeUI(st.id);
    if (!open) x.globalAlpha = .94;
    SG.artOf(st.id).slime(x, 40, H - 26, 19, 26, { t: 0, seed: 2 });
    SG.U = prevU;
    _thumbCache[key] = c;
    return c;
  }

  function panelShell(ctx, s, title, opt) {
    opt = opt || {};
    var U = SG.U, T = U.T, col = opt.color || T.accent;
    ctx.fillStyle = 'rgba(35,26,45,.56)'; ctx.fillRect(-(SG.ui.cx || 0), 0, SG.VW, 720);
    // 点击四周不关闭：只登记一个什么都不做的遮罩
    SG.ui.reg('modal-block', 0, 0, 1280, 720);
    U.panel(ctx, PX, PY, PW, PH, {});
    ctx.save(); ctx.globalAlpha = .12;
    U.rect(ctx, PX + 12, PY + 12, PW - 24, 54, 13, col, null, 0, { shadow: false, flat: true });
    ctx.restore();
    U.line(ctx, PX + 12, PY + 66, PW - 24, U.alpha(col, .35));
    if (!opt.noHead) {
      var ix = PX + 40, iy = PY + 39;
      if (T.style === 'soft') { ctx.beginPath(); ctx.arc(ix, iy, 16, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }
      else { ctx.fillStyle = col; ctx.fillRect(ix - 15, iy - 15, 30, 30); }
      U.txt(ctx, opt.icon || '◆', ix, iy + 1, 14, '#fff', 'center', 800, false);
      U.txt(ctx, title, PX + 66, PY + 33, 19, T.text, 'left', 800);
      if (opt.sub) U.txt(ctx, opt.sub, PX + 66, PY + 51, 10, T.soft, 'left', 600, false);
    }
    U.btn(ctx, 'close-screen', PX + PW - 98, PY + 18, 80, 40, '关闭', { color: T.accent2, size: 14 });
  }

  /* ============================================================
   * 首页
   * ============================================================ */
  function home(ctx, s, t) {
    var U = SG.U, T = U.T;

    // 顶部信息：贴屏幕右边缘，不随设计宽度固定在中间
    var HW = (SG.VW || 1280) - (SG.ui.cx || 0);
    U.chip(ctx, 'coin', HW - 412, 16, 152, 44, '币', SG.FMT(s.coins), T.gold, { size: 16, plus: 'coin-ad' });
    U.chip(ctx, 'gem', HW - 252, 16, 118, 44, '钻', '' + s.gems, T.blue, { size: 16, plus: 'gem-ad' });
    U.btn(ctx, 'home-settings', HW - 124, 16, 100, 44, '设置', { color: T.accent2, size: 15 });

    // 标题
    U.title(ctx, '战斗吧！史莱姆', 640, 94, 54, T.style === 'soft' ? '#4C4034' : T.text, 'center',
      T.style === 'soft' ? 'rgba(255,255,255,.9)' : 'rgba(0,0,0,.35)');
    U.txt(ctx, 'BATTLE  SLIME   ·   V4', 640, 138, 12, T.soft, 'center', 700, false);

    /* ---- 左侧立绘台：左右翻看 20 套画风，看中再解锁 ---- */
    /* 版心跟着真实屏幕走：屏幕越宽，立绘台和右侧难度一起放大、贴到左右边缘 */
    var LX = -(SG.ui.cx || 0) + 50, RXEDGE = HW - 50;
    var totalW = RXEDGE - LX;
    var cw = Math.max(470, Math.min(572, totalW * 0.37));
    var cx0 = LX, cy0 = 160, ch = 438;
    if (SG.ui.browse == null) {
      SG.ui.browse = 0;
      for (var bi = 0; bi < SG.STYLES.length; bi++) if (SG.STYLES[bi].id === s.style) SG.ui.browse = bi;
    }
    var bIdx = Math.max(0, Math.min(SG.STYLES.length - 1, SG.ui.browse | 0));
    var bSt = SG.STYLES[bIdx];
    var bOpen = SG.styleUnlocked(bSt.id);
    var bUsing = s.style === bSt.id;
    var bTheme = SG.THEME[bSt.id];

    U.rect(ctx, cx0, cy0, cw, ch, 22, T.panel, T.line, T.bw || 2, { shadow: false });
    // 预览舞台：用被浏览画风自己的天空色，才能看出风格
    ctx.save();
    U.rr(ctx, cx0 + 6, cy0 + 6, cw - 12, ch - 104, 18); ctx.clip();
    var pvg = ctx.createLinearGradient(0, cy0, 0, cy0 + ch);
    pvg.addColorStop(0, bTheme.bg1); pvg.addColorStop(1, bTheme.sky3);
    ctx.fillStyle = pvg; ctx.fillRect(cx0, cy0, cw, ch);
    // 远处地面
    ctx.fillStyle = bTheme.hill3;
    ctx.beginPath();
    ctx.moveTo(cx0, cy0 + ch * .70);
    ctx.quadraticCurveTo(cx0 + cw * .5, cy0 + ch * .62, cx0 + cw, cy0 + ch * .70);
    ctx.lineTo(cx0 + cw, cy0 + ch); ctx.lineTo(cx0, cy0 + ch); ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 立绘：三只，来自被浏览的画风
    var bArt = SG.artOf(bSt.id);
    var midX = cx0 + cw / 2, baseY = cy0 + 288;
    bArt.slime(ctx, midX - 108, baseY + 12, 39, 96, { t: t, seed: 2, dir: 1, weaponScale: .82 });
    bArt.slime(ctx, midX + 108, baseY + 12, 41, 74, { t: t, seed: 5, dir: -1, weaponScale: .82 });
    bArt.slime(ctx, midX, baseY - 34, 62, 100, { t: t, seed: 1, dir: 1, weaponScale: .88 });
    // 台座
    ctx.beginPath();
    ctx.ellipse(midX, baseY + 58, 174, 24, 0, 0, Math.PI * 2);
    ctx.fillStyle = U.alpha('#000000', .10); ctx.fill();

    // 左右切换（遍历全部 20 套，未解锁也能先看）
    U.btn(ctx, 'carousel-prev', cx0 + 8, cy0 + 170, 44, 60, '‹', { color: T.accent, size: 24 });
    U.btn(ctx, 'carousel-next', cx0 + cw - 52, cy0 + 170, 44, 60, '›', { color: T.accent, size: 24 });
    // 预览区内的文字用「被浏览画风」自己的色，暗底上也看得清
    var pvText = bTheme.dark ? '#F7F2E6' : bTheme.text;
    var pvSoft = bTheme.dark ? 'rgba(247,242,230,.72)' : bTheme.soft;
    U.txt(ctx, (bIdx + 1) + ' / ' + SG.STYLES.length, cx0 + cw - 18, cy0 + 26, 11, pvSoft, 'right', 700, false);

    // 名称 / 副名
    U.txt(ctx, bSt.name, midX, cy0 + 34, 23, pvText, 'center', 800);
    U.txt(ctx, bSt.sub, midX, cy0 + 60, 10, pvSoft, 'center', 700, false);

    // 底部按钮：使用中 / 使用 / 看广告解锁
    var bw2 = 306, bx2 = midX - bw2 / 2, by2 = cy0 + ch - 66;
    if (bUsing) {
      U.btn(ctx, 'style-use', bx2, by2, bw2, 52, '✓ 正在使用', { color: T.accent, size: 16 });
    } else if (bOpen) {
      U.btn(ctx, 'style-use', bx2, by2, bw2, 52, '使用这套画风', { color: T.accent, size: 16 });
    } else {
      var bwA = 152, gapA = 10, bxA = midX - (bwA * 2 + gapA) / 2;
      U.btn(ctx, 'style-unlock', bxA, by2, bwA, 52, '看广告解锁', { color: T.purple, size: 14 });
      U.btn(ctx, 'style-gem', bxA + bwA + gapA, by2, bwA, 52, SG.STYLE_GEM + ' 钻解锁', { color: T.gold, size: 14, textColor: '#6B4A00' });
      U.rect(ctx, midX - 100, by2 - 28, 200, 20, 10, 'rgba(20,16,26,.55)', null, 0, { shadow: false });
      U.txt(ctx, '解锁后永久可用 · 不影响存档', midX, by2 - 18, 10, '#FFFFFF', 'center', 600, false);
    }

    /* ---- 右侧难度 ---- */
    var rx = cx0 + cw + 42, ry = 160;
    var rw = RXEDGE - rx;
    var onBg = T.dark ? T.white : T.text;
    var onBg2 = T.dark ? U.alpha(T.white, .72) : T.soft;
    U.txt(ctx, '选择难度', rx, ry + 12, 19, onBg, 'left', 800);
    U.txt(ctx, '越难 · 奖励越高 · 挑战越大', rx + 104, ry + 12, 12, onBg2, 'left', 600, false);
    var dw = (rw - 18) / 2, dh = 122;
    SG.DIFFS.forEach(function (d, i) {
      var x = rx + (i % 2) * (dw + 18), y = ry + 34 + Math.floor(i / 2) * (dh + 12);
      var open = SG.canPlayDiff(d.id);
      var on = s.difficulty === d.id && !s.endless;
      U.rect(ctx, x, y, dw, dh, 14, open ? T.panel : T.field, on ? d.color : T.line, on ? 2.6 : 1.4, { shadow: false });
      // 色标
      ctx.beginPath();
      if (T.style === 'soft') { ctx.arc(x + 28, y + 30, 11, 0, Math.PI * 2); }
      else { ctx.rect(x + 17, y + 19, 22, 22); }
      ctx.fillStyle = open ? d.color : T.faint; ctx.fill();
      U.txt(ctx, d.name, x + 52, y + 24, 19, open ? T.text : T.faint, 'left', 800);
      U.txt(ctx, d.tag, x + dw - 16, y + 26, 11, open ? U.alpha(d.color, .95) : T.faint, 'right', 700, false);
      U.txt(ctx, d.desc, x + 18, y + 62, 12, open ? T.soft : T.faint, 'left', 600, false);
      U.txt(ctx, '哥布林血量 ×' + d.hp + ' · 奖励 ×' + d.reward, x + 18, y + 90, 11, open ? T.soft : T.faint, 'left', 600, false);
      if (!open) {
        U.txt(ctx, '通关 ' + d.unlockStage + ' 关解锁', x + dw - 16, y + 50, 11, T.faint, 'right', 700, false);
        SG.ui.reg('lock-diff', x, y, dw, dh, d.id);
      } else {
        SG.ui.reg('diff-' + d.id, x, y, dw, dh, d.id);
      }
    });

    // 开始按钮
    var by = ry + 34 + 2 * (dh + 12);
    U.btn(ctx, 'start', rx, by, rw, 80, '开 始 冒 险  →', { color: T.accent, size: 28 });
    U.txt(ctx, '当前进度：第 ' + s.stage + ' 关 · 图鉴 ' + Object.keys(s.unlocked).length + '/100 · 累计杀敌 ' + SG.FMT(s.kills),
      rx + rw / 2, by + 100, 12, T.dark ? U.alpha(T.white, .66) : T.soft, 'center', 600, false);

    // 次要入口（排行榜先下线：单机没联网没数据）
    var funcs = [['daily', '每日'], ['gallery', '图鉴'], ['achievements', '成就'], ['mail', '邮箱'], ['endless', '无尽 ∞']];
    var mailN = SG.mailUnread();
    var navGap = 10, navW = (rw - navGap * (funcs.length - 1)) / funcs.length;
    funcs.forEach(function (f, i) {
      var bid = f[0] === 'endless' ? 'start-endless' : 'home-' + f[0];
      var nx = rx + i * (navW + navGap);
      U.btn(ctx, bid, nx, by + 124, navW, 54, f[1], {
        color: f[0] === 'endless' ? SG.diffById('endless').color : (i === 0 ? T.gold : (f[0] === 'mail' ? T.blue : T.accent2)), size: 15
      });
      if (f[0] === 'mail' && mailN > 0) {
        ctx.beginPath(); ctx.arc(nx + navW - 14, by + 134, 8, 0, Math.PI * 2);
        ctx.fillStyle = T.bad; ctx.fill();
        ctx.strokeStyle = T.panel; ctx.lineWidth = 2; ctx.stroke();
        U.txt(ctx, mailN > 9 ? '9' : '' + mailN, nx + navW - 14, by + 135, 8, '#fff', 'center', 800, false);
      }
    });

    // 图鉴里程碑提示
    var n = Object.keys(s.unlocked).length;
    var nextMs = null;
    SG.MILESTONES.forEach(function (m) { if (n < m.n && !nextMs) nextMs = m; });
    if (nextMs) {
      U.txt(ctx, '再解锁 ' + (nextMs.n - n) + ' 只史莱姆 → 钻石 +' + nextMs.gem, cx0 + cw / 2, 620, 12, T.soft, 'center', 600, false);
    }
  }

  /* ============================================================
   * 图鉴
   * ============================================================ */
  function gallery(ctx, s, t) {
    var U = SG.U, T = U.T;
    if (!SG.ui.galleryStyle) {
      SG.ui.galleryStyle = 0;
      for (var gs0 = 0; gs0 < SG.STYLES.length; gs0++) if (SG.STYLES[gs0].id === s.style) SG.ui.galleryStyle = gs0;
    }
    var gIdx = Math.max(0, Math.min(SG.STYLES.length - 1, SG.ui.galleryStyle | 0));
    var gSt = SG.STYLES[gIdx];
    var gSeen = !!(s.styleSeen && s.styleSeen[gSt.id]);
    function gart() { return SG.artOf(gSt.id); }

    // 画风分组切换（体验过的画风才显示内容）
    // 画风切换器：‹ [名称 + 序号] ›
    U.btn(ctx, 'gallery-style-prev', PX + 22, PY + 16, 32, 40, '‹', { color: T.accent, size: 15 });
    U.rect(ctx, PX + 58, PY + 16, 156, 40, 10, T.field, gSeen ? T.line : U.alpha(T.purple, .5), 1.4, { shadow: false });
    var gTh = SG.THEME[gSt.id];
    ctx.beginPath(); ctx.arc(PX + 76, PY + 36, 8, 0, Math.PI * 2);
    ctx.fillStyle = gTh.accent; ctx.fill();
    U.txt(ctx, gSt.name, PX + 90, PY + 37, 12, T.text, 'left', 800);
    U.txt(ctx, (gIdx + 1) + '/' + SG.STYLES.length, PX + 202, PY + 37, 9, T.soft, 'right', 700, false);
    U.btn(ctx, 'gallery-style-next', PX + 218, PY + 16, 32, 40, '›', { color: T.accent, size: 15 });

    // 分类标签
    U.btn(ctx, 'tab-slime', PX + 300, PY + 16, 90, 40, '史莱姆', {
      color: SG.ui.galleryTab === 'slime' ? T.accent : T.field, size: 13,
      textColor: SG.ui.galleryTab === 'slime' ? '#fff' : T.text
    });
    U.btn(ctx, 'tab-goblin', PX + 396, PY + 16, 90, 40, '哥布林', {
      color: SG.ui.galleryTab === 'goblin' ? T.purple : T.field, size: 13,
      textColor: SG.ui.galleryTab === 'goblin' ? '#fff' : T.text
    });

    var listX = PX + 20, listY = HEAD, listW = 300, listH = 458;
    var list = [];
    if (SG.ui.galleryTab === 'slime') {
      for (var i = 0; i < 100; i++) list.push({ unlocked: !!s.unlocked[i + 1] && gSeen, info: SG.slimeInfo(i + 1), idx: i });
    } else {
      SG.GOBLINS.forEach(function (g, gi) { list.push({ unlocked: !!s.unlockedGoblins[g.id] && gSeen, type: g, idx: gi }); });
    }

    // 收录进度
    var barX = PX + 506, barW = 226, gotCnt = 0;
    list.forEach(function (it) { if (it.unlocked) gotCnt++; });
    U.txt(ctx, gSeen ? '收录进度' : '未体验这套画风', barX, PY + 25, 10, T.soft, 'left', 600, false);
    U.txt(ctx, gSeen ? (gotCnt + ' / ' + list.length) : '？？？', barX + barW, PY + 25, 12, gottenColor(), 'right', 800);
    U.progress(ctx, barX, PY + 37, barW, 9, gotCnt / list.length, SG.ui.galleryTab === 'slime' ? T.accent : T.purple);
    function gottenColor() { return gotCnt === list.length ? T.gold : T.text; }
    U.rect(ctx, listX, listY, listW, listH, 13, T.field, T.line, 1.6, { shadow: false });
    var rowH = 52, visible = Math.ceil((listH - 8) / rowH);
    var maxScroll = Math.max(0, list.length - visible + 1);
    if (SG.ui.scroll > maxScroll) SG.ui.scroll = maxScroll;
    if (SG.ui.scrollToSel) {
      var selRowIdx = SG.ui.galleryTab === 'slime' ? (SG.ui.selectedHero - 1) : SG.ui.selectedGoblin;
      SG.ui.scroll = Math.max(0, Math.min(maxScroll, selRowIdx - Math.floor(visible / 2)));
      SG.ui.scrollToSel = false;
    }
    // 先登记滚动区（仅用于拖拽），后登记行 → 行点击优先
    SG.ui.reg('list-scroll', listX + 3, listY, listW - 16, listH);
    ctx.save();
    ctx.beginPath(); ctx.rect(listX + 3, listY + 3, listW - 6, listH - 6); ctx.clip();
    for (var k = 0; k <= visible; k++) {
      var idx = Math.floor(SG.ui.scroll) + k;
      if (idx >= list.length) break;
      var ry = listY + 5 + k * rowH - (SG.ui.scroll % 1) * rowH;
      var it = list[idx];
      var sel = SG.ui.galleryTab === 'slime' ? (SG.ui.selectedHero === idx + 1) : (SG.ui.selectedGoblin === idx);
      U.rect(ctx, listX + 6, ry, listW - 12, rowH - 6, 9, sel ? T.panel2 : T.panel, sel ? T.accent2 : 'rgba(0,0,0,.05)', sel ? 2 : 1, { shadow: false });
      if (SG.ui.galleryTab === 'slime') {
        var rcL = [T.soft, T.blue, T.purple, T.gold][it.info.rarity];
        U.rect(ctx, listX + 9, ry + 7, 3.5, rowH - 20, 2, rcL, null, 0, { shadow: false });
        gart().slime(ctx, listX + 40, ry + 24, 17, idx + 1, { t: t, seed: idx, gray: !it.unlocked, weaponScale: .86 });
        U.txt(ctx, 'Lv.' + (idx + 1), listX + 62, ry + 15, 11, it.unlocked ? T.text : '#9A9488', 'left', 700);
        U.txt(ctx, it.unlocked ? it.info.name : '？？？',
          listX + 62, ry + 32, 9, it.unlocked ? T.soft : '#A8A296', 'left', 600, false);
        if (it.unlocked) {
          ctx.beginPath(); ctx.arc(listX + listW - 22, ry + 22, 7, 0, Math.PI * 2);
          ctx.fillStyle = T.accent; ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(listX + listW - 25.5, ry + 22.2); ctx.lineTo(listX + listW - 23, ry + 24.6);
          ctx.lineTo(listX + listW - 18.4, ry + 19.4); ctx.stroke();
        } else {
          U.rect(ctx, listX + listW - 27, ry + 22, 11, 9, 2, '#D8D1C4', null, 0, { shadow: false });
          ctx.beginPath(); ctx.arc(listX + listW - 21.5, ry + 20.5, 4.2, Math.PI, 0);
          ctx.strokeStyle = '#BDB5A6'; ctx.lineWidth = 1.8; ctx.stroke();
        }
      } else {
        ctx.save();
        if (!it.unlocked) { ctx.globalAlpha = .5; ctx.filter = 'grayscale(1)'; }
        gart().goblin(ctx, listX + 38, ry + 24, 17, { type: it.type, walk: 0, hurt: 0 }, t);
        ctx.restore();
        U.txt(ctx, it.unlocked ? it.type.name : '？？？', listX + 62, ry + 15, 11, it.unlocked ? T.text : '#9A9488', 'left', 700);
        U.txt(ctx, it.unlocked ? (SG.CONFIG.RARITY[it.type.rarity] + ' · 第' + it.type.unlock + '关起') : '？？？',
          listX + 62, ry + 32, 9, it.unlocked ? T.faint : '#B0A99C', 'left', 600, false);
        if (it.unlocked) {
          ctx.beginPath(); ctx.arc(listX + listW - 22, ry + 22, 7, 0, Math.PI * 2);
          ctx.fillStyle = T.purple; ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(listX + listW - 25.5, ry + 22.2); ctx.lineTo(listX + listW - 23, ry + 24.6);
          ctx.lineTo(listX + listW - 18.4, ry + 19.4); ctx.stroke();
        } else {
          U.rect(ctx, listX + listW - 27, ry + 22, 11, 9, 2, '#D8D1C4', null, 0, { shadow: false });
          ctx.beginPath(); ctx.arc(listX + listW - 21.5, ry + 20.5, 4.2, Math.PI, 0);
          ctx.strokeStyle = '#BDB5A6'; ctx.lineWidth = 1.8; ctx.stroke();
        }
      }
      SG.ui.reg('hero-row', listX + 6, ry, listW - 12, rowH - 6, idx);
    }
    ctx.restore();
    U.rect(ctx, listX + listW - 8, listY + 4, 4, listH - 8, 2, 'rgba(0,0,0,.08)', null, 0, { shadow: false });
    var th = Math.max(24, (visible / Math.max(1, list.length)) * (listH - 8));
    var sy = listY + 4 + (SG.ui.scroll / Math.max(1, maxScroll)) * (listH - 8 - th);
    U.rect(ctx, listX + listW - 8, sy, 4, th, 2, T.soft, null, 0, { shadow: false });

    // 里程碑
    if (SG.ui.galleryTab === 'slime') {
      var ms = SG.milestoneState();
      var mx = listX, my = FOOT - 34;
      U.txt(ctx, '里程碑', mx, my - 2, 10, T.soft, 'left', 700, false);
      ms.forEach(function (m, i) {
        var bx = mx + 56 + i * 40;
        var col = m.claimed ? T.line : (m.done ? T.gold : T.field);
        U.rect(ctx, bx, my - 12, 36, 26, 7, col, m.done && !m.claimed ? T.gold : T.line, 1.2, { shadow: false });
        U.txt(ctx, '' + m.n, bx + 18, my + 2, 10, m.claimed ? T.faint : (m.done ? '#6B4A00' : T.soft), 'center', 700, false);
        SG.ui.reg('ms-' + m.n, bx, my - 12, 36, 26, m.n);
      });
    }

    // 中央舞台
    var cx0 = listX + listW + 16, cw = 336, ch = 458;
    U.rect(ctx, cx0, HEAD, cw, ch, 16, T.panel2, T.line, 1.8, { shadow: false });
    if (!list.length) return;
    var selIdx = SG.ui.galleryTab === 'slime'
      ? Math.min(99, Math.max(0, SG.ui.selectedHero - 1))
      : Math.min(SG.GOBLINS.length - 1, Math.max(0, SG.ui.selectedGoblin));
    var item = list[selIdx];
    var midX = cx0 + cw / 2, midY = HEAD + 200;

    // 光效（按稀有度染色 + 呼吸）
    var rarity = SG.ui.galleryTab === 'slime' ? item.info.rarity : item.type.rarity;
    var rcA = [T.soft, T.blue, T.purple, T.gold][rarity];
    var glowCol = item.unlocked
      ? (SG.ui.galleryTab === 'slime' ? item.info.c1 : item.type.skin[0])
      : '#C6BEB0';
    var pls = .54 + Math.sin(t * 2.1) * .14;
    var glow = ctx.createRadialGradient(midX, midY, 8, midX, midY, 168);
    glow.addColorStop(0, U.alpha(glowCol, .58 * pls));
    glow.addColorStop(.46, U.alpha(glowCol, .20 * pls));
    glow.addColorStop(1, U.alpha('#ffffff', 0));
    ctx.fillStyle = glow; ctx.fillRect(cx0 + 4, HEAD + 4, cw - 8, ch - 8);
    // 稀有度旋转光芒
    if (item.unlocked && rarity >= 2) {
      ctx.save(); ctx.translate(midX, midY); ctx.rotate(t * .2);
      ctx.globalAlpha = rarity === 3 ? .17 : .10;
      for (var ray = 0; ray < 12; ray++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(rarity === 3 ? 158 : 132, -13); ctx.lineTo(rarity === 3 ? 158 : 132, 13); ctx.closePath();
        ctx.fillStyle = rarity === 3 ? T.gold : rcA; ctx.fill();
      }
      ctx.restore();
    }
    // 光环圆环（未解锁为虚线）
    ctx.save();
    ctx.beginPath(); ctx.arc(midX, midY, 98, 0, Math.PI * 2);
    ctx.strokeStyle = U.alpha(rcA, item.unlocked ? .5 : .26);
    ctx.lineWidth = item.unlocked ? 3 : 2;
    if (!item.unlocked) ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.restore();

    if (SG.ui.galleryTab === 'slime') {
      gart().slime(ctx, midX, midY, 86, selIdx + 1, { t: t, seed: selIdx, gray: !item.unlocked, weaponScale: 1.02 });
    } else {
      ctx.save();
      if (!item.unlocked) { ctx.globalAlpha = .55; ctx.filter = 'grayscale(1)'; }
      gart().goblin(ctx, midX, midY, 72, { type: item.type, walk: t * 1.6, hurt: 0 }, t);
      ctx.restore();
    }

    // 已解锁：上升气泡粒子
    if (item.unlocked) {
      for (var pb = 0; pb < 7; pb++) {
        var ph = (t * .35 + pb * .143) % 1;
        var pxx = midX + Math.sin(pb * 2.1 + t * .8) * 86;
        var pyy = midY + 96 - ph * 200;
        ctx.beginPath(); ctx.arc(pxx, pyy, 2.4 + (1 - ph) * 2, 0, Math.PI * 2);
        ctx.fillStyle = U.alpha(pb % 2 ? '#FFFFFF' : rcA, .55 * (1 - ph));
        ctx.fill();
      }
    }

    // 展台
    ctx.beginPath(); ctx.ellipse(midX, midY + 118, 110, 21, 0, 0, Math.PI * 2);
    ctx.fillStyle = U.alpha(rcA, .22); ctx.fill();
    ctx.beginPath(); ctx.ellipse(midX, midY + 118, 110, 21, 0, 0, Math.PI * 2);
    ctx.strokeStyle = U.alpha(rcA, .48); ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(midX, midY + 118, 66, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = U.alpha('#000000', .07); ctx.fill();

    // 未解锁角标
    if (!item.unlocked) {
      var lx = cx0 + cw - 44, ly = HEAD + 46;
      U.rect(ctx, lx - 22, ly - 22, 44, 44, 13, '#EFE9DE', 'rgba(150,140,124,.5)', 1.6, { shadow: false });
      U.rect(ctx, lx - 11, ly - 2, 22, 17, 4, '#A79E8E', null, 0, { shadow: false });
      ctx.beginPath(); ctx.arc(lx, ly - 2, 8.4, Math.PI, 0);
      ctx.strokeStyle = '#A79E8E'; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.arc(lx, ly + 6, 2.6, 0, Math.PI * 2); ctx.fillStyle = '#F7F3EA'; ctx.fill();
    } else {
      // 已解锁丝带
      var bx0 = cx0 + 18, by0 = HEAD + 22;
      U.rect(ctx, bx0, by0, 76, 26, 8, T.accent, null, 0, { shadow: false });
      U.txt(ctx, '已解锁', bx0 + 38, by0 + 14, 11, '#fff', 'center', 800, false);
      if (rarity === 3) {
        U.rect(ctx, bx0 + 82, by0, 60, 26, 8, T.gold, null, 0, { shadow: false });
        U.txt(ctx, '传说', bx0 + 112, by0 + 14, 11, '#6B4A00', 'center', 800, false);
      }
    }

    // 名称板
    U.rect(ctx, cx0 + 24, HEAD + ch - 96, cw - 48, 76, 12, T.panel, T.line, 1.4, { shadow: false });
    var nm = SG.ui.galleryTab === 'slime' ? (item.unlocked ? item.info.name : '？？？') : (item.unlocked ? item.type.name : '？？？');
    U.txt(ctx, nm, cx0 + cw / 2, HEAD + ch - 68, 21, item.unlocked ? T.text : T.faint, 'center', 800);
    U.txt(ctx, item.unlocked
        ? (SG.CONFIG.RARITY[rarity] + (SG.ui.galleryTab === 'slime' ? ' · Lv.' + (selIdx + 1) : ' · 第' + item.type.unlock + '关'))
        : '？？？',
      cx0 + cw / 2, HEAD + ch - 40, 11, item.unlocked ? rcA : T.faint, 'center', 700, false);
    if (item.unlocked) U.stars(ctx, cx0 + cw / 2 - (rarity + 1) * 7, HEAD + 26, rarity + 1, 10, T.gold);
    if (SG.ui.galleryTab === 'slime' && item.unlocked) {
      var elSel = SG.buffById(item.info.element);
      U.orb(ctx, cx0 + cw - 42, HEAD + ch - 58, 13, elSel, null, t);
    }

    // 右侧属性
    var ix = cx0 + cw + 16, iw = PX + PW - 16 - ix;
    U.rect(ctx, ix, HEAD, iw, ch, 16, T.panel, T.line, 1.8, { shadow: false });
    var ty0 = HEAD + 26;
    if (SG.ui.galleryTab === 'slime') {
      var info = item.info;
      U.txt(ctx, '图鉴编号', ix + 20, ty0, 10, T.soft, 'left', 700, false);
      U.txt(ctx, 'SLIME-' + ('00' + (selIdx + 1)).slice(-3), ix + 20, ty0 + 20, 16, T.text, 'left', 800);
      U.txt(ctx, item.unlocked ? '已解锁' : '未解锁', ix + iw - 20, ty0 + 10, 12, item.unlocked ? T.accent : T.faint, 'right', 800);
      U.line(ctx, ix + 20, HEAD + 78, iw - 40);
      var mask = !item.unlocked;
      var rows = mask ? [
        ['攻击力', '？？？'], ['生命值', '？？？'], ['武器', '？？？'],
        ['武器类型', '？？？'], ['元素', '？？？'], ['出售价', '？？？']
      ] : [
        ['攻击力', SG.FMT(SG.SLIME_ATK(selIdx + 1)), '#E8705F'],
        ['生命值', SG.FMT(SG.SLIME_HP(selIdx + 1)), '#7CBF79'],
        ['武器', info.weaponName + ' · ' + (SG.MAT_NAME[info.weapon.mat] || '精铁'), '#B098D8'],
        ['武器类型', SG.GEAR_NAME[info.weapon.cls] || '—', T.soft],
        ['元素', SG.buffById(info.element).name, SG.buffById(info.element).color],
        ['出售价', SG.FMT(SG.SLIME_SELL(selIdx + 1)) + ' 金币', T.gold]
      ];
      rows.forEach(function (r, i) {
        var ry = HEAD + 88 + i * 38;
        U.rect(ctx, ix + 20, ry, iw - 40, 31, 9, T.style === 'soft' ? T.field : T.panel2, 'rgba(0,0,0,.05)', 1, { shadow: false });
        U.txt(ctx, r[0], ix + 32, ry + 16, 11, T.soft, 'left', 600, false);
        U.txt(ctx, r[1], ix + iw - 32, ry + 16, 12,
          mask ? '#A8A296' : (typeof r[2] === 'string' && r[2].charAt(0) === '#' ? r[2] : T.text), 'right', 700, false);
      });
      U.txt(ctx, mask ? '「？？？」' : ('「' + info.desc + '」'), ix + 20, HEAD + 336, 11, T.soft, 'left', 600, false);
      U.txt(ctx, item.unlocked ? '✓ 合成到 Lv.' + (selIdx + 1) + ' 即可点亮图鉴并出战' : '合成出 Lv.' + (selIdx + 1) + ' 后点亮',
        ix + 20, HEAD + 360, 11, item.unlocked ? T.accent : T.faint, 'left', 700, false);
      // 下一形态
      U.rect(ctx, ix + 20, HEAD + 378, iw - 40, 66, 10, T.field, 'rgba(0,0,0,.05)', 1, { shadow: false });
      if (selIdx < 99) {
        var nx = SG.slimeInfo(selIdx + 2);
        U.txt(ctx, '下一形态', ix + 32, HEAD + 394, 9, T.soft, 'left', 700, false);
        U.txt(ctx, 'Lv.' + (selIdx + 2) + ' ' + (s.unlocked[selIdx + 2] ? nx.name : '？？？'), ix + 32, HEAD + 414, 12, T.text, 'left', 700);
        U.txt(ctx, s.unlocked[selIdx + 2] ? (SG.CONFIG.RARITY[nx.rarity] + ' · ' + (SG.GEAR_NAME[nx.weapon.cls] || '钝器')) : '？？？',
          ix + 32, HEAD + 432, 9, T.soft, 'left', 600, false);
        gart().slime(ctx, ix + iw - 62, HEAD + 411, 24, selIdx + 2, { t: t, seed: 3, gray: !(s.unlocked[selIdx + 2] && gSeen) });
      } else {
        U.txt(ctx, '已经是第 100 级传说形态', ix + iw / 2, HEAD + 411, 12, T.accent, 'center', 700, false);
      }
    } else {
      var g = item.type;
      U.txt(ctx, '图鉴编号', ix + 20, ty0, 10, T.soft, 'left', 700, false);
      U.txt(ctx, 'GOBLIN-' + ('00' + (selIdx + 1)).slice(-3), ix + 20, ty0 + 20, 16, T.text, 'left', 800);
      U.txt(ctx, item.unlocked ? '已收录' : '未收录', ix + iw - 20, ty0 + 10, 12, item.unlocked ? T.accent : T.faint, 'right', 800);
      U.line(ctx, ix + 20, HEAD + 78, iw - 40);
      var BODY = { normal: '标准体型', slim: '瘦高体型', fat: '胖圆体型', tall: '高个子', short: '矮个子' };
      var mask2 = !item.unlocked;
      var gobHp = Math.round(SG.ENEMY_HP(Math.max(1, g.unlock), g.hp, 1, 1));
      var gobDef = Math.round(SG.ENEMY_DEF(Math.max(1, g.unlock), g.def, 1));
      var rows2 = mask2 ? [
        ['体型', '？？？'], ['出场生命', '？？？'], ['出场防御', '？？？'],
        ['基础攻击', '？？？'], ['移动速度', '？？？'], ['击败奖励', '？？？']
      ] : [
        ['体型', BODY[g.body] || '标准', '#B098D8'],
        ['出场生命', SG.FMT(gobHp), '#7CBF79'],
        ['出场防御', SG.FMT(gobDef), '#84B6D6'],
        ['基础攻击', SG.FMT(Math.round(g.atk)), '#E8705F'],
        ['移动速度', '' + g.spd, T.soft],
        ['击败奖励', '+' + (+g.reward.toFixed(2)) + ' 金币', T.gold]
      ];
      rows2.forEach(function (r, i) {
        var ry = HEAD + 92 + i * 40;
        U.rect(ctx, ix + 20, ry, iw - 40, 32, 9, T.field, 'rgba(0,0,0,.05)', 1, { shadow: false });
        U.txt(ctx, r[0], ix + 32, ry + 16, 11, T.soft, 'left', 600, false);
        U.txt(ctx, r[1], ix + iw - 32, ry + 16, 12, mask2 ? '#A8A296' : T.text, 'right', 700, false);
      });
      U.txt(ctx, mask2 ? '「？？？」' : ('「' + g.desc + '」'), ix + 20, HEAD + 348, 11, T.soft, 'left', 600, false);
      U.txt(ctx, item.unlocked ? '✓ 已在战场遇到并收录' : '第 ' + g.unlock + ' 关起出现，遇到后自动收录',
        ix + 20, HEAD + 374, 11, item.unlocked ? T.accent : T.faint, 'left', 700, false);
      U.rect(ctx, ix + 20, HEAD + 394, iw - 40, 66, 10, T.field, 'rgba(0,0,0,.05)', 1, { shadow: false });
      U.txt(ctx, '出现关卡', ix + 32, HEAD + 412, 9, T.soft, 'left', 700, false);
      U.txt(ctx, '第 ' + g.unlock + ' 关起', ix + 32, HEAD + 434, 13, T.text, 'left', 700);
      U.txt(ctx, '难度越高 · 血量与攻击越强', ix + 32, HEAD + 452, 9, T.faint, 'left', 600, false);
      if (g.rarity >= 3) U.stars(ctx, ix + iw - 60, HEAD + 428, 3, 10, T.gold);
    }
  }

  /* ============================================================
   * 成就
   * ============================================================ */
  function achievements(ctx, s, t) {
    var U = SG.U, T = U.T;
    var total = SG.ACHIEVEMENTS.length, claimed = 0, unclaimed = 0;
    SG.ACHIEVEMENTS.forEach(function (a) {
      var r = s.achievements[a.id];
      if (r && r.done && r.claimed) claimed++;
      if (r && r.done && !r.claimed) unclaimed++;
    });
    var ovY = HEAD;
    U.rect(ctx, PX + 22, ovY, 300, 62, 13, T.field, T.line, 1.6, { shadow: false });
    U.txt(ctx, '完成度', PX + 40, ovY + 20, 11, T.soft, 'left', 600, false);
    U.txt(ctx, claimed + ' / ' + total, PX + 100, ovY + 20, 13, T.text, 'left', 800);
    U.progress(ctx, PX + 40, ovY + 40, 262, 10, claimed / total, T.accent);
    U.rect(ctx, PX + 334, ovY, 180, 62, 13, T.field, T.line, 1.6, { shadow: false });
    U.txt(ctx, '可领取', PX + 352, ovY + 20, 11, T.soft, 'left', 600, false);
    U.txt(ctx, unclaimed + ' 个', PX + 352, ovY + 44, 17, unclaimed ? T.gold : T.soft, 'left', 800);
    U.rect(ctx, PX + 526, ovY, 180, 62, 13, T.field, T.line, 1.6, { shadow: false });
    U.txt(ctx, '钻石余额', PX + 544, ovY + 20, 11, T.soft, 'left', 600, false);
    U.txt(ctx, '' + s.gems, PX + 544, ovY + 44, 17, T.blue, 'left', 800);
    U.btn(ctx, 'claim-all', PX + PW - 196, ovY + 11, 172, 40, '一键领取', {
      color: T.gold, disabled: unclaimed === 0, size: 14, textColor: '#6B4A00'
    });

    var filters = [['all', '全部'], ['ready', '可领取'], ['battle', '战斗'], ['grow', '成长'], ['collect', '收集']];
    filters.forEach(function (f, i) {
      var fx = PX + 22 + i * 90;
      var on = SG.ui.achFilter === f[0];
      U.btn(ctx, 'ach-tab-' + f[0], fx, ovY + 70, 82, 26, f[1], {
        color: on ? T.accent : T.field, size: 11, textColor: on ? '#fff' : T.text
      });
    });

    var list = SG.ACHIEVEMENTS.filter(function (a) {
      var r = s.achievements[a.id] || {};
      if (SG.ui.achFilter === 'ready') return r.done && !r.claimed;
      if (['battle', 'grow', 'collect'].indexOf(SG.ui.achFilter) >= 0) return a.cat === SG.ui.achFilter;
      return true;
    });
    if (!list.length) {
      U.txt(ctx, '这个分类下暂时没有成就，先去战斗吧！', 640, 380, 15, T.soft, 'center', 600, false);
      return;
    }
    var cols = 4, gapX = 10, rowH = 58, gapY = 5;
    var cw = (PW - 44 - gapX * (cols - 1)) / cols;
    var top = ovY + 106;
    var maxRow = Math.floor((FOOT - top) / (rowH + gapY));
    var rows = Math.ceil(list.length / cols);
    var maxScroll = Math.max(0, rows - maxRow);
    if (SG.ui.scroll > maxScroll) SG.ui.scroll = maxScroll;
    var scroll = Math.min(SG.ui.scroll, maxScroll);
    ctx.save();
    ctx.beginPath(); ctx.rect(PX + 16, top - 4, PW - 32, FOOT - top + 6); ctx.clip();
    list.forEach(function (a, i) {
      var c = i % cols, r = Math.floor(i / cols);
      var x = PX + 22 + c * (cw + gapX), y = top + (r - scroll) * (rowH + gapY);
      if (y + rowH < top - 10 || y > FOOT + 10) return;
      var rec = s.achievements[a.id] || {};
      var pr = SG.achProgress(a);
      var done = !!rec.done, got = !!rec.claimed;
      U.rect(ctx, x, y, cw, rowH, 11, got ? T.field : (done ? T.panel2 : T.panel),
        done ? (got ? T.line : T.gold) : 'rgba(0,0,0,.06)', done && !got ? 2 : 1.2, { shadow: false });
      var ix2 = x + 22, iy2 = y + 20;
      var iconCol = got ? T.soft : (done ? T.gold : T.faint);
      if (T.style === 'soft') { ctx.beginPath(); ctx.arc(ix2, iy2, 12, 0, Math.PI * 2); ctx.fillStyle = iconCol; ctx.fill(); }
      else { ctx.fillStyle = iconCol; ctx.fillRect(ix2 - 11, iy2 - 11, 22, 22); }
      U.txt(ctx, a.icon, ix2, iy2 + 1, 12, got ? T.panel : '#fff', 'center', 800, false);
      U.txt(ctx, a.name, x + 40, y + 14, 11, done ? T.text : T.soft, 'left', 800);
      U.txt(ctx, a.desc, x + 40, y + 28, 9, T.soft, 'left', 600, false);
      U.progress(ctx, x + 40, y + 37, cw - 116, 5, pr.cur / pr.goal, done ? T.accent : T.blue);
      U.txt(ctx, pr.cur + '/' + pr.goal, x + 40, y + 49, 8, T.faint, 'left', 600, false);
      U.txt(ctx, '+' + a.gem + '钻', x + cw - 12, y + 13, 10, T.blue, 'right', 700);
      if (done && !got) U.btn(ctx, 'claim-' + a.id, x + cw - 60, y + 23, 48, 21, '领取', { color: T.gold, size: 10, textColor: '#6B4A00', data: a.id });
      else if (got) U.txt(ctx, '已领取', x + cw - 12, y + 30, 9, T.accent, 'right', 700, false);
      else U.txt(ctx, '进行中', x + cw - 12, y + 30, 9, T.faint, 'right', 600, false);
    });
    ctx.restore();
    if (maxScroll > 0) {
      var th = Math.max(26, (maxRow / rows) * (FOOT - top));
      var sy = top + (scroll / maxScroll) * (FOOT - top - th);
      U.rect(ctx, PX + PW - 14, sy, 4, th, 2, T.soft, null, 0, { shadow: false });
    }
  }

  /* ============================================================
   * 基因树
   * ============================================================ */
  function genes(ctx, s, t) {
    var U = SG.U, T = U.T;
    U.txt(ctx, '钻石：' + s.gems, PX + 22, HEAD + 6, 13, T.blue, 'left', 800);
    U.txt(ctx, '永久生效 · 过关不清空 · 前置解锁后开放后续', PX + 106, HEAD + 6, 10, T.soft, 'left', 600, false);

    var nodeW = 200, nodeH = 88;
    var colX = [PX + 24, PX + 24 + 216, PX + 24 + 432];
    var rowY = [HEAD + 36, HEAD + 36 + 116, HEAD + 36 + 232];
    var pos = {};
    SG.GENES.forEach(function (g) { pos[g.id] = { x: colX[g.col], y: rowY[g.row] }; });
    // 连线
    SG.GENES.forEach(function (g) {
      if (!g.parent) return;
      var p = pos[g.parent], c = pos[g.id];
      var unlocked = (s.genes[g.parent] || 0) >= 1;
      ctx.save();
      ctx.strokeStyle = unlocked ? T.accent : 'rgba(0,0,0,.10)';
      ctx.lineWidth = unlocked ? 4 : 3;
      ctx.beginPath();
      ctx.moveTo(p.x + nodeW / 2, p.y + nodeH);
      ctx.bezierCurveTo(p.x + nodeW / 2, p.y + nodeH + 28, c.x + nodeW / 2, c.y - 28, c.x + nodeW / 2, c.y);
      ctx.stroke();
      ctx.restore();
    });
    SG.GENES.forEach(function (g) {
      var p = pos[g.id], lv = s.genes[g.id] || 0;
      var open = !g.parent || (s.genes[g.parent] || 0) >= 1;
      var sel = SG.ui.geneSel === g.id;
      U.rect(ctx, p.x, p.y, nodeW, nodeH, 13, open ? T.panel : T.field, sel ? g.color : (open ? T.line : 'rgba(0,0,0,.08)'), sel ? 2.6 : 1.3, { shadow: false });
      var ix = p.x + 26, iy = p.y + 26;
      if (T.style === 'soft') { ctx.beginPath(); ctx.arc(ix, iy, 14, 0, Math.PI * 2); ctx.fillStyle = open ? g.color : '#CFC8C0'; ctx.fill(); }
      else { ctx.fillStyle = open ? g.color : '#BDB6B0'; ctx.fillRect(ix - 13, iy - 13, 26, 26); }
      U.txt(ctx, g.name.charAt(0), ix, iy + 1, 13, '#fff', 'center', 800, false);
      U.txt(ctx, g.name, p.x + 48, p.y + 20, 12, open ? T.text : T.faint, 'left', 700);
      U.txt(ctx, g.effect, p.x + 48, p.y + 38, 9, T.soft, 'left', 600, false);
      for (var i = 0; i < SG.GENE_MAX; i++) {
        var dx = p.x + 14 + i * 12, dy = p.y + nodeH - 20;
        if (T.style === 'soft') { ctx.beginPath(); ctx.arc(dx, dy, 4, 0, Math.PI * 2); ctx.fillStyle = i < lv ? g.color : 'rgba(0,0,0,.10)'; ctx.fill(); }
        else { ctx.fillStyle = i < lv ? g.color : 'rgba(0,0,0,.12)'; ctx.fillRect(dx - 4, dy - 4, 8, 8); }
      }
      U.txt(ctx, 'Lv.' + lv + '/' + SG.GENE_MAX, p.x + nodeW - 12, p.y + nodeH - 20, 9, T.soft, 'right', 700, false);
      SG.ui.reg('gene-node-' + g.id, p.x, p.y, nodeW, nodeH, g.id);
    });

    // 详情
    var dx0 = PX + PW - 412, dy0 = HEAD, dw = 396, dh = FOOT - HEAD;
    var g2 = SG.GENES.filter(function (x) { return x.id === SG.ui.geneSel; })[0] || SG.GENES[0];
    var lv2 = s.genes[g2.id] || 0;
    var cost = SG.GENE_COST(g2, lv2);
    var open2 = !g2.parent || (s.genes[g2.parent] || 0) >= 1;
    U.rect(ctx, dx0, dy0, dw, dh, 16, T.panel2, T.line, 1.8, { shadow: false });
    U.txt(ctx, '基因详情', dx0 + 20, dy0 + 22, 12, T.soft, 'left', 700, false);
    var big = dx0 + dw / 2;
    ctx.save(); ctx.shadowColor = U.alpha(g2.color, .5); ctx.shadowBlur = 16;
    if (T.style === 'soft') { ctx.beginPath(); ctx.arc(big, dy0 + 96, 34, 0, Math.PI * 2); ctx.fillStyle = g2.color; ctx.fill(); }
    else { ctx.fillStyle = g2.color; ctx.fillRect(big - 32, dy0 + 64, 64, 64); }
    ctx.restore();
    U.txt(ctx, g2.name.charAt(0), big, dy0 + 97, 28, '#fff', 'center', 800, false);
    U.txt(ctx, g2.name, big, dy0 + 152, 19, T.text, 'center', 800);
    U.txt(ctx, g2.desc, big, dy0 + 174, 11, T.soft, 'center', 600, false);
    U.rect(ctx, dx0 + 20, dy0 + 192, dw - 40, 62, 11, T.field, 'rgba(0,0,0,.05)', 1, { shadow: false });
    U.txt(ctx, '当前等级', dx0 + 34, dy0 + 210, 10, T.soft, 'left', 600, false);
    U.txt(ctx, 'Lv.' + lv2 + ' / ' + SG.GENE_MAX, dx0 + dw - 34, dy0 + 210, 11, T.text, 'right', 700);
    U.progress(ctx, dx0 + 34, dy0 + 228, dw - 68, 11, lv2 / SG.GENE_MAX, g2.color);
    var base = g2.per;
    var cur = g2.value + ' +' + Math.round(base * lv2 * (g2.per < 1 ? 100 : 1)) + (g2.per < 1 ? '%' : '');
    var nxt = g2.value + ' +' + Math.round(base * (lv2 + 1) * (g2.per < 1 ? 100 : 1)) + (g2.per < 1 ? '%' : '');
    U.txt(ctx, lv2 ? ('当前：' + cur) : '尚未激活', big, dy0 + 274, 12, T.text, 'center', 700, false);
    if (!open2) {
      var pn = (SG.GENES.filter(function (x) { return x.id === g2.parent; })[0] || {}).name;
      U.txt(ctx, '需先解锁前置：' + pn, big, dy0 + 310, 12, T.bad, 'center', 700, false);
      U.txt(ctx, '前置升到 Lv.1 即可开放', big, dy0 + 332, 10, T.faint, 'center', 600, false);
    } else if (lv2 >= SG.GENE_MAX) {
      U.txt(ctx, '已满级 · 永久生效', big, dy0 + 310, 13, T.accent, 'center', 800);
    } else {
      U.btn(ctx, 'gene-up', dx0 + 20, dy0 + 296, dw - 40, 46, '升级 · ' + cost + ' 钻石', {
        color: g2.color, disabled: s.gems < cost, size: 14, data: g2.id
      });
      U.txt(ctx, '下一级：' + nxt, big, dy0 + 360, 11, T.soft, 'center', 600, false);
    }
    U.btn(ctx, 'gene-ad', dx0 + 20, dy0 + 380, dw - 40, 42, '看广告 · 钻石 +3', { color: T.purple, size: 12 });
    U.txt(ctx, '通关 / 成就 / 图鉴解锁都会产出钻石', big, dy0 + 440, 10, T.faint, 'center', 600, false);
  }

  /* ============================================================
   * Buff 总属性
   * ============================================================ */
  function buffs(ctx, s, t) {
    var U = SG.U, T = U.T;
    U.txt(ctx, '当前 Buff', PX + 22, HEAD + 4, 13, T.text, 'left', 800);
    var bCount = {};
    (s.buffs || []).forEach(function (b) { bCount[b.id] = (bCount[b.id] || 0) + 1; });
    var ids = Object.keys(bCount);
    if (ids.length) {
      var orbX = PX + 116;
      ids.forEach(function (bid) {
        U.orb(ctx, orbX, HEAD + 4, 10, SG.buffById(bid), { stack: bCount[bid] }, 0);
        orbX += 26;
      });
      U.txt(ctx, '共 ' + s.buffs.length + ' 层', PX + 116 + ids.length * 26 + 6, HEAD + 4, 10, T.soft, 'left', 700, false);
    } else {
      U.txt(ctx, '暂无 Buff', PX + 116, HEAD + 4, 11, T.faint, 'left', 700, false);
    }
    U.txt(ctx, 'Buff 过关清空 · 老虎机和史莱姆普攻都会叠加', PX + 22, HEAD + 24, 10, T.soft, 'left', 600, false);
    var keys = [
      ['atk', '攻击加成'], ['spd', '攻速加成'], ['crit', '暴击几率'], ['maxHp', '生命上限'],
      ['regen', '每秒回复'], ['slow', '敌人减速'], ['pierce', '无视防御'], ['burn', '灼烧强度'],
      ['poison', '中毒强度'], ['shock', '连锁闪电']
    ];
    keys.forEach(function (k, i) {
      var x = PX + 22 + (i % 2) * 386, y = HEAD + 46 + Math.floor(i / 2) * 52;
      U.rect(ctx, x, y, 372, 42, 9, T.field, 'rgba(0,0,0,.05)', 1, { shadow: false });
      U.txt(ctx, k[1], x + 14, y + 21, 12, T.text, 'left', 600, false);
      var v = s.buffTotals[k[0]] || 0;
      var str = (k[0] === 'regen') ? Math.round(v) : Math.round(v * 100) + '%';
      U.txt(ctx, (v ? '+' : '') + str, x + 356, y + 21, 13, v ? T.accent : T.faint, 'right', 800);
      U.progress(ctx, x + 14, y + 34, 344, 4, Math.min(1, k[0] === 'regen' ? v / 40 : v), T.accent);
    });

    var ly = HEAD + 316;
    U.txt(ctx, '六种元素 · 统一为「实心圆 + 单字」', PX + 22, ly, 12, T.soft, 'left', 700);
    SG.BUFFS.forEach(function (b, i) {
      var x = PX + 60 + i * 176;
      U.orb(ctx, x, ly + 44, 18, b, null, 0);
      U.txt(ctx, b.name, x + 26, ly + 38, 12, T.text, 'left', 700);
      U.txt(ctx, b.fx, x + 26, ly + 55, 9, T.soft, 'left', 600, false);
    });
    U.rect(ctx, PX + 22, HEAD + 408, PW - 44, 88, 12, T.field, T.line, 1.4, { shadow: false });
    U.txt(ctx, '怎么叠加', PX + 40, HEAD + 428, 11, T.text, 'left', 800);
    U.txt(ctx, '① 拉动左侧老虎机：三连 > 双连 > 乱流，层数越高越强  ② 史莱姆每次普攻有概率随机触发一种元素  ③ 过关后清空，基因与图鉴永久保留',
      PX + 40, HEAD + 452, 10, T.soft, 'left', 600, false);
    U.txt(ctx, '④ 打在哥布林身上的元素会以同色实心圆显示在脚下，数字代表叠加层数',
      PX + 40, HEAD + 474, 10, T.soft, 'left', 600, false);
  }

  /* ============================================================
   * 排行榜
   * ============================================================ */
  function leaderboard(ctx, s, t) {
    var U = SG.U, T = U.T;
    var kinds = [['gallery', '图鉴解锁'], ['kills', '杀敌数'], ['stage', '关卡进度']];
    kinds.forEach(function (k, i) {
      var on = SG.ui.lbKind === k[0];
      U.btn(ctx, 'lb-kind-' + k[0], PX + 22 + i * 118, HEAD, 108, 32, k[1], {
        color: on ? T.accent : T.field, size: 12, textColor: on ? '#fff' : T.text
      });
    });
    var periods = [['live', '实时'], ['week', '周榜'], ['month', '月榜']];
    periods.forEach(function (p, i) {
      var on = SG.ui.lbPeriod === p[0];
      U.btn(ctx, 'lb-period-' + p[0], PX + 392 + i * 78, HEAD, 70, 32, p[1], {
        color: on ? T.gold : T.field, size: 11, textColor: on ? '#6B4A00' : T.text
      });
    });
    U.txt(ctx, '全球前 100 · 上下滑动查看', PX + PW - 22, HEAD + 16, 10, T.faint, 'right', 600, false);

    var rows = SG.leaderboard(SG.ui.lbKind, SG.ui.lbPeriod);
    var top = HEAD + 76, rowH = 34, footY = FOOT - 50;
    var areaH = footY - top - 6;
    var visible = Math.floor(areaH / rowH);
    var maxScroll = Math.max(0, rows.length - visible);
    if (SG.ui.lbScroll == null) SG.ui.lbScroll = 0;
    SG.ui.lbScroll = Math.max(0, Math.min(maxScroll, SG.ui.lbScroll));
    var sc = SG.ui.lbScroll;

    // 表头
    U.rect(ctx, PX + 22, top - 26, PW - 44, 24, 7, T.style === 'soft' ? T.panel2 : T.field, null, 0, { shadow: false });
    U.txt(ctx, '排名', PX + 44, top - 14, 10, T.soft, 'left', 700, false);
    U.txt(ctx, '玩家', PX + 116, top - 14, 10, T.soft, 'left', 700, false);
    U.txt(ctx, '成绩', PX + PW - 60, top - 14, 10, T.soft, 'right', 700, false);

    SG.ui.reg('lb-scroll', PX + 22, top, PW - 44, areaH);
    ctx.save();
    ctx.beginPath(); ctx.rect(PX + 22, top, PW - 44, areaH); ctx.clip();
    var medal = ['#F2C14E', '#C0C7CE', '#D08B4E'];
    for (var vi = 0; vi <= visible; vi++) {
      var ri = Math.floor(sc) + vi;
      if (ri >= rows.length) break;
      var r = rows[ri];
      var y = top + vi * rowH - (sc % 1) * rowH;
      var me = r.me;
      U.rect(ctx, PX + 22, y + 1, PW - 44, rowH - 5, 8,
        me ? U.alpha(T.accent, .20) : (ri % 2 ? T.panel2 : T.panel),
        me ? T.accent : 'rgba(0,0,0,.04)', me ? 1.8 : 1, { shadow: false });
      if (r.rank <= 3) {
        ctx.beginPath();
        if (T.style === 'soft') { ctx.arc(PX + 52, y + 16, 10, 0, Math.PI * 2); }
        else { ctx.rect(PX + 42, y + 7, 20, 20); }
        ctx.fillStyle = medal[r.rank - 1]; ctx.fill();
        U.txt(ctx, '' + r.rank, PX + 52, y + 17, 11, '#fff', 'center', 800, false);
      } else {
        U.txt(ctx, '' + r.rank, PX + 52, y + 16, 11, me ? T.accent : T.soft, 'center', 700, false);
      }
      art().slime(ctx, PX + 88, y + 17, 9, ((r.rank * 7) % 100) + 1, { t: t, seed: r.rank, badge: false });
      U.txt(ctx, r.name, PX + 112, y + 16, 12, me ? T.accent : T.text, 'left', me ? 800 : 700);
      var val = SG.ui.lbKind === 'gallery' ? r.value + ' / 100'
        : (SG.ui.lbKind === 'kills' ? SG.FMT(r.value) + ' 击杀' : '第 ' + r.value + ' 关');
      U.txt(ctx, val, PX + PW - 60, y + 16, 12, me ? T.accent : T.text, 'right', 700);
    }
    ctx.restore();
    // 滚动条
    if (maxScroll > 0) {
      U.rect(ctx, PX + PW - 26, top, 4, areaH, 2, 'rgba(0,0,0,.07)', null, 0, { shadow: false });
      var th = Math.max(26, (visible / rows.length) * areaH);
      var sy = top + (sc / maxScroll) * (areaH - th);
      U.rect(ctx, PX + PW - 26, sy, 4, th, 2, T.soft, null, 0, { shadow: false });
    }
    // 我的名次固定条
    var meRow = rows.filter(function (x) { return x.me; })[0];
    U.rect(ctx, PX + 22, footY, PW - 44, 38, 10, U.alpha(T.accent, .16), T.accent, 1.6, { shadow: false });
    U.txt(ctx, '我的排名', PX + 40, footY + 19, 11, T.soft, 'left', 700, false);
    U.txt(ctx, '第 ' + (meRow ? meRow.rank : 100) + ' 名 / 共 ' + rows.length + ' 人', PX + 116, footY + 19, 13, T.accent, 'left', 800);
    var mV = meRow ? meRow.value : 0;
    var mStr = SG.ui.lbKind === 'gallery' ? mV + ' / 100'
      : (SG.ui.lbKind === 'kills' ? SG.FMT(mV) + ' 击杀' : '第 ' + mV + ' 关');
    U.txt(ctx, mStr, PX + PW - 40, footY + 19, 12, T.text, 'right', 700);
  }

  /* ============================================================
   * 每日签到 / 任务
   * ============================================================ */
  function daily(ctx, s, t) {
    var U = SG.U, T = U.T;
    var streak = (s.daily && s.daily.streak) || 0;
    var claimedToday = s.daily && s.daily.claimed;
    U.txt(ctx, '连续签到 ' + streak + ' 天', PX + 22, HEAD + 4, 14, T.text, 'left', 800);
    U.txt(ctx, '断签会从头开始，第 7 天大奖 12 钻', PX + 150, HEAD + 4, 10, T.soft, 'left', 600, false);

    SG.DAILY_REWARDS.forEach(function (r, i) {
      var x = PX + 22 + i * 152, y = HEAD + 24, w = 140, h = 104;
      var got = i < streak && (claimedToday || i < streak - 1);
      var isNext = (i === streak) && !claimedToday;
      U.rect(ctx, x, y, w, h, 12, isNext ? T.panel2 : T.field, isNext ? T.gold : T.line, isNext ? 2.4 : 1.2, { shadow: false });
      U.txt(ctx, '第 ' + (i + 1) + ' 天', x + w / 2, y + 18, 10, T.soft, 'center', 600, false);
      U.orb(ctx, x + w / 2, y + 46, 16, SG.BUFFS[i % 6], null, 0);
      U.txt(ctx, '+' + r.gem + ' 钻', x + w / 2, y + 74, 11, T.blue, 'center', 700);
      U.txt(ctx, '+' + r.coin + ' 币', x + w / 2, y + 90, 10, T.gold, 'center', 600, false);
      if (got) {
        ctx.save(); ctx.globalAlpha = .5;
        U.rect(ctx, x, y, w, h, 12, T.style === 'soft' ? '#F2ECDF' : T.field, null, 0, { shadow: false });
        ctx.restore();
        U.txt(ctx, '已领取', x + w / 2, y + 46, 12, T.soft, 'center', 800, false);
      }
    });
    U.btn(ctx, 'daily-claim', PX + 22, HEAD + 140, 320, 46,
      claimedToday ? '今天已签到' : '签到领取', { color: T.gold, disabled: claimedToday, size: 15, textColor: '#6B4A00' });
    U.txt(ctx, claimedToday ? '明天记得再来 · 连续签到奖励递增' : '签到即送金币与钻石', PX + 360, HEAD + 163, 10, T.soft, 'left', 600, false);

    // 每日任务
    U.txt(ctx, '每日任务（每天 0 点刷新）', PX + 22, HEAD + 214, 13, T.text, 'left', 800);
    U.btn(ctx, 'quest-all', PX + PW - 22 - 132, HEAD + 200, 132, 34, '一键领取', { color: T.accent, size: 12 });
    var list = (s.quests.list || []).map(function (id) {
      return SG.QUEST_POOL.filter(function (q) { return q.id === id; })[0];
    }).filter(Boolean);
    list.forEach(function (q, i) {
      var y = HEAD + 244 + i * 104;
      var pr = SG.questProgress(q);
      var done = pr.cur >= pr.goal;
      var got = s.quests.claimed && s.quests.claimed[q.id];
      U.rect(ctx, PX + 22, y, PW - 44, 92, 12, got ? T.field : T.panel, done && !got ? T.gold : T.line, done && !got ? 2 : 1.2, { shadow: false });
      if (T.style === 'soft') { ctx.beginPath(); ctx.arc(PX + 62, y + 46, 20, 0, Math.PI * 2); ctx.fillStyle = done ? T.gold : T.soft; ctx.fill(); }
      else { ctx.fillStyle = done ? T.gold : T.soft; ctx.fillRect(PX + 44, y + 28, 36, 36); }
      U.txt(ctx, q.icon, PX + 62, y + 47, 16, '#fff', 'center', 800, false);
      U.txt(ctx, q.text, PX + 100, y + 30, 14, got ? T.soft : T.text, 'left', 700);
      U.progress(ctx, PX + 100, y + 48, 520, 12, pr.cur / pr.goal, done ? T.accent : T.blue);
      U.txt(ctx, pr.cur + ' / ' + pr.goal, PX + 100, y + 72, 10, T.soft, 'left', 600, false);
      U.txt(ctx, '奖励：' + q.coin + ' 金币 · ' + q.gem + ' 钻石', PX + 640, y + 30, 10, T.soft, 'left', 600, false);
      if (got) U.txt(ctx, '已领取', PX + PW - 44, y + 46, 11, T.accent, 'right', 700, false);
      else if (done) U.btn(ctx, 'quest-' + q.id, PX + PW - 44 - 110, y + 28, 110, 36, '领取', { color: T.gold, size: 12, textColor: '#6B4A00', data: q.id });
      else U.txt(ctx, '进行中', PX + PW - 44, y + 46, 11, T.faint, 'right', 600, false);
    });
  }

  /* ============================================================
   * 设置
   * ============================================================ */
  function settings(ctx, s, t) {
    var U = SG.U, T = U.T;
    var innerX = PX + 26, innerW = PW - 52;
    U.txt(ctx, '画风', innerX, HEAD + 2, 17, T.text, 'left', 800);
    U.txt(ctx, '20 套 · 在首页立绘台左右切换 · 存档与进度完全通用', innerX + 54, HEAD + 2, 12, T.soft, 'left', 600, false);
    var curSt = SG.styleById(s.style);
    var curTh = SG.THEME[s.style];
    var scw = Math.min(600, innerW * 0.47), sch = 188;
    U.rect(ctx, innerX, HEAD + 20, scw, sch, 16, T.panel, T.accent, 2.2, { shadow: false });
    ctx.save();
    U.rr(ctx, innerX + 5, HEAD + 25, 148, sch - 10, 12); ctx.clip();
    var sg3 = ctx.createLinearGradient(0, HEAD + 25, 0, HEAD + 25 + sch);
    sg3.addColorStop(0, curTh.bg1); sg3.addColorStop(1, curTh.sky3);
    ctx.fillStyle = sg3; ctx.fillRect(innerX + 5, HEAD + 25, 148, sch);
    ctx.fillStyle = curTh.hill3; ctx.fillRect(innerX + 5, HEAD + 25 + sch - 46, 148, 46);
    art().slime(ctx, innerX + 79, HEAD + 25 + sch - 56, 28, 100, { t: t, seed: 1 });
    ctx.restore();
    var tx0 = innerX + 172;
    U.txt(ctx, '当前画风', tx0, HEAD + 44, 12, T.soft, 'left', 600, false);
    U.txt(ctx, curSt.name, tx0, HEAD + 74, 24, T.text, 'left', 800);
    U.txt(ctx, curSt.desc, tx0, HEAD + 106, 13, T.soft, 'left', 600, false);
    var gotStyles = 0;
    SG.STYLES.forEach(function (st) { if (SG.styleUnlocked(st.id)) gotStyles++; });
    U.txt(ctx, '已解锁 ' + gotStyles + ' / 20', tx0, HEAD + 134, 13, T.accent, 'left', 700, false);
    U.btn(ctx, 'goto-style', tx0, HEAD + 148, 184, 38, '去首页挑选 ›', { color: T.accent2, size: 14 });

    /* 右侧：怎么玩（和画风卡同高，把整行填满） */
    var hx = innerX + scw + 18, hw = innerW - scw - 18;
    U.rect(ctx, hx, HEAD + 20, hw, sch, 16, T.field, 'rgba(0,0,0,.05)', 1.2, { shadow: false });
    U.txt(ctx, '怎么玩', hx + 22, HEAD + 48, 17, T.text, 'left', 800);
    [
      '拖动合成区的史莱姆到三路战场，它会自动攻击',
      '两个同级拖到一起合成，点击格子右上「卖」可出售',
      '点击战斗史莱姆可收回合成区继续合成',
      '九宫格满后按钮变「一键合成」· 空格暂停 · Esc 关闭'
    ].forEach(function (line, i) {
      U.txt(ctx, '· ' + line, hx + 22, HEAD + 86 + i * 30, 12.5, T.soft, 'left', 600, false);
    });

    /* 声音：一条横排，铺满宽度 */
    var ay = HEAD + 224;
    U.rect(ctx, innerX, ay, innerW, 134, 16, T.field, 'rgba(0,0,0,.05)', 1.2, { shadow: false });
    U.txt(ctx, '声音', innerX + 22, ay + 30, 17, T.text, 'left', 800);
    U.toggle(ctx, 'set-music', innerX + 150, ay + 50, s.settings.music, '背景音乐', 86, 18);
    U.toggle(ctx, 'set-sfx', innerX + 470, ay + 50, s.settings.sfx, '游戏音效', 86, 18);
    U.txt(ctx, '存档每 2 秒自动写入', innerX + innerW - 22, ay + 66, 11.5, T.faint, 'right', 600, false);

    U.btn(ctx, 'help-reset', innerX, FOOT - 76, 220, 50, '重置存档', { color: T.bad, size: 15 });
    U.txt(ctx, '重置会清空金币、钻石、图鉴与关卡进度', innerX + 238, FOOT - 51, 11.5, T.faint, 'left', 600, false);
    U.txt(ctx, 'V4 · 20 画风 / 100 英雄 / 14 哥布林 / 4 难度', PX + PW - 24, FOOT - 51, 11.5, T.faint, 'right', 600, false);
  }

  /* ============================================================
   * 通关结算
   * ============================================================ */
  function stageClear(ctx, r, t) {
    var U = SG.U, T = U.T;
    ctx.fillStyle = 'rgba(35,26,45,.58)'; ctx.fillRect(-(SG.ui.cx || 0), 0, SG.VW, 720);
    SG.ui.reg('modal-block', 0, 0, 1280, 720);
    var px = 350, py = 96, pw = 580, ph = 520;
    U.panel(ctx, px, py, pw, ph, {});
    U.title(ctx, '第 ' + r.stage + ' 关 · 通过！', 640, py + 56, 30, T.accent, 'center', T.panel);
    // 星星
    for (var i = 0; i < 3; i++) {
      var on = i < r.stars;
      U.stars(ctx, 640 + (i - 1) * 44 - 9, py + 96, 1, 22, on ? T.gold : (T.style === 'soft' ? '#DED5C6' : '#9A9A9A'));
    }
    U.txt(ctx, r.stars === 3 ? '完美通关！' : (r.stars === 2 ? '表现不错！' : '惊险过关'), 640, py + 126, 11, T.soft, 'center', 600, false);

    var rows = [
      ['金币', '+' + r.coins, T.gold],
      ['钻石', '+' + r.gems, T.blue],
      ['新英雄', r.hero, T.purple],
      ['新哥布林', r.goblin || '—', T.bad],
      ['本关击杀', '' + r.kills, T.text],
      ['用时', r.time + ' 秒', T.soft]
    ];
    rows.forEach(function (row, i2) {
      var x = px + 30 + (i2 % 2) * 260, y = py + 152 + Math.floor(i2 / 2) * 44;
      U.rect(ctx, x, y, 250, 36, 9, T.field, 'rgba(0,0,0,.05)', 1, { shadow: false });
      U.txt(ctx, row[0], x + 12, y + 18, 10, T.soft, 'left', 600, false);
      U.txt(ctx, row[1], x + 238, y + 18, 11, row[2], 'right', 700);
    });
    U.txt(ctx, 'Buff 已清空 · 基因永久保留 · 关卡进度已保存', 640, py + 296, 10, T.soft, 'center', 600, false);

    var claimLock = !!r.claimed;
    U.btn(ctx, 'stage-double', px + 30, py + 316, 250, 48, claimLock ? (r.doubled ? '三倍已领取 ✦' : '福利已领取') : '看广告 · 三倍奖励', {
      color: T.gold, disabled: claimLock, size: 12, textColor: '#6B4A00'
    });
    U.btn(ctx, 'stage-claim', px + 300, py + 316, 250, 48, claimLock ? '单倍已到账' : '单倍领取', {
      color: T.accent2, disabled: claimLock, size: 13
    });
    U.btn(ctx, 'stage-home', px + 30, py + 374, 250, 48, '回首页', { color: T.purple, size: 13 });
    U.btn(ctx, 'stage-continue', px + 300, py + 374, 250, 48, '进入第 ' + (r.stage + 1) + ' 关 →', { color: T.accent, size: 13 });
    U.txt(ctx, r.claimed ? '奖励已领取 · 随时可以进入下一关' : '未领取直接进下一关，会自动按单倍到账', 640, py + 444, 10, T.soft, 'center', 600, false);
  }

  /* ============================================================
   * 失败
   * ============================================================ */
  function gameOver(ctx, s, t) {
    var U = SG.U, T = U.T;
    ctx.fillStyle = 'rgba(35,26,45,.58)'; ctx.fillRect(-(SG.ui.cx || 0), 0, SG.VW, 720);
    SG.ui.reg('modal-block', 0, 0, 1280, 720);
    U.panel(ctx, 400, 160, 480, 400, {});
    U.title(ctx, '城堡失守啦…', 640, 216, 28, T.bad, 'center', T.panel);
    U.txt(ctx, s.endless ? ('无尽挑战 · 坚持到第 ' + s.wave + ' 波') : ('坚持到了第 ' + s.stage + ' 关 · 第 ' + s.wave + ' 波'), 640, 260, 12, T.text, 'center', 600, false);
    var stats = [['本局击杀', SG.FMT(s.runKills)], ['累计击杀', SG.FMT(s.kills)], ['最高连击', '×' + (s.comboMax || 0)], ['图鉴', Object.keys(s.unlocked).length + '/100']];
    stats.forEach(function (st, i) {
      var x = 426 + (i % 2) * 230, y = 288 + Math.floor(i / 2) * 52;
      U.rect(ctx, x, y, 218, 44, 9, T.field, 'rgba(0,0,0,.05)', 1, { shadow: false });
      U.txt(ctx, st[0], x + 12, y + 22, 10, T.soft, 'left', 600, false);
      U.txt(ctx, st[1], x + 206, y + 22, 12, T.text, 'right', 800);
    });
    U.btn(ctx, 'ad-revive', 426, 400, 428, 48, '看广告 · 城堡满血复活继续', { color: T.gold, size: 13, textColor: '#6B4A00' });
    U.btn(ctx, 'over-home', 426, 458, 208, 44, '回到首页', { color: T.accent2, size: 13 });
    U.btn(ctx, 'over-restart', 646, 458, 208, 44, '再来一局', { color: T.accent, size: 13 });
  }

  /* ============================================================
   * 暂停
   * ============================================================ */
  function pauseModal(ctx, s, t) {
    var U = SG.U, T = U.T;
    ctx.fillStyle = 'rgba(35,26,45,.5)'; ctx.fillRect(-(SG.ui.cx || 0), 0, SG.VW, 720);
    SG.ui.reg('modal-block', 0, 0, 1280, 720);
    U.panel(ctx, 460, 200, 360, 320, {});
    U.title(ctx, '游戏暂停', 640, 254, 26, T.text, 'center', T.panel);
    U.txt(ctx, '第 ' + s.stage + ' 关 · 第 ' + s.wave + ' 波 · 击杀 ' + s.kills, 640, 286, 11, T.soft, 'center', 600, false);
    U.btn(ctx, 'resume', 500, 312, 280, 46, '继续冒险', { color: T.accent, size: 15 });
    U.btn(ctx, 'pause-settings', 500, 368, 280, 42, '设置 / 画风', { color: T.accent2, size: 13 });
    U.btn(ctx, 'pause-home', 500, 420, 280, 42, '回到首页', { color: T.purple, size: 13 });
    U.btn(ctx, 'pause-restart', 500, 472, 280, 32, '重开本关', { color: T.bad, size: 11 });
  }

  /* ============================================================
   * 画风选择
   * ============================================================ */
  function stylePicker(ctx, s, t) {
    var U = SG.U, T = U.T;
    ctx.fillStyle = 'rgba(20,16,26,.80)'; ctx.fillRect(-(SG.ui.cx || 0), 0, SG.VW, 720);
    SG.ui.reg('modal-block', 0, 0, 1280, 720);
    U.panel(ctx, 86, 44, 1108, 632, {});
    U.title(ctx, '选择画风 · 20 套', 640, 92, 28, T.text, 'center', T.panel);
    var freeN = SG.FREE_STYLES.length, gotN = 0;
    SG.STYLES.forEach(function (st) { if (SG.styleUnlocked(st.id)) gotN++; });
    U.txt(ctx, '画风只影响外观，进度与数值完全通用 · 已解锁 ' + gotN + ' / 20 · 其余看广告解锁',
      640, 122, 11, T.soft, 'center', 600, false);

    var cols = 5, cw = 196, chh = 112, gx = 16, gy = 10;
    var x0 = 114, y0 = 142;
    SG.STYLES.forEach(function (st, i) {
      var x = x0 + (i % cols) * (cw + gx), y = y0 + Math.floor(i / cols) * (chh + gy);
      var open = SG.styleUnlocked(st.id);
      var on = s.style === st.id;
      U.rect(ctx, x, y, cw, chh, 12, open ? T.panel : T.field, on ? T.accent : (open ? T.line : U.alpha(T.ink, .12)), on ? 2.6 : 1.2, { shadow: false });

      // 预览窗：静态缩略图一次烘好，之后每帧只贴图（不再重画 20 只史莱姆）
      var pvx = x + 7, pvy = y + 7, pvw = 80, pvh = chh - 14;
      ctx.save();
      U.rr(ctx, pvx, pvy, pvw, pvh, 8); ctx.clip();
      ctx.drawImage(styleThumb(st, open), pvx, pvy, pvw, pvh);
      // 锁标（不影响看清风格）
      if (!open) {
        ctx.beginPath(); ctx.arc(pvx + pvw - 13, pvy + 13, 9, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(20,16,26,.72)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
        U.txt(ctx, '🔒', pvx + pvw - 13, pvy + 13, 8, '#fff', 'center', 700, false);
      }
      ctx.restore();

      // 文字
      U.txt(ctx, st.name, x + 96, y + 26, 14, open ? T.text : T.faint, 'left', 800);
      U.txt(ctx, st.sub, x + 96, y + 44, 8, T.soft, 'left', 600, false);
      if (open) {
        if (on) U.txt(ctx, '✓ 当前', x + 96, y + 66, 11, T.accent, 'left', 800);
        else U.txt(ctx, '点击使用', x + 96, y + 66, 10, T.soft, 'left', 600, false);
      } else {
        U.txt(ctx, '🔒 看广告解锁', x + 96, y + 66, 10, T.purple, 'left', 700, false);
      }
      if (!open) {
        ctx.save(); ctx.globalAlpha = .5;
        ctx.strokeStyle = T.line; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]);
        U.rr(ctx, x + 1, y + 1, cw - 2, chh - 2, 11); ctx.stroke();
        ctx.restore();
      }
      SG.ui.reg('style-' + st.id, x, y, cw, chh, st.id);
    });
    U.txt(ctx, '免费 3 套 · 其余 17 套各看一次广告即可永久解锁（不影响存档与排行）',
      640, 652, 10, T.soft, 'center', 600, false);
    /* 右上角关闭：手机上没 Esc，必须给一个随时能退出的按钮 */
    U.rect(ctx, 1152, 58, 30, 30, 15, T.field, T.line, 1.2, { shadow: false });
    U.txt(ctx, '✕', 1167, 74, 14, T.soft, 'center', 700, false);
    SG.ui.reg('style-close', 1140, 48, 52, 50);
  }

  /* ============================================================
   * 离线收益
   * ============================================================ */
  function offlineModal(ctx, s, t) {
    var U = SG.U, T = U.T, o = s.offline;
    ctx.fillStyle = 'rgba(35,26,45,.56)'; ctx.fillRect(-(SG.ui.cx || 0), 0, SG.VW, 720);
    SG.ui.reg('modal-block', 0, 0, 1280, 720);
    U.panel(ctx, 430, 210, 420, 300, {});
    U.title(ctx, '欢迎回来！', 640, 262, 26, T.text, 'center', T.panel);
    U.txt(ctx, '你离开的 ' + (o.minutes >= 60 ? (o.minutes / 60).toFixed(1) + ' 小时' : o.minutes + ' 分钟'), 640, 304, 12, T.soft, 'center', 600, false);
    U.rect(ctx, 470, 322, 340, 72, 12, T.field, T.line, 1.4, { shadow: false });
    U.txt(ctx, '史莱姆们帮你看家', 640, 346, 11, T.soft, 'center', 600, false);
    U.txt(ctx, '+' + SG.FMT(o.coins) + ' 金币', 640, 372, 22, T.gold, 'center', 800);
    U.btn(ctx, 'offline-claim', 470, 412, 340, 48, '收下这份收益', { color: T.accent, size: 15 });
    U.txt(ctx, '离线收益最多累计 8 小时', 640, 480, 10, T.faint, 'center', 600, false);
  }

  /* ============================================================
   * 邮箱（奖励 / 公告 / 兑换码）
   * ============================================================ */
  function mailbox(ctx, s, t) {
    var U = SG.U, T = U.T;
    var mails = SG.getMails();
    if (!SG.ui.mailSel || !mails.some(function (m) { return m.id === SG.ui.mailSel; })) {
      SG.ui.mailSel = mails[0].id;
    }
    var listX = PX + 22, listY = HEAD + 4, listW = 320, rowH = 62;
    U.rect(ctx, listX, listY, listW, FOOT - listY - 6, 12, T.field, T.line, 1.4, { shadow: false });
    mails.forEach(function (m, i) {
      var y = listY + 8 + i * rowH;
      if (y + rowH > FOOT) return;
      var sel = SG.ui.mailSel === m.id;
      U.rect(ctx, listX + 8, y, listW - 16, rowH - 8, 9,
        sel ? T.panel2 : T.panel, sel ? T.accent2 : 'rgba(0,0,0,.05)', sel ? 2 : 1, { shadow: false });
      // 图标圆
      ctx.beginPath(); ctx.arc(listX + 34, y + 26, 13, 0, Math.PI * 2);
      ctx.fillStyle = m.claimed ? T.faint : T.blue; ctx.fill();
      U.txt(ctx, m.icon || '✉', listX + 34, y + 27, 11, '#fff', 'center', 800, false);
      U.txt(ctx, m.title, listX + 56, y + 19, 12, m.claimed ? T.soft : T.text, 'left', 700);
      U.txt(ctx, m.from + (m.claimed ? ' · 已领取' : ' · 未领取'), listX + 56, y + 38, 9,
        m.claimed ? T.faint : T.accent, 'left', 600, false);
      if (!m.claimed) {
        ctx.beginPath(); ctx.arc(listX + listW - 20, y + 20, 4, 0, Math.PI * 2);
        ctx.fillStyle = T.bad; ctx.fill();
      }
      SG.ui.reg('mail-row', listX + 8, y, listW - 16, rowH - 8, m.id);
    });

    var selM = mails.filter(function (m) { return m.id === SG.ui.mailSel; })[0] || mails[0];
    var dx = listX + listW + 16, dw = PX + PW - 22 - dx;
    U.rect(ctx, dx, listY, dw, FOOT - listY - 6, 12, T.panel, T.line, 1.4, { shadow: false });
    U.txt(ctx, selM.title, dx + 22, listY + 30, 17, T.text, 'left', 800);
    U.txt(ctx, selM.from, dx + 22, listY + 54, 10, T.soft, 'left', 600, false);
    U.line(ctx, dx + 22, listY + 70, dw - 44);
    var bodyLines = (selM.body || '').split('\n');
    bodyLines.forEach(function (line, i) {
      U.txt(ctx, line, dx + 22, listY + 96 + i * 22, 11.5, T.text, 'left', 600, false);
    });
    // 落款
    U.txt(ctx, '—— ' + selM.from, dx + 22, listY + 104 + bodyLines.length * 22 + 10, 10, T.faint, 'left', 600, false);
    // 附件（跟在正文后，不贴底）
    var ay = Math.min(FOOT - 150, listY + 120 + bodyLines.length * 22 + 28);
    U.rect(ctx, dx + 22, ay, dw - 44, 52, 10, T.field, 'rgba(0,0,0,.05)', 1, { shadow: false });
    U.txt(ctx, '附件', dx + 38, ay + 26, 10, T.soft, 'left', 700, false);
    var att = '金币 +' + (selM.coin || 0) + (selM.gem ? '　钻石 +' + selM.gem : '');
    U.txt(ctx, att, dx + 78, ay + 26, 12, T.gold, 'left', 800);
    U.btn(ctx, 'mail-claim', dx + dw - 150, ay, 120, 44, selM.claimed ? '已领取' : '领取附件',
      { color: selM.claimed ? T.field : T.accent, size: 12, textColor: selM.claimed ? T.soft : '#fff', disabled: selM.claimed });
    // 兑换码
    U.btn(ctx, 'mail-code', dx + 22, FOOT - 84, 150, 40, '输入兑换码', { color: T.purple, size: 12 });
    U.txt(ctx, '关注更新公告可获得兑换码（例如 SLIME2026）', dx + 186, FOOT - 64, 10, T.faint, 'left', 600, false);
  }

  /* ============================================================
   * 面板分发
   * ============================================================ */
  SG.SCREENS = {
    sync: syncPanelLayout,
    home: home,
    panel: function (ctx, s, t) {
      var meta = {
        gallery: { t: '图鉴大全', c: '#5FB98C', i: '▤', s: '点击左侧任意一只查看立绘与属性 · 100 位史莱姆 · 14 种哥布林' },
        achievements: { t: '成就殿堂', c: '#E8A33D', i: '★', s: '达成条件后手动领取钻石' },
        genes: { t: '钻石基因树', c: '#8B6EE0', i: '❖', s: '永久生效 · 过关不清空' },
        buffs: { t: 'Buff 总属性', c: '#3F9EDB', i: '✦', s: '老虎机与普攻叠加的全部增益' },
        leaderboard: { t: '排行榜', c: '#D9A227', i: '♛', s: '图鉴解锁 / 杀敌 / 关卡 · 实时 / 周 / 月' },
        daily: { t: '每日福利', c: '#66BFA4', i: '◷', s: '签到与每日任务，每天 0 点刷新' },
        settings: { t: '设置', c: '#7D8794', i: '⚙', s: '画风 · 声音 · 存档' },
        mail: { t: '邮箱', c: '#5B9BD5', i: '✉', s: '系统邮件 · 每日补给 · 兑换码' }
      };
      var mm = meta[s.screen] || { t: '', c: SG.U.T.accent, i: '◆', s: '' };
      panelShell(ctx, s, mm.t, { color: mm.c, icon: mm.i, sub: mm.s, noHead: s.screen === 'gallery' });
      if (s.screen === 'gallery') gallery(ctx, s, t);
      else if (s.screen === 'achievements') achievements(ctx, s, t);
      else if (s.screen === 'genes') genes(ctx, s, t);
      else if (s.screen === 'buffs') buffs(ctx, s, t);
      else if (s.screen === 'leaderboard') leaderboard(ctx, s, t);
      else if (s.screen === 'daily') daily(ctx, s, t);
      else if (s.screen === 'settings') settings(ctx, s, t);
      else if (s.screen === 'mail') mailbox(ctx, s, t);
    },
    stageClear: stageClear,
    gameOver: gameOver,
    pauseModal: pauseModal,
    stylePicker: stylePicker,
    offlineModal: offlineModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
