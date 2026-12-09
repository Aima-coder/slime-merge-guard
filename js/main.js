/* ============================================================
 * 入口：输入 / 主循环 / 交互分发（V4）
 * 弹窗：只有「关闭 / 返回」按钮才退出，点四周无效
 * ============================================================ */
(function (global) {
  'use strict';
  var SG = global.SG;
  var canvas, ctx, scale = 1, offX = 0, offY = 0, dpr = 1, native = false;
  var safe = { t: 0, r: 0, b: 0, l: 0 };
  var safeProbe = null;
  var rotateEl = null, fsAsked = false;
  var bdKey = '', bdGrad = null, bdGlow = null, bdDots = null;
  var themeId = '', themeT = null;

  /* 视口：canvas 是 fixed + 100%，对应 layout viewport（innerWidth/Height）。
     不能用 visualViewport.height —— 它在 iOS 上比 innerHeight 小（地址栏占位），
     拿它算画布会在底部留一条永远没画到的黑边。 */
  function viewSize() {
    var de = global.document && global.document.documentElement;
    var w = global.innerWidth || (de && de.clientWidth) || 1334;
    var h = global.innerHeight || (de && de.clientHeight) || 750;
    return { w: Math.round(w), h: Math.round(h) };
  }

  /* 读取 iOS 刘海 / 圆角的安全区（env() 只能在 CSS 里读，用一个 0 尺寸探针取回来） */
  function readSafeArea() {
    if (!global.document || !global.document.body) return;
    if (!safeProbe) {
      safeProbe = global.document.createElement('div');
      safeProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
        'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);';
      global.document.body.appendChild(safeProbe);
    }
    var cs = global.getComputedStyle(safeProbe);
    safe.t = parseFloat(cs.paddingTop) || 0;
    safe.r = parseFloat(cs.paddingRight) || 0;
    safe.b = parseFloat(cs.paddingBottom) || 0;
    safe.l = parseFloat(cs.paddingLeft) || 0;
  }

  function resize() {
    native = !!SG.platform.needsOffset;
    dpr = Math.min(global.devicePixelRatio || 1, 2);
    var vs = viewSize();
    var vw = Math.max(240, vs.w), vh = Math.max(240, vs.h);
    readSafeArea();

    /* 设计基准 1334×750（≈16:9）；内部绘制以 720 高为单位制。
       - 高度：永远铺满整屏（scale = vh/720），上下不留黑边、不被状态栏挤压
       - 宽度：逻辑宽度 = 屏幕宽 / scale，随手机比例自动变化
         16:9 → 1280，19.5:9 → 1387，20:9 → 1600 …
         多出来的宽度全部给右侧战场，右边空间最大
       - UI 里所有「贴右」元素都按 SG.VW 计算，不做固定坐标 */
    /* 屏幕比 16:9 宽（绝大多数横屏手机）：高度铺满，宽度向右延伸。
       屏幕比 16:9 窄（4:3 平板 / 折叠屏外屏）：按宽度等比缩放并垂直居中，
       上下多出的区域用背景 cover 铺满，绝不裁掉右侧按钮和跑道。 */
    var wide = vw / vh >= 1280 / 720 - 0.02;
    if (wide) {
      scale = vh / 720;
      offX = 0; offY = 0;
      SG.VW = Math.max(1280, vw / scale);   /* 竖屏有转屏提示层，逻辑宽度不塌缩 */
      SG.MODE = 'wide';
    } else {
      scale = vw / 1280;
      offX = 0;
      offY = (vh - 720 * scale) / 2;
      SG.VW = 1280;
      SG.MODE = 'narrow';
    }
    SG.VH = 720;
    SG.SAFE = {
      l: safe.l / scale, r: safe.r / scale,
      t: safe.t / scale, b: safe.b / scale
    };
    if (SG.relayout) SG.relayout();
    SG.ui.cx = (SG.VW - 1280) / 2;      /* 1280 基准的面板/首页居中偏移 */

    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    canvas.style.left = '0px'; canvas.style.top = '0px';
    canvas.style.width = '100%'; canvas.style.height = '100%';
    applyTransform();
    SG.viewport = { scale: scale, offX: offX, offY: offY, dpr: dpr, vw: vw, vh: vh };
    bdKey = '';
    syncRotate(vw, vh);
  }

  /* 逻辑坐标 (0,0) 对应屏幕上的 offX/offY（小游戏端由 render 内部平移，这里不再重复） */
  function applyTransform() {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offX, dpr * offY);
  }

  /* ---------- 竖屏提示：手机拿横过来才开打 ---------- */
  var lastVertical = null;
  function syncRotate(vw, vh) {
    var vertical = vh > vw * 1.04;
    /* 从竖屏转成横屏：允许下一次点击再要一次全屏 */
    if (lastVertical === true && !vertical) fsAsked = false;
    lastVertical = vertical;
    if (!rotateEl) rotateEl = global.document.getElementById('rotate');
    if (rotateEl) rotateEl.classList.toggle('show', vertical);
  }

  /* ---------- 当前画风主题（背景色取自同一套配色，保证风格统一） ---------- */
  function themeNow() {
    var sid = (SG.state && SG.state.style) || 'cozy';
    if (themeId === sid && themeT) return themeT;
    try { themeT = SG.makeUI(sid).T; } catch (e) { themeT = (SG.U && SG.U.T) || null; }
    themeId = sid; bdKey = '';
    return themeT;
  }

  /* 窄屏（比 16:9 窄）专用：把背景按 cover 画满整屏，
     内容区由 SG.render 自己画，二者不冲突（靠 _skipBg 去重）。 */
  function paintBgCover(c) {
    if (!SG.state || !SG.drawBg) return;
    var W = canvas.width, H = canvas.height;
    var T = themeNow();
    if (T) { c.fillStyle = T.bg2 || T.bg1 || '#2b2432'; c.fillRect(0, 0, W, H); }
    var cs = Math.max(W / SG.VW, H / 720);
    var bx = (W - SG.VW * cs) / 2, by = (H - 720 * cs) / 2;
    c.save();
    c.setTransform(cs, 0, 0, cs, bx, by);
    try {
      SG.U = SG.makeUI(SG.state.style);
      SG._skipBg = false;
      SG.drawBg(c, performance.now() / 1000);
    } catch (e) {}
    SG._skipBg = true;
    c.restore();
  }

  function point(e) {
    var r = canvas.getBoundingClientRect();
    var cx = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    var cy = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    return { x: (cx - r.left - offX) / scale, y: (cy - r.top - offY) / scale };
  }
  function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
  function findRegion(p) {
    var rs = SG.ui.regions;
    for (var i = rs.length - 1; i >= 0; i--) if (inRect(p, rs[i])) return rs[i];
    return null;
  }
  function laneAt(p) {
    for (var l = 0; l < 3; l++) {
      if (p.y >= SG.LAYOUT.laneTop[l] && p.y <= SG.LAYOUT.laneTop[l] + SG.LAYOUT.laneH && p.x >= SG.SCENE_RECT.BATTLE.x && p.x <= SG.VW - 14) return l;
    }
    return -1;
  }
  function cellAt(p) {
    var g = SG.LAYOUT.grid;
    for (var i = 0; i < 9; i++) {
      var cx = g.x + (i % 3) * (g.cell + g.gap), cy = g.y + Math.floor(i / 3) * (g.cell + g.gap);
      if (p.x >= cx && p.x <= cx + g.cell && p.y >= cy && p.y <= cy + g.cell) return i;
    }
    return -1;
  }

  var pointer = { down: false, start: null, moved: false, region: null };
  function blocked() {
    var s = SG.state;
    return s.home || SG.ui.stylePick || s.screen || s.gameOver || s.paused || s.stageClear || SG.ui.demoAd;
  }

  function ensureAudio() {
    if (SG.audio && !SG.state.audioReady) {
      SG.state.audioReady = true; SG.audio.resume();
      SG.audio.setMusic(SG.state.settings.music);
      SG.audio.setSfx(SG.state.settings.sfx);
    }
  }

  /* 浏览器里第一次点屏幕就进全屏（安卓 Chrome/Edge 支持；iOS / 微信内不支持，静默跳过） */
  function tryFullscreen() {
    if (native || fsAsked) return;
    fsAsked = true;
    if (global.innerWidth < global.innerHeight) return;   /* 竖屏不抢全屏 */
    var el = global.document && global.document.documentElement;
    if (!el) return;
    var fn = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!fn) return;
    try {
      var r = fn.call(el, { navigationUI: 'hide' });
      if (r && r.catch) r.catch(function () {});
    } catch (e) {}
  }

  function onDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    ensureAudio();
    tryFullscreen();
    var p = point(e);
    pointer.down = true; pointer.start = p; pointer.moved = false; pointer.region = findRegion(p);
    var s = SG.state;
    if (pointer.region && pointer.region.id === 'lever' && !blocked()) {
      s.leverDrag = { startY: p.y, pull: false };
    } else if (!blocked()) {
      if (pointer.region && pointer.region.id === 'grid') {
        s.drag = { from: 'grid', index: pointer.region.data, level: s.grid[pointer.region.data].level, x: p.x, y: p.y, active: false };
      } else if (pointer.region && pointer.region.id === 'battle-slime') {
        s.drag = { from: 'battle', index: pointer.region.data, level: s.battle[pointer.region.data].level, x: p.x, y: p.y, active: false };
      } else if (pointer.region && (pointer.region.id === 'list-scroll' || pointer.region.id === 'lb-scroll')) {
        var isLb = pointer.region.id === 'lb-scroll';
        s.listDrag = { startY: p.y, scroll: isLb ? (SG.ui.lbScroll || 0) : SG.ui.scroll, kind: pointer.region.id };
      }
    } else if (pointer.region && (pointer.region.id === 'list-scroll' || pointer.region.id === 'lb-scroll')) {
      var isLb2 = pointer.region.id === 'lb-scroll';
      s.listDrag = { startY: p.y, scroll: isLb2 ? (SG.ui.lbScroll || 0) : SG.ui.scroll, kind: pointer.region.id };
    }
    if (e.cancelable) e.preventDefault();
  }

  function onMove(e) {
    var p = point(e), s = SG.state;
    if (pointer.down && pointer.start && Math.hypot(p.x - pointer.start.x, p.y - pointer.start.y) > 8) pointer.moved = true;
    if (s.leverDrag && p.y - s.leverDrag.startY > 14) s.leverDrag.pull = true;
    if (s.drag) { s.drag.x = p.x; s.drag.y = p.y; if (pointer.moved) s.drag.active = true; }
    if (s.listDrag && pointer.down) {
      var isLb3 = s.listDrag.kind === 'lb-scroll';
      var rowH = isLb3 ? 34 : (s.screen === 'gallery' ? 52 : 46);
      var delta = (p.y - s.listDrag.startY) / rowH;
      var nv = Math.max(0, s.listDrag.scroll - delta);
      if (isLb3) SG.ui.lbScroll = nv; else SG.ui.scroll = nv;
    }
    if (e.cancelable && pointer.down) e.preventDefault();
  }

  function onUp(e) {
    var p = point(e), s = SG.state;
    if (s.leverDrag) {
      var pulled = s.leverDrag.pull;
      s.leverDrag = null;
      if (pulled) SG.spinBuff(false);
      pointer.down = false; pointer.moved = false; pointer.region = null;
      if (e.cancelable) e.preventDefault();
      return;
    }
    if (s.listDrag) { s.listDrag = null; pointer.down = false; pointer.moved = false; pointer.region = null; return; }
    var drag = s.drag;
    if (drag && drag.active) {
      var lane = laneAt(p), cell = cellAt(p);
      if (drag.from === 'grid') {
        if (lane >= 0) SG.deploy(drag.index, lane);
        else if (cell >= 0 && cell !== drag.index) {
          if (s.grid[cell] && s.grid[cell].level === drag.level) SG.mergePair(drag.index, cell);
          else if (!s.grid[cell]) { s.grid[cell] = s.grid[drag.index]; s.grid[drag.index] = null; SG.save(); }
          else SG.toast('等级不同，不能合成哦', '#D97A6A');
        }
      } else if (drag.from === 'battle') {
        if (cell >= 0 || p.x < SG.SCENE_RECT.BATTLE.x) SG.recall(drag.index);
        else if (lane >= 0 && lane !== drag.index && !s.battle[lane]) {
          s.battle[lane] = s.battle[drag.index]; s.battle[lane].lane = lane; s.battle[drag.index] = null; SG.save();
        }
      }
      s.drag = null; pointer.down = false; pointer.moved = false; pointer.region = null;
      if (e.cancelable) e.preventDefault();
      return;
    }
    s.drag = null;
    var r = pointer.region || findRegion(p);
    if (r && inRect(p, r)) handleClick(r, p);
    pointer.down = false; pointer.moved = false; pointer.region = null;
    if (e.cancelable) e.preventDefault();
  }

  function handleClick(r, p) {
    var s = SG.state, id = r.id, d = r.data;
    if (!id || id === 'modal-block') return;
    if (SG.audio) SG.audio.play('click');

    /* ---- 广告演示 ----
       只处理这一层：领奖（满 4 秒）、关闭（随时可走，不发奖励）。
       空白处命中的是 demo-block，同样算关闭 —— 保证任何情况下都能退出。 */
    if (SG.ui.demoAd) {
      var ad = SG.ui.demoAd, dur = ad.dur || 4, ok = ad.t >= dur;
      if (id === 'demo-claim') {
        if (!ok) { ad.hintAt = performance.now() / 1000; return; }   /* 广告层自己给提示，toast 会被遮罩盖住 */
      } else if (id !== 'demo-close' && id !== 'demo-block') {
        return;   /* 理论上不会走到：全屏 block 挡住了其它区域 */
      }
      SG.ui.demoAd = null;
      if (ad.cb) ad.cb(ok);
      return;
    }

    /* ---- 离线收益 ---- */
    if (s.offline) {
      if (id === 'offline-claim') {
        s.coins += s.offline.coins;
        SG.toast('离线收益 +' + SG.FMT(s.offline.coins) + ' 金币', '#E3B85E');
        s.offline = null;
        SG.save();
      }
      return;
    }

    /* ---- 画风选择覆盖层（已改为首页立绘台，仅保留设置里的紧急入口） ---- */
    if (SG.ui.stylePick) {
      if (id === 'style-close') { SG.ui.stylePick = false; SG.ui.scroll = 0; return; }
      if (id && id.indexOf('style-') === 0) {
        var sid = id.slice(6);
        if (SG.styleUnlocked(sid)) {
          SG.setStyle(sid);
          SG.ui.stylePick = false;
          SG.ui.scroll = 0;
          SG.toast('已切换画风：' + (SG.styleById(sid) || {}).name, '#7CBF79');
        } else {
          SG.unlockStyleByAd(sid);
        }
      }
      return;
    }

    /* ---- 结算 ---- */
    if (s.stageClear) {
      if (id === 'stage-double') { SG.doubleStageReward(); return; }
      if (id === 'stage-claim') {
        if (SG.claimStageReward(1)) SG.toast('单倍福利已到账', '#E3B85E');
        return;
      }
      if (id === 'stage-continue') {
        SG.claimStageReward(1);   // 没领取就自动按单倍到账，不让玩家吃亏
        SG.nextStage();
        return;
      }
      if (id === 'stage-home') {
        SG.claimStageReward(1);
        var rec = s.stageClear;
        SG.state.stage = rec.stage + 1;
        s.stageClear = null;
        SG.backHome();
      }
      return;
    }

    /* ---- 失败 ---- */
    if (s.gameOver) {
      if (id === 'ad-revive') SG.watchAd('revive');
      else if (id === 'over-home') SG.backHome();
      else if (id === 'over-restart') { s.gameOver = false; SG.startRun(s.difficulty, s.endless, true); }
      return;
    }

    /* ---- 暂停 ---- */
    if (s.paused && !s.screen) {
      if (id === 'resume') SG.togglePause();
      else if (id === 'pause-settings') { s.paused = false; s.screen = 'settings'; }
      else if (id === 'pause-home') { s.paused = false; SG.backHome(); }
      else if (id === 'pause-restart') { s.paused = false; s.gameOver = false; SG.startRun(s.difficulty, s.endless, true); }
      return;
    }

    /* ---- 弹窗 ---- */
    if (s.screen) {
      if (id === 'close-screen') { s.screen = ''; SG.ui.scroll = 0; return; }
      /* 设置页「去首页挑选」：直接落地到首页的图鉴（战斗中先回首页） */
      if (id === 'goto-style') {
        if (!s.home) SG.backHome();
        s.screen = 'gallery';
        SG.ui.galleryTab = 'slime';
        SG.ui.scrollToSel = false;
        SG.ui.scroll = 0;
        SG.ui.stylePick = false;
        return;
      }
      if (id.indexOf('menu-') === 0 && !s.home) { s.screen = id.slice(5); SG.ui.scroll = 0; if (s.screen === 'gallery') SG.ui.scrollToSel = true; return; }
      if (id === 'tab-slime' || id === 'tab-goblin') { SG.ui.galleryTab = id.slice(4); SG.ui.scrollToSel = true; return; }
      if (id === 'gallery-style-prev' || id === 'gallery-style-next') {
        var gn = SG.STYLES.length;
        SG.ui.galleryStyle = ((SG.ui.galleryStyle || 0) + (id === 'gallery-style-next' ? 1 : gn - 1)) % gn;
        SG.ui.scroll = 0;
        return;
      }
      if (id && id.indexOf('lb-kind-') === 0) { SG.ui.lbKind = id.slice(8); SG.ui.lbScroll = 0; return; }
      if (id && id.indexOf('lb-period-') === 0) { SG.ui.lbPeriod = id.slice(10); SG.ui.lbScroll = 0; return; }
      if (id === 'hero-row') { if (SG.ui.galleryTab === 'slime') SG.ui.selectedHero = d + 1; else SG.ui.selectedGoblin = d; return; }
      if (id === 'mail-row') { SG.ui.mailSel = d; SG.markMailRead(d); return; }
      if (id === 'mail-claim') { SG.claimMail(SG.ui.mailSel); return; }
      if (id === 'mail-code') {
        if (SG.platform.promptCode) SG.platform.promptCode(function (code) { if (code) SG.redeemCode(code); });
        return;
      }
      if (id === 'list-scroll') return;
      if (id === 'claim-all') { SG.claimAllAchievements(); return; }
      if (id.indexOf('claim-') === 0) { SG.claimAchievement(d); return; }
      if (id.indexOf('ach-tab-') === 0) { SG.ui.achFilter = id.slice(8); SG.ui.scroll = 0; return; }
      if (id.indexOf('gene-node-') === 0) { SG.ui.geneSel = id.slice(10); return; }
      if (id === 'gene-up') { SG.upgradeGene(SG.ui.geneSel || 'atk'); return; }
      if (id === 'gene-ad') { SG.watchAd('gene'); return; }
      if (id.indexOf('ms-') === 0) { SG.claimMilestone(+id.slice(3)); return; }
      if (id.indexOf('lb-kind-') === 0) { SG.ui.lbKind = id.slice(8); return; }
      if (id.indexOf('lb-period-') === 0) { SG.ui.lbPeriod = id.slice(10); return; }
      if (id === 'daily-claim') { SG.claimDaily(); return; }
      if (id === 'quest-all') { SG.claimAllQuests(); return; }
      if (id.indexOf('quest-') === 0) { SG.claimQuest(d); return; }
      if (id.indexOf('style-') === 0) { SG.setStyle(id.slice(6)); SG.toast('画风已切换', '#7CBF79'); return; }
      if (id === 'set-music') { SG.setSetting('music', !s.settings.music); return; }
      if (id === 'set-sfx') { SG.setSetting('sfx', !s.settings.sfx); return; }
      if (id === 'help-reset') {
        if (!handleClick._c) {
          handleClick._c = 1;
          SG.toast('再点一次确认重置存档', '#D97A6A');
          setTimeout(function () { handleClick._c = 0; }, 3000);
        } else { handleClick._c = 0; resetGame(); }
        return;
      }
      return;
    }

    /* ---- 首页 ---- */
    if (s.home) {
      if (id === 'coin-ad') { SG.watchAd('coin'); return; }
      if (id === 'gem-ad') { SG.watchAd('gem'); return; }
      if (id === 'coin') { SG.toast('击败哥布林、通关、签到都能获得金币', '#E3B85E'); return; }
      if (id === 'gem') { SG.toast('钻石来自成就、图鉴解锁、通关与广告', '#84B6D6'); return; }
      if (id === 'carousel-prev' || id === 'carousel-next') {
        var n2 = SG.STYLES.length;
        if (SG.ui.browse == null) {
          for (var bi2 = 0; bi2 < n2; bi2++) if (SG.STYLES[bi2].id === s.style) SG.ui.browse = bi2;
        }
        SG.ui.browse = ((SG.ui.browse || 0) + (id === 'carousel-next' ? 1 : n2 - 1)) % n2;
        return;
      }
      if (id === 'home-mail') { s.screen = 'mail'; SG.ui.mailSel = ''; return; }
      if (id === 'style-gem') {
        var stg2 = SG.STYLES[SG.ui.browse || 0];
        if (stg2) SG.unlockStyleByGem(stg2.id);
        return;
      }
      if (id === 'style-use' || id === 'style-unlock') {
        var st2 = SG.STYLES[SG.ui.browse || 0];
        if (!st2) return;
        if (SG.styleUnlocked(st2.id)) {
          SG.setStyle(st2.id);
          SG.toast('已切换到「' + st2.name + '」', '#7CBF79');
        } else {
          SG.unlockStyleByAd(st2.id);
        }
        return;
      }
      if (id === 'lock-diff') { SG.toast('通过第 ' + SG.diffById(d).unlockStage + ' 关后解锁', '#D97A6A'); return; }
      if (id.indexOf('diff-') === 0) { s.difficulty = id.slice(5); s.endless = false; SG.save(); return; }
      if (id === 'start') { SG.startRun(s.difficulty, false, true); return; }
      if (id === 'start-endless') {
        if (!SG.canPlayDiff('endless')) { SG.toast('通过 20 关后解锁无尽挑战', '#D97A6A'); return; }
        SG.startRun('endless', true, true); return;
      }
      if (id === 'home-settings') { s.screen = 'settings'; SG.ui.scroll = 0; return; }
      if (id === 'home-daily') { s.screen = 'daily'; return; }
      if (id === 'home-gallery') { s.screen = 'gallery'; SG.ui.scrollToSel = true; return; }
      if (id === 'home-achievements') { s.screen = 'achievements'; SG.ui.scroll = 0; return; }
      if (id === 'home-coin' || id === 'home-gem') return;
      return;
    }

    /* ---- 战斗 ---- */
    switch (id) {
      case 'pause': SG.togglePause(); break;
      case 'speed': SG.cycleSpeed(); break;
      case 'home-btn': SG.backHome(); break;
      case 'quick-style': SG.ui.stylePick = true; break;
      case 'menu-gallery': case 'menu-achievements': case 'menu-genes': case 'menu-buffs': case 'menu-settings':
        s.screen = id.slice(5); SG.ui.scroll = 0; s.selected = -1; break;
      case 'buff-detail': s.screen = 'buffs'; break;
      case 'coin': SG.toast('金币：击败哥布林、通关、签到'); break;
      case 'gem': SG.toast('钻石：成就、图鉴解锁、通关'); break;
      case 'kills': SG.toast('累计击杀 ' + SG.FMT(s.kills) + ' 只哥布林'); break;
      case 'buy': SG.buySlime(); break;
      case 'hero-ad': SG.watchAd('hero'); break;
      case 'merge':
        if (SG.gridFull() || (s.selected < 0 && SG.gridFull())) SG.autoMerge();
        else if (s.selected >= 0 && s.grid[s.selected]) {
          var tgt = -1;
          for (var i = 0; i < 9; i++) if (i !== s.selected && s.grid[i] && s.grid[i].level === s.grid[s.selected].level) { tgt = i; break; }
          if (tgt >= 0) { SG.mergePair(s.selected, tgt); s.selected = -1; }
          else SG.toast('没有同等级可以合成', '#E3B85E');
        } else {
          var a = -1, b = -1;
          for (var i2 = 0; i2 < 9; i2++) {
            if (!s.grid[i2]) continue;
            for (var j = i2 + 1; j < 9; j++) if (s.grid[j] && s.grid[j].level === s.grid[i2].level) { a = i2; b = j; break; }
            if (a >= 0) break;
          }
          if (a >= 0) SG.mergePair(a, b);
          else if (SG.gridFull()) SG.autoMerge();
          else SG.toast('先招募两只相同等级的史莱姆', '#E3B85E');
        }
        break;
      case 'grid':
        if (s.selected >= 0 && s.selected !== d && s.grid[s.selected] && s.grid[d] && s.grid[s.selected].level === s.grid[d].level) { SG.mergePair(s.selected, d); s.selected = -1; }
        else s.selected = (s.selected === d ? -1 : d);
        break;
      case 'grid-empty':
        if (s.selected >= 0 && s.grid[s.selected]) { s.grid[d] = s.grid[s.selected]; s.grid[s.selected] = null; s.selected = -1; SG.save(); }
        break;
      case 'sell': SG.sellSlime(d); s.selected = -1; break;
      case 'battle-empty': if (s.selected >= 0) SG.deploy(s.selected, d); else SG.toast('先选中史莱姆，或直接拖过来', '#E3B85E'); break;
      case 'battle-slime': SG.recall(d); break;
      case 'lever': case 'spin': SG.spinBuff(false); break;
      case 'spin-ad': SG.watchAd('slot'); break;
      case 'hero-row': SG.ui.selectedHero = d + 1; SG.ui.galleryTab = 'slime'; s.screen = 'gallery'; SG.ui.scrollToSel = true; break;
    }
  }

  function onWheel(e) {
    var s = SG.state;
    if (s.screen === 'achievements' || s.screen === 'gallery') {
      var st1 = Math.max(1, Math.round(Math.abs(e.deltaY) / 120));
      SG.ui.scroll = Math.max(0, SG.ui.scroll + (e.deltaY > 0 ? st1 : -st1));
      if (e.cancelable) e.preventDefault();
    } else if (!s.screen && !s.home) {
      var st2 = Math.max(1, Math.round(Math.abs(e.deltaY) / 120));
      SG.ui.scroll = Math.max(0, SG.ui.scroll + (e.deltaY > 0 ? st2 : -st2));
      if (e.cancelable) e.preventDefault();
    } else if (s.screen === 'leaderboard') {
      var st3 = Math.max(1, Math.round(Math.abs(e.deltaY) / 120));
      SG.ui.lbScroll = Math.max(0, (SG.ui.lbScroll || 0) + (e.deltaY > 0 ? st3 : -st3));
      if (e.cancelable) e.preventDefault();
    }
  }
  function resetGame() {
    SG.platform.storage.set(SG.CONFIG.SAVE_KEY, {});
    if (global.location) global.location.reload();
    else { SG.state = null; SG.init(); }
  }

  var last = 0, saveT = 0;
  function loop(ts) {
    var dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
    if (SG.ui.demoAd) {
      SG.ui.demoAd.t += dt;
    }
    var spd = (SG.state && SG.state.speed) || 1;
    SG.update(dt * spd);
    saveT += dt;
    if (saveT > 2) { saveT = 0; SG.save(); }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.restore();
    SG._skipBg = false;
    if (SG.MODE === 'narrow') paintBgCover(ctx);
    applyTransform();
    SG.render(ctx);
    if (SG.postFx) SG.postFx(ctx);
    if (SG.drawAdLayer) SG.drawAdLayer(ctx);   /* 广告永远最顶层，不会被任何面板盖住 */
    global.requestAnimationFrame(loop);
  }

  function boot() {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    resize();
    global.addEventListener('resize', resize);
    /* 横竖屏切换 / 地址栏收起 / 进出全屏，都要重新算一次 */
    global.addEventListener('orientationchange', function () {
      setTimeout(resize, 120); setTimeout(resize, 420); setTimeout(resize, 900);
    });
    if (global.visualViewport) global.visualViewport.addEventListener('resize', resize);
    global.document.addEventListener('fullscreenchange', function () { setTimeout(resize, 80); });
    global.document.addEventListener('webkitfullscreenchange', function () { setTimeout(resize, 80); });
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', function () {
      pointer.down = false;
      if (SG.state) { SG.state.drag = null; SG.state.leverDrag = null; SG.state.listDrag = null; }
    });
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('keydown', function (e) {
      var s = SG.state;
      if (e.key === 'Escape') {
        if (SG.ui.demoAd) {   /* 广告层最高优先，Esc 直接关（不发奖励） */
          var ad = SG.ui.demoAd; SG.ui.demoAd = null;
          if (ad.cb) ad.cb(ad.t >= (ad.dur || 4));
        }
        else if (SG.ui.stylePick) SG.ui.stylePick = false;
        else if (s.screen) s.screen = '';
        else if (s.paused) SG.togglePause();
      }
      if (e.code === 'Space') { if (!s.home && !s.screen) { SG.togglePause(); e.preventDefault(); } }
    });
    SG.init();
    // 首次进入：直接进首页，用立绘台的 ‹ › 挑画风（不再弹 20 格墙）
    if (!SG.state.stylePicked) {
      SG.state.stylePicked = true;
      SG.ui.browse = 0;
      setTimeout(function () { SG.toast('用左侧 ‹ › 翻看 20 套画风，看中可解锁', '#B098D8'); }, 700);
      SG.save();
    }
    var loading = document.getElementById('loading');
    if (loading) loading.style.display = 'none';
    global.requestAnimationFrame(loop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  SG.debug = {
    click: function (id, data) { handleClick({ id: id, data: data }, { x: 0, y: 0 }); },
    snapshot: function () {
      return {
        home: SG.state.home, coins: SG.state.coins, gems: SG.state.gems, stage: SG.state.stage, wave: SG.state.wave,
        kills: SG.state.kills, grid: SG.state.grid, battle: SG.state.battle, buffs: SG.state.buffs.length,
        difficulty: SG.state.difficulty, endless: SG.state.endless, screen: SG.state.screen,
        slotCd: Math.ceil(SG.state.slot.cd), style: SG.state.style, combo: SG.state.combo
      };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
