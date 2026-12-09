/* ============================================================
 * 核心引擎 V4
 * 难度 / 连击 / 出售 / 星级 / 无尽 / 离线收益 / 每日任务 / 排行榜
 * ============================================================ */
(function (global) {
  'use strict';
  var SG = global.SG = global.SG || {};
  var C = SG.CONFIG;

  SG.LAYOUT = {
    grid: { x: 240, y: 118, cell: 96, gap: 8 },
    laneTop: [146, 322, 498], laneH: 164,
    slimeX: 700, gateX: 590, spawnX: 1198
  };
  SG.SCENE_RECT = {
    LIST: { x: 10, y: 70, w: 116, h: 642 },
    MERGE: { x: 132, y: 70, w: 344, h: 642 },
    BATTLE: { x: 484, y: 70, w: 786, h: 642 }
  };

  /* ------------------------------------------------------------
   * 动态布局：图鉴栏收窄，合成区 / 老虎机 / 战场整体左移，
   * 战场右边界跟着屏幕宽度延伸 —— 屏幕越宽，右侧跑道越长。
   * 注意：只改对象属性，不改对象本身（scene.js 持有的是引用）。
   * ---------------------------------------------------------- */
  SG.relayout = function () {
    var W = SG.VW || 1280;
    var R = SG.SCENE_RECT, L = SG.LAYOUT;
    var lw = 116;                       /* 图鉴栏：由 198 收窄到 116 */
    var mx = 10 + lw + 6;               /* 合成区左边界 */
    var mw = 344;
    var bx = mx + mw + 8;               /* 战场左边界 */
    R.LIST.x = 10;       R.LIST.y = 70;  R.LIST.w = lw;  R.LIST.h = 642;
    R.MERGE.x = mx;      R.MERGE.y = 70; R.MERGE.w = mw; R.MERGE.h = 642;
    R.BATTLE.x = bx;     R.BATTLE.y = 70;
    R.BATTLE.w = Math.max(560, W - bx - 10);
    R.BATTLE.h = 642;
    L.grid.x = mx + 26;
    L.slimeX = bx + 134;
    L.gateX = bx + 24;
    L.spawnX = R.BATTLE.x + R.BATTLE.w - 72;
  };

  SG.wavesForStage = function (stage) {
    if (SG.state && SG.state.endless) return 9999;
    return Math.min(12, 4 + Math.ceil(stage / 2));
  };
  SG.effStage = function () {
    var s = SG.state;
    return s.endless ? s.stage + Math.floor(s.wave * 0.6) : s.stage;
  };
  SG.diffMul = function () {
    var d = SG.diffById(SG.state.difficulty);
    return { hp: d.hp, atk: d.atk, reward: d.reward, color: d.color, name: d.name };
  };

  /* ---------------- 日期工具 ---------------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  SG.todayKey = function () {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };
  SG.dayIndex = function () {
    var d = new Date();
    return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
  };

  function newState() {
    return {
      home: true, screen: '',
      coins: 200, gems: 0,
      stage: 1, wave: 0, kills: 0, merges: 0, spins: 0, wavesDone: 0, sells: 0, deploys: 0,
      maxUnlocked: 0, maxLevel: 0, bestCombo: 0,
      baseHP: 1200, maxBaseHP: 1200,
      difficulty: 'normal', endless: false, unlockedDiffs: { normal: 1 },
      grid: [null, null, null, null, null, null, null, null, null],
      battle: [null, null, null],
      enemies: [], projectiles: [], particles: [], floats: [],
      genes: {}, unlocked: {}, unlockedGoblins: {}, achievements: {}, stars: {},
      buffs: [], buffTotals: { atk: 0, spd: 0, crit: 0, maxHp: 0, regen: 0, slow: 0, burn: 0, poison: 0, light: 0, shock: 0, pierce: 0, luck: 0 },
      buffText: '',
      slot: { reels: [-1, -1, -1], spinning: false, t: 0, cd: 0, pulls: 0, result: null, resultT: 0 },
      settings: { music: true, sfx: true },
      style: 'cozy', stylePicked: false, speed: 1,
      unlockedStyles: { cozy: 1, pixel: 1, voxel: 1 },
      styleSeen: { cozy: 1 },
      mail: { read: {}, claimed: {}, lastDaily: 0 },
      redeemed: {},
      waveActive: false, spawnQueue: [], spawnTimer: 0, waveClearT: 0,
      nextWavePending: false, stageClearPending: false, stageClear: null,
      paused: false, gameOver: false,
      toast: null, toastT: 0, banner: null, bannerT: 0,
      selected: -1, drag: null, leverDrag: null,
      shake: 0, flash: 0, audioReady: false,
      combo: 0, comboT: 0, comboMax: 0,
      damageTaken: 0, waveStartT: 0, stageStartTime: 0, runKills: 0, runCoins: 0,
      daily: { last: '', streak: 0, claimed: false },
      quests: { day: '', list: [], done: {}, claimed: {} },
      dayStats: { dayKills: 0, dayMerges: 0, dayStages: 0, daySpins: 0, dayDeploys: 0, dayUnlocks: 0 },
      lastSave: Date.now(), offline: null,
      endlessBest: 0, totalStages: 0
    };
  }

  SG.state = newState();

  SG.init = function () {
    var s = SG.platform.storage.get(C.SAVE_KEY, null);
    var fresh = newState();
    if (s && s.grid && s.genes) {
      Object.keys(fresh).forEach(function (k) { if (s[k] !== undefined) fresh[k] = s[k]; });
    }
    fresh.enemies = []; fresh.projectiles = []; fresh.particles = []; fresh.floats = [];
    fresh.buffs = []; fresh.waveActive = false; fresh.spawnQueue = [];
    fresh.toast = null; fresh.screen = ''; fresh.paused = false; fresh.gameOver = false;
    fresh.stageClear = null; fresh.nextWavePending = false; fresh.stageClearPending = false;
    fresh.home = true;
    fresh.slot = Object.assign({ reels: [-1, -1, -1], spinning: false, t: 0, cd: 0, pulls: 0, result: null, resultT: 0 }, s && s.slot ? s.slot : {});
    fresh.slot.spinning = false; fresh.slot.reels = [-1, -1, -1]; fresh.slot.resultT = 0;
    fresh.settings = Object.assign({ music: true, sfx: true }, fresh.settings || {});
    fresh.buffs = [];
    SG.state = fresh;
    SG.state.offline = SG.computeOffline(s);
    SG.updateMaxHP();
    SG.updateBuffTotals();
    if (SG.state.baseHP <= 0) SG.state.baseHP = SG.state.maxBaseHP;
    SG.initDaily();
    SG.checkAchievements();
  };

  /* 离线收益 */
  SG.computeOffline = function (saved) {
    if (!saved || !saved.lastSave) return null;
    var mins = (Date.now() - saved.lastSave) / 60000;
    if (mins < 1.5) return null;
    mins = Math.min(mins, 8 * 60);
    var rate = 8 + (saved.stage || 1) * 5;
    var coins = Math.round(rate * mins * (saved.endless ? 1.3 : 1));
    return { minutes: Math.round(mins), coins: coins };
  };

  SG.save = function () {
    var s = SG.state, out = {};
    ['coins', 'gems', 'stage', 'wave', 'kills', 'merges', 'spins', 'wavesDone', 'sells', 'deploys',
      'maxUnlocked', 'maxLevel', 'bestCombo', 'baseHP', 'maxBaseHP', 'grid', 'battle',
      'genes', 'unlocked', 'unlockedGoblins', 'achievements', 'stars',
      'slot', 'settings', 'style', 'stylePicked', 'speed', 'difficulty', 'unlockedDiffs', 'unlockedStyles', 'styleSeen', 'mail', 'redeemed',
      'daily', 'quests', 'dayStats', 'endlessBest', 'totalStages'].forEach(function (k) { out[k] = s[k]; });
    out.lastSave = Date.now();
    out.endless = false;
    SG.platform.storage.set(C.SAVE_KEY, out);
  };

  /* ---------------- 提示 ---------------- */
  SG.toast = function (msg, color) {
    SG.state.toast = { msg: msg, color: color || '#fff' };
    SG.state.toastT = 2.2;
  };
  SG.banner = function (title, sub, color) {
    SG.state.banner = { title: title, sub: sub || '', color: color || '#E3B85E' };
    SG.state.bannerT = 2.4;
  };
  SG.float = function (x, y, text, color, size) {
    SG.state.floats.push({ x: x, y: y, text: text, color: color || '#fff', size: size || 19, life: 1.0, max: 1.0 });
  };
  SG.burst = function (x, y, color, n, power) {
    n = n || 12;
    var s = SG.state;
    if (s.particles.length > 260) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = (40 + Math.random() * 150) * (power || 1);
      s.particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0.45 + Math.random() * 0.5, max: 0.95, color: color, r: 3 + Math.random() * 4
      });
    }
  };

  /* ---------------- 难度 / 开局 ---------------- */
  /* 招募等级 = 历史最高等级 - 5（永远追不上最强的那只，逼你继续合成） */
  SG.startLevel = function () {
    var s = SG.state;
    return Math.max(1, (s.maxLevel || 1) - 5);
  };
  /* 招募价随招募等级指数微涨，再随最高等级小幅上扬，避免金币溢出 */
  SG.buyCost = function () {
    var s = SG.state;
    var lv = SG.startLevel();
    var lvlMul = Math.pow(1.12, lv - 1);
    var prog = 1 + Math.max(0, (s.maxLevel || 1) - 1) * 0.045;
    return Math.max(4, Math.round(10 * lvlMul * prog));
  };

  SG.canPlayDiff = function (id) {
    var d = SG.diffById(id);
    return (SG.state.totalStages || 0) >= d.unlockStage;
  };

  SG.startRun = function (diffId, endless, fromHome) {
    var s = SG.state;
    if (!SG.canPlayDiff(diffId)) {
      var d = SG.diffById(diffId);
      SG.toast('通过 ' + d.unlockStage + ' 关后解锁「' + d.name + '」', '#e08a7a');
      return false;
    }
    s.home = false;
    s.screen = '';
    s.difficulty = diffId;
    s.endless = !!endless;
    s.gameOver = false; s.paused = false; s.stageClear = null;
    s.enemies = []; s.projectiles = []; s.floats = []; s.particles = [];
    s.buffs = []; SG.updateBuffTotals();
    s.battle = [null, null, null];
    s.wave = 0; s.combo = 0; s.comboT = 0; s.damageTaken = 0;
    s.runKills = 0; s.runCoins = 0;
    s.baseHP = s.maxBaseHP;
    s.stageStartTime = performance.now();
    if (fromHome) { s.waveActive = false; s.spawnQueue = []; }
    SG.startWave();
    SG.save();
    SG.banner(endless ? '无尽挑战' : '第 ' + s.stage + ' 关', SG.diffMul().name + ' 难度 · 加油！', SG.diffMul().color);
    return true;
  };

  SG.backHome = function () {
    var s = SG.state;
    s.screen = ''; s.paused = false; s.gameOver = false; s.stageClear = null;
    s.enemies = []; s.projectiles = []; s.spawnQueue = []; s.waveActive = false;
    s.floats = []; s.particles = []; s.screenFx = [];
    s.banner = null; s.bannerT = 0; s.toast = null; s.toastT = 0;
    s.combo = 0; s.comboT = 0; s.boss = null;
    s.buffs = []; SG.updateBuffTotals();
    s.home = true;
    SG.save();
  };

  SG.updateMaxHP = function () {
    var s = SG.state;
    var newMax = Math.round(1200 * (1 + (s.genes.hp || 0) * 0.12));
    if (newMax > s.maxBaseHP) s.baseHP += newMax - s.maxBaseHP;
    s.maxBaseHP = newMax;
    if (s.baseHP > s.maxBaseHP) s.baseHP = s.maxBaseHP;
  };

  SG.unlockHero = function (lv) {
    lv = Math.max(1, Math.min(100, lv || 1));
    var s = SG.state;
    if (lv > s.maxUnlocked) s.maxUnlocked = lv;
    if (s.maxLevel < lv) s.maxLevel = lv;
    if (!s.unlocked[lv]) {
      s.unlocked[lv] = true;
      var info = SG.slimeInfo(lv);
      var gemGain = (lv % 5 === 0) ? 1 : 0;          // 每 5 级才给 1 钻，钻石变成稀缺资源
      s.gems += gemGain;
      s.dayStats.dayUnlocks = (s.dayStats.dayUnlocks || 0) + 1;
      SG.banner('图鉴解锁！', 'Lv.' + lv + ' ' + info.name + (gemGain ? ' · 钻石 +1' : ''), info.c2);
      SG.burst(380, 300, info.c2, 24, 1.3);
      SG.platform.vibrate();
      SG.checkAchievements();
    }
  };

  SG.achStats = function () {
    var s = SG.state;
    var geneMax = 0;
    Object.keys(s.genes || {}).forEach(function (k) { geneMax = Math.max(geneMax, s.genes[k] || 0); });
    return {
      merges: s.merges || 0, maxLevel: s.maxLevel || 0, stage: s.stage || 1,
      kills: s.kills || 0, spins: s.spins || 0, geneLv: geneMax,
      gallery: Object.keys(s.unlocked || {}).length,
      goblins: Object.keys(s.unlockedGoblins || {}).length,
      coins: s.coins || 0, waves: s.wavesDone || 0,
      bestCombo: s.bestCombo || 0, endlessWaves: s.endlessBest || 0,
      dailyStreak: (s.daily && s.daily.streak) || 0
    };
  };
  SG.achProgress = function (a) {
    var st = SG.achStats();
    if (a.flag) {
      var f = SG.state.achievements[a.id];
      return { cur: f && f.done ? 1 : 0, goal: 1 };
    }
    return { cur: Math.min(a.goal, st[a.stat] || 0), goal: a.goal };
  };
  SG.checkAchievements = function () {
    var s = SG.state, st = SG.achStats();
    SG.ACHIEVEMENTS.forEach(function (a) {
      if (a.flag) {
        if (a.id === 'slot10' && s.achievements.slot10 && s.achievements.slot10.done) return;
        return;
      }
      if ((st[a.stat] || 0) >= a.goal) {
        if (!s.achievements[a.id]) {
          s.achievements[a.id] = { done: true, claimed: false };
          if (!a.flag) SG.toast('成就达成：' + a.name, '#E3B85E');
        }
      }
    });
  };
  SG.flagAchievement = function (id) {
    var s = SG.state;
    if (!s.achievements[id]) {
      s.achievements[id] = { done: true, claimed: false };
      var a = SG.ACHIEVEMENTS.filter(function (x) { return x.id === id; })[0];
      if (a) SG.toast('成就达成：' + a.name, '#E3B85E');
    }
  };

  SG.claimAchievement = function (id) {
    var s = SG.state, a = SG.ACHIEVEMENTS.filter(function (x) { return x.id === id; })[0];
    var rec = s.achievements[id];
    if (!a || !rec || !rec.done || rec.claimed) return false;
    var gemGive = Math.max(1, Math.round(a.gem * 0.5));
    rec.claimed = true; s.gems += gemGive;
    SG.toast('领取 ' + gemGive + ' 钻石！', '#84B6D6');
    if (SG.audio) SG.audio.play('gem');
    SG.burst(640, 360, '#84B6D6', 16, 1.1);
    SG.save();
    return true;
  };
  SG.claimAllAchievements = function () {
    var n = 0;
    SG.ACHIEVEMENTS.forEach(function (a) { if (SG.claimAchievement(a.id)) n++; });
    if (!n) SG.toast('暂时没有可领取的钻石', '#E3B85E');
    else SG.toast('一键领取 ' + n + ' 个成就！', '#7CBF79');
    return n;
  };

  /* ---------------- 招募 / 合成 / 出售 ---------------- */
  SG.buySlime = function (free, forceLevel) {
    var s = SG.state, cost = SG.buyCost();
    if (!free && s.coins < cost) { SG.toast('金币不够啦，先打赢几波吧', '#D97A6A'); return false; }
    var slot = s.grid.indexOf(null);
    if (slot < 0) { SG.toast('合成区满啦，先合成或卖掉一只', '#D97A6A'); return false; }
    if (!free) s.coins -= cost;
    var lv = forceLevel || SG.startLevel();
    s.grid[slot] = { level: lv };
    var g = SG.LAYOUT.grid;
    SG.burst(g.x + (slot % 3) * (g.cell + g.gap) + g.cell / 2, g.y + Math.floor(slot / 3) * (g.cell + g.gap) + g.cell / 2, '#FFE08A', 8);
    SG.unlockHero(lv);
    if (SG.audio) SG.audio.play('buy');
    SG.save();
    return true;
  };

  SG.mergePair = function (i, j) {
    var s = SG.state;
    if (i === j || i < 0 || j < 0 || !s.grid[i] || !s.grid[j]) return false;
    if (s.grid[i].level !== s.grid[j].level) { SG.toast('相同等级才能合成哦', '#D97A6A'); return false; }
    var lv = s.grid[i].level + 1;
    // 幸运合成：小概率连升两级（幸运基因可提高几率）
    var lucky = Math.random() < (0.12 + (s.genes.luck || 0) * 0.012) && lv < 100;
    if (lucky) lv += 1;
    s.grid[i] = { level: lv }; s.grid[j] = null;
    s.merges++; s.dayStats.dayMerges = (s.dayStats.dayMerges || 0) + 1;
    s.coins += Math.round(lv * 2);
    var g = SG.LAYOUT.grid;
    var x = g.x + (i % 3) * (g.cell + g.gap) + g.cell / 2, y = g.y + Math.floor(i / 3) * (g.cell + g.gap) + g.cell / 2;
    SG.burst(x, y, SG.slimeInfo(lv).c2, lucky ? 34 : 20, lucky ? 1.7 : 1.2);
    if (lucky) {
      s.flash = Math.max(s.flash || 0, .28);
      SG.float(x, y - 46, '幸运合成 +2 级！', '#F2C14E', 15);
    }
    SG.float(x, y - 26, 'Lv.' + lv, '#fff', 18);
    SG.unlockHero(lv);
    if (SG.audio) SG.audio.play('merge');
    SG.platform.vibrate();
    SG.checkAchievements(); SG.save();
    return true;
  };

  SG.autoMerge = function () {
    var s = SG.state, merged = 0, guard = 0;
    while (guard++ < 40) {
      var found = null;
      for (var i = 0; i < 9 && !found; i++) {
        if (!s.grid[i]) continue;
        for (var j = i + 1; j < 9; j++) if (s.grid[j] && s.grid[j].level === s.grid[i].level) { found = [i, j]; break; }
      }
      if (!found) break;
      SG.mergePair(found[0], found[1]); merged++;
    }
    if (!merged) SG.toast('没有可以合成的史莱姆了', '#E3B85E');
    else SG.toast('一键合成 ×' + merged + '！', '#7CBF79');
    return merged;
  };
  SG.gridFull = function () { return SG.state.grid.every(function (c) { return !!c; }); };

  SG.sellSlime = function (i) {
    var s = SG.state;
    if (i < 0 || !s.grid[i]) return false;
    var lv = s.grid[i].level;
    var gain = SG.SLIME_SELL(lv) * (1 + (s.genes.coin || 0) * 0.15);
    gain = Math.round(gain);
    s.grid[i] = null;
    s.coins += gain;
    s.sells = (s.sells || 0) + 1;
    var g = SG.LAYOUT.grid;
    var x = g.x + (i % 3) * (g.cell + g.gap) + g.cell / 2, y = g.y + Math.floor(i / 3) * (g.cell + g.gap) + g.cell / 2;
    SG.float(x, y - 20, '+' + SG.FMT(gain), '#E3B85E', 18);
    SG.burst(x, y, '#E3B85E', 10);
    SG.flagAchievement('sell');
    if (SG.audio) SG.audio.play('buy');
    SG.checkAchievements(); SG.save();
    return gain;
  };

  SG.deploy = function (i, lane) {
    var s = SG.state;
    if (i < 0 || !s.grid[i] || lane < 0 || lane > 2) return false;
    if (s.battle[lane]) { SG.toast('这一路已经有史莱姆守着啦', '#D97A6A'); return false; }
    var lv = s.grid[i].level;
    s.battle[lane] = {
      level: lv, hp: SG.SLIME_HP(lv), maxHp: SG.SLIME_HP(lv),
      hpShow: 1, cd: 0.25, anim: 0, hurt: 0, lane: lane, stun: 0
    };
    s.grid[i] = null;
    s.deploys = (s.deploys || 0) + 1;
    s.dayStats.dayDeploys = (s.dayStats.dayDeploys || 0) + 1;
    SG.float(SG.LAYOUT.slimeX, SG.LAYOUT.laneTop[lane] + 8, 'Lv.' + lv + ' 出战！', '#FFE08A', 19);
    SG.burst(SG.LAYOUT.slimeX, SG.LAYOUT.laneTop[lane] + 70, SG.slimeInfo(lv).c2, 14);
    if (SG.audio) SG.audio.play('deploy');
    s.selected = -1; SG.save();
    return true;
  };

  SG.recall = function (lane) {
    var s = SG.state, b = s.battle[lane];
    if (!b) return false;
    var slot = s.grid.indexOf(null);
    if (slot < 0) { SG.toast('合成区满了，没法收回！', '#D97A6A'); return false; }
    s.grid[slot] = { level: b.level };
    s.battle[lane] = null;
    SG.flagAchievement('recall');
    var g = SG.LAYOUT.grid;
    SG.burst(g.x + (slot % 3) * (g.cell + g.gap) + g.cell / 2, g.y + Math.floor(slot / 3) * (g.cell + g.gap) + g.cell / 2, '#B098D8', 12);
    if (SG.audio) SG.audio.play('recall');
    SG.save();
    return true;
  };

  /* ---------------- 波次 ---------------- */
  SG.startWave = function () {
    var s = SG.state;
    if (s.gameOver) return;
    s.wave++;
    s.waveActive = true; s.waveClearT = 0; s.spawnQueue = [];
    var eff = SG.effStage();
    var isBossWave = s.wave % 5 === 0;
    var isGoldWave = !isBossWave && s.wave % 7 === 0;
    var count = Math.min(64, Math.round(5 + eff * 1.5 + s.wave * 1.5));
    if (isGoldWave) count = Math.max(6, Math.round(count * .7));
    var avail = SG.GOBLINS.filter(function (g) { return g.unlock <= eff || (s.endless && g.unlock <= s.stage + 10); });
    if (!avail.length) avail = [SG.GOBLINS[0]];
    s.waveKind = isBossWave ? 'boss' : (isGoldWave ? 'gold' : 'normal');
    for (var i = 0; i < count; i++) {
      var gi;
      if (i < 3) gi = 0;
      else if (i === count - 1 && avail.length > 1) gi = avail.length - 1;
      else gi = Math.min(avail.length - 1, Math.floor(Math.pow(Math.random(), 1.7) * avail.length));
      s.spawnQueue.push({ type: avail[gi], lane: Math.floor(Math.random() * 3), style: s.wave, gold: isGoldWave });
    }
    if (isBossWave) {
      var bossType = avail[avail.length - 1];
      s.spawnQueue.push({ type: bossType, lane: 1, style: s.wave, boss: true });
    }
    s.spawnTimer = 0.9;
    var total = SG.wavesForStage(s.stage);
    if (isBossWave) {
      SG.banner('BOSS 波 · 第 ' + s.wave + ' 波', '巨型哥布林出没，击破得钻石！', '#D9534F');
      s.flash = Math.max(s.flash || 0, .35);
    } else if (isGoldWave) {
      SG.banner('黄金潮 · 第 ' + s.wave + ' 波', '脆皮小金怪 · 金币翻倍', '#E3B85E');
    } else {
      SG.banner(s.endless ? '无尽 · 第 ' + s.wave + ' 波' : '第 ' + s.stage + ' 关 · 第 ' + s.wave + '/' + total + ' 波',
        s.endless ? '越来越强的哥布林来了' : '哥布林来啦！', SG.diffMul().color);
    }
    s.waveStartT = performance.now();
    SG.save();
  };

  SG.spawnEnemy = function (item) {
    var s = SG.state, t = item.type, eff = SG.effStage(), dm = SG.diffMul();
    var hp = SG.ENEMY_HP(eff, t.hp, dm.hp, s.wave) * (s.endless ? 1 + s.wave * 0.045 : 1);
    var isBoss = !!item.boss, isGold = !!item.gold;
    if (isBoss) hp = Math.round(hp * 7.5);
    if (isGold) hp = Math.round(hp * 0.45);
    var e = {
      type: t, lane: item.lane, style: item.style || 0,
      boss: isBoss, gold: isGold,
      x: SG.LAYOUT.spawnX + Math.random() * 24,
      hp: hp, maxHp: hp, hpShow: 1,
      def: SG.ENEMY_DEF(eff, t.def, dm.hp),
      atk: Math.round(t.atk * (1 + eff * 0.34) * dm.atk),
      spd: t.spd * (1 + eff * 0.020) * (isBoss ? 0.72 : (isGold ? 1.55 : 1)),
      atkCd: Math.random() * 0.5, slow: 0, burn: 0, poison: 0,
      hurt: 0, walk: Math.random() * 6, hitFlash: 0, fx: []
    };
    s.enemies.push(e);
    if (isBoss) { s.boss = e; s.bossMax = e.maxHp; }
    if (!s.unlockedGoblins[t.id]) {
      s.unlockedGoblins[t.id] = true;
      SG.toast('新哥布林图鉴：' + t.name, '#B098D8');
      SG.checkAchievements(); SG.save();
    }
  };

  /* ---------------- Buff ---------------- */
  SG.applyGlobalBuff = function (id, power, time) {
    var s = SG.state;
    s.buffs.push({ id: id, power: power, time: time });
    if (s.buffs.length > 20) s.buffs.shift();
    SG.updateBuffTotals();
    var same = s.buffs.filter(function (b) { return b.id === id; }).length;
    if (same > 0 && same % 3 === 0) SG.resonate(id, same / 3, power);
  };

  /* 元素共鸣：同一种 Buff 叠到 3 / 6 / 9 层时触发一次全场爆发 */
  SG.resonate = function (id, tier, power) {
    var s = SG.state;
    var b = SG.buffById(id);
    var mul = (tier || 1) * (power || 1);
    s.flash = Math.max(s.flash || 0, .4);
    s.shake = Math.max(s.shake || 0, 5);
    SG.banner('元素共鸣 · ' + b.name, '第 ' + (tier * 3) + ' 层叠满 · 全场' + b.fx, b.color);
    s.enemies.forEach(function (e) {
      if (e.hp <= 0) return;
      if (id === 'fire') { e.hp -= 60 * mul; e.burn = Math.max(e.burn, 3 * mul); }
      else if (id === 'ice') { e.slow = Math.max(e.slow, 3 * mul); e.hp -= 20 * mul; }
      else if (id === 'poison') { e.poison = Math.max(e.poison, 4 * mul); e.hp -= 18 * mul; }
      else if (id === 'shock') { e.hp -= 45 * mul; e.hurt = .22; }
      else if (id === 'light') { e.hp -= 35 * mul; e.hitFlash = .2; }
      else if (id === 'hp') { e.slow = Math.max(e.slow, 1.2 * mul); }
      SG.burst(e.x, SG.LAYOUT.laneTop[e.lane] + 60, b.color, 8, 1.1);
      if (e.hp <= 0) killEnemy(e);
    });
    if (id === 'hp' || id === 'light') {
      s.baseHP = Math.min(s.maxBaseHP, s.baseHP + s.maxBaseHP * 0.08 * mul);
    }
    if (SG.audio) SG.audio.play('buff');
  };

  SG.updateBuffTotals = function () {
    var s = SG.state;
    var t = { atk: 0, spd: 0, crit: 0, maxHp: 0, heal: 0, slow: 0, burn: 0, poison: 0, light: 0, shock: 0, pierce: 0, regen: 0, luck: 0, elem: 0 };
    (s.buffs || []).forEach(function (b) {
      var p = b.power;
      switch (b.id) {
        case 'hp': t.maxHp += 0.5 * p; t.regen += 8 * p; break;
        case 'fire': t.atk += 0.8 * p; t.burn = Math.max(t.burn, p); break;
        case 'ice': t.slow = Math.max(t.slow, 0.6 * p); break;
        case 'poison': t.poison = Math.max(t.poison, p); break;
        case 'light': t.light = Math.max(t.light, p); t.pierce += 0.35 * p; t.regen += 4 * p; break;
        case 'shock': t.shock = Math.max(t.shock, p); t.crit += 0.25 * p; t.spd += 0.2 * p; break;
      }
    });
    s.buffTotals = t;
    var parts = [];
    if (t.atk) parts.push('攻击 +' + Math.round(t.atk * 100) + '%');
    if (t.spd) parts.push('攻速 +' + Math.round(t.spd * 100) + '%');
    if (t.crit) parts.push('暴击 +' + Math.round(t.crit * 100) + '%');
    if (t.maxHp) parts.push('生命 +' + Math.round(t.maxHp * 100) + '%');
    if (t.slow) parts.push('减速 ' + Math.round(t.slow * 100) + '%');
    if (t.burn) parts.push('灼烧');
    if (t.poison) parts.push('中毒');
    if (t.light) parts.push('圣光');
    if (t.shock) parts.push('连锁闪电');
    s.buffText = parts.length ? parts.join(' · ') : '暂无生效 Buff';
  };

  SG.slotCost = function () { return C.SLOT_COST_BASE + SG.state.slot.pulls * C.SLOT_COST_STEP; };

  SG.spinBuff = function (free) {
    var s = SG.state, slot = s.slot;
    if (slot.spinning) return false;
    if (!free && slot.cd > 0) { SG.toast('老虎机冷却中：' + Math.ceil(slot.cd) + ' 秒', '#D97A6A'); return false; }
    var cost = SG.slotCost();
    if (!free && s.coins < cost) { SG.toast('金币不足，需要 ' + cost + ' 金币', '#D97A6A'); return false; }
    if (!free) { s.coins -= cost; slot.pulls++; slot.cd = C.SLOT_CD; }
    slot.spinning = true; slot.t = 0; slot.result = null; slot.resultT = 0;
    s.spins++;
    s.dayStats.daySpins = (s.dayStats.daySpins || 0) + 1;
    if (SG.audio) SG.audio.play('spin');
    SG.platform.vibrate();
    return true;
  };

  SG.resolveSlot = function () {
    var s = SG.state, slot = s.slot;
    var luck = 0.06 + (s.genes.luck || 0) * 0.05;
    var r0 = Math.floor(Math.random() * 6);
    var r1 = Math.random() < luck ? r0 : Math.floor(Math.random() * 6);
    var r2 = Math.random() < luck ? r0 : Math.floor(Math.random() * 6);
    slot.reels = [r0, r1, r2]; slot.spinning = false;
    var power, label, desc, color, time;
    if (r0 === r1 && r1 === r2) {
      power = 1.0; time = 30; label = '三连共鸣！'; color = '#F2C14E';
      desc = SG.BUFFS[r0].name + '之力 · 极';
      SG.flagAchievement('slot10');
      SG.banner('三连共鸣！', desc + ' 强力叠加', '#F2C14E');
      s.flash = 0.5; s.shake = 10;
      SG.burst(400, 630, SG.BUFFS[r0].color, 40, 1.8);
    } else if (r0 === r1 || r1 === r2 || r0 === r2) {
      power = 0.6; time = 20; label = '双连激活'; color = '#B098D8';
      var idx = r0 === r1 ? r0 : (r1 === r2 ? r1 : r0);
      desc = SG.BUFFS[idx].name + '之力';
      SG.banner(label, desc, '#B098D8');
      SG.burst(400, 630, SG.BUFFS[idx].color, 22, 1.1);
    } else {
      power = 0.25; time = 12; label = '元素乱流'; color = '#84B6D6';
      desc = '全元素小幅叠加';
      SG.toast(label + '：' + desc, '#84B6D6');
      SG.burst(400, 630, '#84B6D6', 10);
    }
    var ids = [];
    slot.reels.forEach(function (r) { if (ids.indexOf(SG.BUFFS[r].id) < 0) ids.push(SG.BUFFS[r].id); });
    ids.forEach(function (id) { SG.applyGlobalBuff(id, power, time); });
    slot.result = { label: label, desc: desc, color: color };
    slot.resultT = 3;
    if (SG.audio) SG.audio.play('buff');
    SG.checkAchievements(); SG.save();
  };

  function addEnemyFx(e, id, time) {
    if (!e.fx) e.fx = [];
    var hit = null;
    for (var i = 0; i < e.fx.length; i++) if (e.fx[i].id === id) { hit = e.fx[i]; break; }
    if (hit) { hit.time = Math.max(hit.time, time); hit.stack = Math.min(9, (hit.stack || 1) + 1); hit.pop = 1; }
    else {
      e.fx.push({ id: id, time: time, max: time, stack: 1, pop: 1 });
      if (e.fx.length > 4) e.fx.shift();
    }
  }
  SG.addEnemyFx = addEnemyFx;

  function randomElementTrigger(target, lane, elem, power) {
    var s = SG.state;
    var b = SG.buffById(elem);
    var x = target ? target.x : SG.LAYOUT.slimeX, y = SG.LAYOUT.laneTop[lane] + 40;
    SG.state.floats.push({ x: x, y: y, orb: b, life: 1.1, max: 1.1 });
    SG.burst(x, y + 20, b.color, 7, 0.7);
    if (target) {
      var dur = elem === 'fire' ? 2.5 : (elem === 'ice' ? 2 : (elem === 'poison' ? 3 : (elem === 'shock' ? 1.4 : 2)));
      addEnemyFx(target, elem, dur * power + 1);
    }
    if (elem === 'hp') {
      var sl = s.battle[lane]; if (sl) sl.hp = Math.min(sl.maxHp, sl.hp + 12 * power);
    } else if (elem === 'light') {
      var sl2 = s.battle[lane]; if (sl2) sl2.hp = Math.min(sl2.maxHp, sl2.hp + 20 * power);
      if (target) target.hp -= 10 * power;
    } else if (elem === 'fire' && target) target.burn = Math.max(target.burn, 2.5 * power);
    else if (elem === 'ice' && target) target.slow = Math.max(target.slow, 2 * power);
    else if (elem === 'poison' && target) target.poison = Math.max(target.poison, 3 * power);
    else if (elem === 'shock' && target) {
      target.hp -= 16 * power;
      s.enemies.filter(function (o) { return o !== target && o.lane === lane && o.hp > 0 && Math.abs(o.x - target.x) < 150; })
        .slice(0, 2).forEach(function (o) { o.hp -= 10 * power; o.hurt = 0.2; addEnemyFx(o, 'shock', 1.2); });
    }
  }

  function hitEnemy(e, dmg, lane, crit) {
    var s = SG.state, t = s.buffTotals;
    var pierce = 1 - Math.min(0.85, t.pierce || 0);
    var real = Math.max(1, Math.round(dmg - e.def * pierce));
    e.hp -= real; e.hurt = 0.16; e.hitFlash = 0.14;
    e.hpShow += ((Math.max(0, e.hp) / e.maxHp) - e.hpShow) * 0.25;
    SG.float(e.x, SG.LAYOUT.laneTop[e.lane] + 10, (crit ? '暴击 ' : '') + SG.FMT(real), crit ? '#F2C14E' : '#fff', crit ? 21 : 16);
    SG.burst(e.x, SG.LAYOUT.laneTop[e.lane] + 68, crit ? '#F2C14E' : '#FFF3C4', crit ? 8 : 4);
    if (t.burn) { e.burn = Math.max(e.burn, 2 + t.burn * 2); addEnemyFx(e, 'fire', e.burn); }
    if (t.slow) { e.slow = Math.max(e.slow, 1.6 + t.slow * 3); addEnemyFx(e, 'ice', e.slow); }
    if (t.poison) { e.poison = Math.max(e.poison, 3 + t.poison * 3); addEnemyFx(e, 'poison', e.poison); }
    if (t.shock) {
      addEnemyFx(e, 'shock', 1.4);
      s.enemies.filter(function (o) { return o !== e && o.lane === e.lane && o.hp > 0 && Math.abs(o.x - e.x) < 150; })
        .slice(0, 2).forEach(function (o) { o.hp -= Math.round(real * 0.4 * t.shock); o.hurt = 0.2; });
    }
    var chance = 0.14 + (s.genes.luck || 0) * 0.05 + (t.luck || 0);
    if (Math.random() < chance) {
      var elem = SG.BUFFS[Math.floor(Math.random() * SG.BUFFS.length)].id;
      var power = 0.6 * (1 + (s.genes.elem || 0) * 0.12);
      randomElementTrigger(e, e.lane, elem, power);
      if (SG.audio) SG.audio.play('buff');
    }
    if (e.hp <= 0) killEnemy(e);
  }

  function killEnemy(e) {
    var s = SG.state;
    if (e.dead) return; e.dead = true;
    s.kills++; s.runKills++;
    s.dayStats.dayKills = (s.dayStats.dayKills || 0) + 1;
    // 连击
    s.combo = s.comboT > 0 ? s.combo + 1 : 1;
    s.comboT = 3.0;
    if (s.combo > s.bestCombo) s.bestCombo = s.combo;
    if (s.combo > s.comboMax) s.comboMax = s.combo;
    var comboMul = 1 + Math.min(1, s.combo * 0.02);
    var gain = Math.round(e.type.reward * (1 + SG.effStage() * 0.16) * (1 + (s.genes.coin || 0) * 0.15) * SG.diffMul().reward * comboMul * (e.boss ? 14 : (e.gold ? 2.6 : 1)));
    s.coins += gain; s.runCoins += gain;
    SG.burst(e.x, SG.LAYOUT.laneTop[e.lane] + 68, e.type.skin[0], 14, 1.1);
    SG.float(e.x, SG.LAYOUT.laneTop[e.lane] + 2, '+' + gain + (comboMul > 1.05 ? ' ×' + comboMul.toFixed(1) : ''), '#F2C14E', 15);
    if (s.combo > 0 && s.combo % 10 === 0) {
      SG.float(SG.LAYOUT.slimeX + 40, SG.LAYOUT.laneTop[e.lane] + 130, s.combo + ' COMBO!', '#FF9A5C', 22);
      s.shake = Math.max(s.shake, 2);
    }
    if (e.boss) {
      SG.flagAchievement('boss1');
      SG.banner('BOSS 击破！', e.type.name + ' 倒下了 · 钻石 +3', '#F2C14E');
      s.flash = 0.45; s.shake = 9;
      s.gems += 3; s.coins += 150;
      s.boss = null;
      SG.burst(e.x, SG.LAYOUT.laneTop[e.lane] + 60, '#F2C14E', 26, 1.6);
    } else if (e.type.rarity === 3) {
      SG.banner('精英击败！', e.type.name + ' 倒下了', '#F2C14E');
      s.flash = 0.3; s.shake = 5;
      s.coins += 60; s.gems += 1;
    }
    if (SG.audio) SG.audio.play('kill');
    SG.checkAchievements();
  }

  /* ---------------- 主循环 ---------------- */
  SG.update = function (dt) {
    var s = SG.state;
    if (s.home || s.gameOver || s.paused || s.screen || s.stageClear || SG.ui.demoAd || SG.ui.stylePick) {
      SG.updateFx(dt);
      return;
    }
    dt = Math.min(dt, 0.05);
    var t = s.buffTotals;
    if (s.toastT > 0) s.toastT -= dt;
    if (s.bannerT > 0) s.bannerT -= dt;
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 26);
    if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 1.5);
    if (s.comboT > 0) { s.comboT -= dt; if (s.comboT <= 0) s.combo = 0; }
    if (s.slot.cd > 0) s.slot.cd = Math.max(0, s.slot.cd - dt);
    if (s.slot.spinning) {
      s.slot.t += dt;
      s.slot.reels = s.slot.reels.map(function () { return Math.floor(Math.random() * 6); });
      if (s.slot.t > 1.4) SG.resolveSlot();
    }
    if (s.slot.resultT > 0) s.slot.resultT -= dt;

    if (s.buffs.length) {
      s.buffs.forEach(function (b) { b.time -= dt; });
      s.buffs = s.buffs.filter(function (b) { return b.time > 0; });
      SG.updateBuffTotals();
    }
    if (t.regen) s.baseHP = Math.min(s.maxBaseHP, s.baseHP + (t.regen + (s.genes.regen || 0) * 3) * dt);

    if (s.waveActive && s.spawnQueue.length) {
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        SG.spawnEnemy(s.spawnQueue.shift());
        s.spawnTimer = Math.max(0.34, 1.35 - SG.effStage() * 0.02) * (0.7 + Math.random() * 0.6);
      }
    }

    var geneCrit = 0.05 + (s.genes.crit || 0) * 0.04 + (t.crit || 0);
    var spdMul = 1 + (s.genes.spd || 0) * 0.06 + (t.spd || 0);
    s.battle.forEach(function (b, lane) {
      if (!b) return;
      b.anim += dt; b.hurt = Math.max(0, b.hurt - dt);
      b.stun = Math.max(0, b.stun - dt);
      b.hpShow += ((b.hp / b.maxHp) - b.hpShow) * Math.min(1, dt * 5);
      b.hp = Math.min(b.maxHp, b.hp + (0.5 + b.level * 0.06) * dt);
      if (b.stun > 0) return;
      b.cd -= dt;
      if (b.cd <= 0) {
        var target = null, bd = 1e9;
        s.enemies.forEach(function (e) {
          if (e.lane !== lane || e.hp <= 0 || e.dead) return;
          var d = e.x - (SG.LAYOUT.slimeX + 30);
          if (d > -20 && d < bd) { bd = d; target = e; }
        });
        if (target) {
          var baseDmg = SG.SLIME_ATK(b.level) * (1 + (t.atk || 0));
          var crit = Math.random() < geneCrit;
          if (crit) baseDmg *= 1.8;
          s.projectiles.push({
            x: SG.LAYOUT.slimeX + 34, y: SG.LAYOUT.laneTop[lane] + 62,
            target: target, dmg: baseDmg, lane: lane, crit: crit, speed: 780,
            color: SG.slimeInfo(b.level).c2, life: 3
          });
          b.cd = 1.35 / spdMul; b.anim = 0;
          if (SG.audio && Math.random() < 0.3) SG.audio.play('attack');
        }
      }
    });

    for (var p = s.projectiles.length - 1; p >= 0; p--) {
      var pr = s.projectiles[p]; pr.life -= dt;
      if (!pr.target || pr.target.hp <= 0 || pr.target.dead || pr.life <= 0) { s.projectiles.splice(p, 1); continue; }
      var ty = SG.LAYOUT.laneTop[pr.target.lane] + 62;
      var dx = pr.target.x - pr.x, dy = ty - pr.y, d = Math.hypot(dx, dy), step = pr.speed * dt;
      if (d <= step + 12) { hitEnemy(pr.target, pr.dmg, pr.lane, pr.crit); s.projectiles.splice(p, 1); }
      else { pr.x += dx / d * step; pr.y += dy / d * step; }
    }

    var laneArr = [[], [], []];
    s.enemies.forEach(function (e) { if (!e.dead) laneArr[e.lane].push(e); });
    laneArr.forEach(function (arr, lane) {
      arr.sort(function (a, b) { return a.x - b.x; });
      for (var i = 0; i < arr.length; i++) {
        var e = arr[i], ahead = i > 0 ? arr[i - 1] : null;
        e.walk += dt * 8; e.hurt = Math.max(0, e.hurt - dt);
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.fx && e.fx.length) {
          for (var fi = e.fx.length - 1; fi >= 0; fi--) {
            e.fx[fi].time -= dt; e.fx[fi].pop = Math.max(0, e.fx[fi].pop - dt * 4);
            if (e.fx[fi].time <= 0) e.fx.splice(fi, 1);
          }
        }
        e.hpShow += ((Math.max(0, e.hp) / e.maxHp) - e.hpShow) * Math.min(1, dt * 5);
        var dot = (1 - Math.min(0.7, s.genes.def || 0) * 0.06);
        if (e.burn > 0) { e.burn -= dt; e.hp -= 24 * dt * (1 + SG.effStage() * 0.24); }
        if (e.poison > 0) { e.poison -= dt; e.hp -= 16 * dt * (1 + SG.effStage() * 0.24); }
        if (e.hp <= 0) { killEnemy(e); continue; }
        var b = s.battle[lane];
        var stopX = b ? SG.LAYOUT.slimeX + 104 : SG.LAYOUT.gateX + 46;
        var slowMul = e.slow > 0 ? (1 - Math.min(0.75, t.slow || 0.6)) : 1;
        if (e.slow > 0) e.slow -= dt;
        var wantX = e.x - e.spd * slowMul * dt;
        var minX = stopX;
        if (ahead) {
          var ar = ahead.type.rarity === 3 ? 36 : 28;
          var mr = e.type.rarity === 3 ? 36 : 28;
          minX = Math.max(minX, ahead.x + ar + mr + 8);
        }
        if (wantX < minX) wantX = minX;
        e.x = wantX;
        e.atkCd -= dt;
        if (e.x <= stopX + 2 && e.atkCd <= 0) {
          e.atkCd = 1.0;
          if (b && b.hp > 0) {
            var dmg = Math.max(1, Math.round(e.atk * dot));
            b.hp -= dmg; b.hurt = 0.3;
            SG.float(SG.LAYOUT.slimeX, SG.LAYOUT.laneTop[lane] + 4, '-' + dmg, '#E0574A', 16);
            s.shake = Math.max(s.shake, 3);
            if (SG.audio && Math.random() < 0.4) SG.audio.play('hit');
            if (b.hp <= 0) {
              SG.recall(lane);
              SG.toast('史莱姆体力耗尽，回合成区休息！', '#D97A6A');
            }
          } else {
            s.baseHP -= e.atk;
            s.damageTaken += e.atk;
            s.shake = 5;
            SG.float(SG.LAYOUT.gateX + 40, SG.LAYOUT.laneTop[lane] + 8, '-' + e.atk, '#E0574A', 17);
            if (s.baseHP <= 0) {
              s.baseHP = 0; s.gameOver = true;
              s.ifBestEndless = true;
              if (s.endless) s.endlessBest = Math.max(s.endlessBest || 0, s.wave);
              SG.banner('城堡失守！', '看广告可以满血复活', '#D97A6A');
              if (SG.audio) SG.audio.play('lose');
              SG.save();
            }
          }
        }
      }
    });
    s.enemies = s.enemies.filter(function (e) { return !e.dead && e.hp > 0; });

    SG.updateFx(dt);

    if (s.waveActive && !s.spawnQueue.length && !s.enemies.length) {
      s.waveActive = false;
      s.wavesDone++;
      s.waveClearT = 2.2;
      var reward = Math.round((45 + SG.effStage() * 18) * (1 + (s.genes.coin || 0) * 0.15) * SG.diffMul().reward);
      s.coins += reward;
      if (s.damageTaken === 0) SG.flagAchievement('perfect');
      s.baseHP = Math.min(s.maxBaseHP, s.baseHP + Math.round(s.maxBaseHP * 0.1));
      s.battle.forEach(function (b) { if (b) b.hp = b.maxHp; });
      if (s.endless) {
        if (s.wave >= (s.endlessBest || 0)) s.endlessBest = s.wave;
        if (s.wave % 10 === 0) {
          s.gems += 1; s.coins += 200;
          SG.banner('无尽 ' + s.wave + ' 波！', '钻石 +1 · 金币 +200', '#B098D8');
        }
      }
      if (!s.endless && s.wave >= SG.wavesForStage(s.stage)) s.stageClearPending = true;
      else s.nextWavePending = true;
      SG.banner('本波清空！', '+' + reward + ' 金币', '#7CBF79');
      if (SG.audio) SG.audio.play('win');
      SG.checkAchievements(); SG.save();
    }
    if (!s.waveActive && s.waveClearT > 0) {
      s.waveClearT -= dt;
      if (s.waveClearT <= 0) {
        if (s.stageClearPending) SG.completeStage();
        else if (s.nextWavePending) { s.nextWavePending = false; SG.startWave(); }
      }
    }
  };

  SG.updateFx = function (dt) {
    var s = SG.state;
    for (var i = s.particles.length - 1; i >= 0; i--) {
      var q = s.particles[i];
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 220 * dt; q.life -= dt;
      if (q.life <= 0) s.particles.splice(i, 1);
    }
    for (var k = s.floats.length - 1; k >= 0; k--) {
      s.floats[k].y -= 40 * dt; s.floats[k].life -= dt;
      if (s.floats[k].life <= 0) s.floats.splice(k, 1);
    }
  };

  SG.completeStage = function () {
    var s = SG.state;
    s.stageClearPending = false; s.nextWavePending = false;
    var dm = SG.diffMul();
    var coins = Math.round((120 + s.stage * 40) * (1 + (s.genes.coin || 0) * 0.15) * dm.reward);
    var gems = 1 + Math.floor(s.stage / 8);
    var secs = (performance.now() - s.stageStartTime) / 1000;
    var starCount = 1 + (s.damageTaken === 0 ? 1 : 0) + (secs < 75 ? 1 : 0);
    var prev = s.stars[s.stage] || 0;
    if (starCount > prev) s.stars[s.stage] = starCount;
    s.totalStages = s.stage;
    var newGoblin = SG.GOBLINS.filter(function (g) { return g.unlock === s.stage + 1; })[0];
    var nextHero = Math.min(100, Math.max(1, s.maxUnlocked + 1));
    s.stageClear = {
      stage: s.stage, coins: coins, gems: gems,
      goblin: newGoblin ? newGoblin.name : '',
      hero: 'Lv.' + nextHero + ' ' + SG.slimeInfo(nextHero).name,
      doubled: false, claimed: false, stars: starCount, prevStars: prev,
      kills: s.runKills, time: Math.round(secs)
    };
    s.stage++;
    s.wave = 0;
    s.damageTaken = 0;
    s.stageStartTime = performance.now();
    s.buffs = []; SG.updateBuffTotals();
    // 难度解锁
    ['hard', 'hell', 'endless'].forEach(function (id) {
      var d = SG.diffById(id);
      if (!s.unlockedDiffs[id] && s.totalStages >= d.unlockStage) {
        s.unlockedDiffs[id] = 1;
        SG.toast('解锁难度：' + d.name, d.color);
      }
    });
    if (SG.audio) SG.audio.play('win');
    SG.checkAchievements(); SG.save();
  };

  SG.nextStage = function () {
    var s = SG.state;
    s.stageClear = null;
    s.battle = [null, null, null];
    s.enemies = []; s.projectiles = []; s.spawnQueue = [];
    s.wave = 0; s.damageTaken = 0;
    s.baseHP = s.maxBaseHP;
    s.stageStartTime = performance.now();
    SG.banner('第 ' + s.stage + ' 关', '新的哥布林与奖励等着你', '#E3B85E');
    SG.startWave(); SG.save();
  };
  SG.claimStageReward = function (mult) {
    var s = SG.state, r = s.stageClear;
    if (!r || r.claimed) return false;
    var m = mult || 1;
    s.coins += Math.round(r.coins * m);
    s.gems += Math.round(r.gems * m);
    r.claimed = true; r.doubled = m > 1;
    SG.save();
    return true;
  };
  SG.doubleStageReward = function () {
    var s = SG.state;
    if (!s.stageClear || s.stageClear.claimed) return;
    SG.watchAd('double', function () {
      if (!s.stageClear) return;
      SG.claimStageReward(3);
      SG.toast('三倍福利到账！', '#E3B85E');
    });
  };

  /* ============================================================
   * 邮箱：欢迎信 / 版本福利 / 每日补给（离线也算）
   * ============================================================ */
  SG.MAIL_TEMPLATES = [
    {
      id: 'welcome', title: '欢迎来到史莱姆城堡', from: '开发者',
      body: '谢谢你玩这款游戏。\n先送你 300 金币和 3 颗钻石，去合出第一只 Lv.5 吧。\n遇到打不过的关卡，记得用广告换一次三倍奖励。',
      coin: 300, gem: 3, always: true, icon: '♥'
    },
    {
      id: 'v103', title: 'V4.3 更新 · 20 套画风上线', from: '开发者',
      body: '新增 16 套画风（哥特墨线 / 低多边形 / Y2K / 糖果 / HD-2D …）。\n每套都能看广告或 99 钻解锁。\n附赠一些金币，请笑纳。',
      coin: 500, gem: 2, always: true, icon: '✦'
    },
    {
      id: 'thanks', title: '谢谢你的支持', from: '开发者',
      body: '每次你看一次广告，都是在帮我继续做下去。\n这份补给请收下，祝你早日合出 Lv.100。',
      coin: 260, gem: 1, always: true, icon: '✿'
    }
  ];
  /* 每日补给：每天一封，领 120 币 */
  SG.getMails = function () {
    var s = SG.state;
    if (!s.mail) s.mail = { read: {}, claimed: {}, lastDaily: 0 };
    var list = SG.MAIL_TEMPLATES.map(function (m) {
      return { id: m.id, title: m.title, from: m.from, body: m.body, coin: m.coin, gem: m.gem,
        icon: m.icon, read: !!s.mail.read[m.id], claimed: !!s.mail.claimed[m.id] };
    });
    var today = new Date();
    var dkey = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    var last = s.mail.lastDaily || 0;
    list.unshift({
      id: 'daily-' + dkey, title: '今日补给', from: '城堡管家',
      body: '每天来一次，领 120 金币。\n今天的份已经放在这里了。',
      coin: 120, gem: 0, icon: '☼',
      read: !!s.mail.read['daily-' + dkey], claimed: !!s.mail.claimed['daily-' + dkey],
      daily: true, dkey: dkey
    });
    return list;
  };
  SG.markMailRead = function (id) {
    var s = SG.state;
    if (!s.mail) s.mail = { read: {}, claimed: {}, lastDaily: 0 };
    s.mail.read[id] = 1;
    SG.save();
  };
  SG.claimMail = function (id) {
    var s = SG.state;
    var list = SG.getMails();
    var m = list.filter(function (x) { return x.id === id; })[0];
    if (!m) return false;
    if (m.claimed) { SG.toast('这封已经领过了', '#E3B85E'); return false; }
    s.mail.read[id] = 1;
    s.mail.claimed[id] = 1;
    s.coins += m.coin || 0;
    s.gems += m.gem || 0;
    if (m.daily) s.mail.lastDaily = m.dkey;
    SG.toast('领取成功：金币 +' + (m.coin || 0) + (m.gem ? ' · 钻石 +' + m.gem : ''), '#E3B85E');
    if (SG.audio) SG.audio.play('gem');
    SG.save();
    return true;
  };
  SG.mailUnread = function () {
    return SG.getMails().filter(function (m) { return !m.claimed; }).length;
  };

  /* ============================================================
   * 兑换码
   * ============================================================ */
  SG.REDEEM_CODES = {
    'SLIME2026': { coin: 800, gem: 5, label: '开服礼包' },
    'MERGE99':   { coin: 500, gem: 3, label: '合成礼包' },
    'THANKS':    { coin: 1200, gem: 8, label: '感谢支持' },
    'BOSSRAID':  { coin: 400, gem: 6, label: 'BOSS 挑战包' },
    'GOTHIC':    { coin: 300, gem: 4, label: '哥特画风包' }
  };
  SG.redeemCode = function (raw) {
    var s = SG.state;
    if (!s.redeemed) s.redeemed = {};
    var code = (raw || '').trim().toUpperCase();
    if (!code) return false;
    var r = SG.REDEEM_CODES[code];
    if (!r) { SG.toast('兑换码不存在或已过期', '#D97A6A'); return false; }
    if (s.redeemed[code]) { SG.toast('这个兑换码已经用过了', '#E3B85E'); return false; }
    s.redeemed[code] = 1;
    s.coins += r.coin; s.gems += r.gem;
    SG.banner('兑换成功 · ' + r.label, '金币 +' + r.coin + ' · 钻石 +' + r.gem, '#E3B85E');
    SG.save();
    return true;
  };

  SG.upgradeGene = function (id) {
    var s = SG.state;
    var g = SG.GENES.filter(function (x) { return x.id === id; })[0];
    if (!g) return false;
    if (g.parent && !(s.genes[g.parent] >= 1)) {
      var p = SG.GENES.filter(function (x) { return x.id === g.parent; })[0];
      SG.toast('需要先解锁前置：' + p.name, '#D97A6A'); return false;
    }
    var lv = s.genes[id] || 0;
    if (lv >= SG.GENE_MAX) { SG.toast('这个基因已经满级啦', '#E3B85E'); return false; }
    var cost = SG.GENE_COST(g, lv);
    if (s.gems < cost) { SG.toast('钻石不足，成就与图鉴可获得', '#D97A6A'); return false; }
    s.gems -= cost; s.genes[id] = lv + 1;
    if (id === 'hp') SG.updateMaxHP();
    SG.toast(g.name + ' 升到 Lv.' + (lv + 1) + '！永久生效', g.color);
    SG.burst(640, 360, g.color, 16);
    if (SG.audio) SG.audio.play('gem');
    SG.checkAchievements(); SG.save();
    return true;
  };

  SG.watchAd = function (type, onDone) {
    var map = { slime: 'ad-slime', slot: 'ad-slot', gene: 'ad-gene', gem: 'ad-gem', revive: 'ad-revive', coin: 'ad-coin', hero: 'ad-hero', double: 'ad-double', skip: 'ad-skip', style: 'ad-style' };
    SG.platform.showRewardAd(map[type], function (ok) {
      if (!ok) { SG.toast('广告没看完，奖励没有发放哦', '#D97A6A'); return; }
      SG.flagAchievement('ad');
      switch (type) {
        case 'slime': SG.buySlime(true); SG.toast('免费史莱姆 ×1', '#7CBF79'); break;
        case 'slot': SG.state.slot.cd = 0; SG.spinBuff(true); SG.toast('免费摇一次老虎机', '#7CBF79'); break;
        case 'gene': SG.state.gems += 1; SG.toast('钻石 +1', '#84B6D6'); break;
        case 'revive': SG.state.baseHP = SG.state.maxBaseHP; SG.state.gameOver = false; SG.toast('城堡满血复活！', '#7CBF79'); break;
        case 'coin': var n = 200 + SG.state.stage * 30; SG.state.coins += n; SG.toast('金币 +' + SG.FMT(n) + ' · 谢谢支持', '#E3B85E'); break;
        case 'gem': SG.state.gems += 2; SG.toast('钻石 +2 · 谢谢支持', '#84B6D6'); break;
        case 'style': break;   // 解锁逻辑在 unlockStyleByAd 的回调里
        case 'hero':
          var maxLv = Math.max(1, SG.state.maxLevel || 1);
          if (SG.buySlime(true, maxLv)) SG.toast('获得 Lv.' + maxLv + ' 史莱姆！', '#B098D8');
          break;
        case 'heroX':
          var next = 1; while (SG.state.unlocked[next]) next++;
          if (next <= 100) { SG.unlockHero(next); SG.toast('免费解锁图鉴英雄！', '#7CBF79'); }
          else SG.toast('图鉴已全部解锁！', '#E3B85E');
          break;
      }
      SG.checkAchievements(); SG.save();
      onDone && onDone();
    });
  };

  SG.setSetting = function (key, val) {
    SG.state.settings[key] = !!val;
    if (key === 'music' && SG.audio) SG.audio.setMusic(!!val);
    if (key === 'sfx' && SG.audio) SG.audio.setSfx(!!val);
    SG.save();
  };
  SG.styleUnlocked = function (id) {
    var s = SG.state;
    if (!s.unlockedStyles) s.unlockedStyles = { cozy: 1, pixel: 1, voxel: 1 };
    var st = SG.styleById(id);
    if (st && st.free) return true;
    return !!s.unlockedStyles[id];
  };
  SG.setStyle = function (id) {
    if (!SG.styleById(id)) return false;
    if (!SG.styleUnlocked(id)) {
      SG.toast('这套画风还没解锁 · 看广告即可获得', '#B098D8');
      return false;
    }
    SG.state.style = id;
    SG.state.stylePicked = true;
    if (!SG.state.styleSeen) SG.state.styleSeen = { cozy: 1 };
    SG.state.styleSeen[id] = 1;      // 用过的画风 → 该组图鉴解锁
    SG.save();
    return true;
  };
  /* 钻石解锁一套画风（不想看广告的玩家用这条） */
  SG.STYLE_GEM = 99;
  SG.unlockStyleByGem = function (id) {
    var s = SG.state;
    var st = SG.styleById(id);
    if (!st || st.free || SG.styleUnlocked(id)) return false;
    if (s.gems < SG.STYLE_GEM) {
      SG.toast('钻石不够（需要 ' + SG.STYLE_GEM + ' 钻）', '#D97A6A');
      return false;
    }
    s.gems -= SG.STYLE_GEM;
    if (!s.unlockedStyles) s.unlockedStyles = { cozy: 1, pixel: 1, voxel: 1 };
    s.unlockedStyles[id] = 1;
    SG.setStyle(id);
    SG.banner('解锁画风 · ' + st.name, '花费 ' + SG.STYLE_GEM + ' 钻石，永久可用', st.theme.accent);
    SG.save();
    return true;
  };

  /* 看广告解锁一套画风 */
  SG.unlockStyleByAd = function (id) {
    var s = SG.state;
    var st = SG.styleById(id);
    if (!st || st.free || SG.styleUnlocked(id)) return false;
    SG.watchAd('style', function () {
      if (!s.unlockedStyles) s.unlockedStyles = { cozy: 1, pixel: 1, voxel: 1 };
      s.unlockedStyles[id] = 1;
      SG.setStyle(id);
      if (SG.ui) { SG.ui.stylePick = false; SG.ui.scroll = 0; }   /* 解锁即收墙，别把人关在面板里 */
      SG.banner('解锁画风 · ' + st.name, '感谢支持，随时可以在设置里切换', st.theme.accent);
      SG.save();
    });
    return true;
  };
  SG.cycleSpeed = function () {
    var s = SG.state;
    s.speed = s.speed === 1 ? 2 : (s.speed === 2 ? 3 : 1);
    SG.toast('战斗速度 ×' + s.speed, '#E3B85E');
    return s.speed;
  };
  SG.togglePause = function () {
    var s = SG.state;
    if (s.gameOver || s.stageClear || s.home) return;
    s.paused = !s.paused;
    SG.toast(s.paused ? '游戏已暂停' : '继续冒险！', '#B098D8');
    SG.save();
  };

  /* ---------------- 每日签到 / 任务 ---------------- */
  SG.DAILY_REWARDS = [
    { coin: 300, gem: 2 }, { coin: 400, gem: 2 }, { coin: 500, gem: 3 },
    { coin: 600, gem: 3 }, { coin: 800, gem: 5 }, { coin: 1000, gem: 6 }, { coin: 1600, gem: 12 }
  ];
  SG.initDaily = function () {
    var s = SG.state, today = SG.todayKey();
    if (!s.daily) s.daily = { last: '', streak: 0, claimed: false };
    if (s.daily.last !== today) s.daily.claimed = false;
    if (s.quests.day !== today) {
      var seed = SG.dayIndex();
      var picks = [];
      for (var i = 0; i < 3; i++) picks.push(SG.QUEST_POOL[(seed * 7 + i * 3) % SG.QUEST_POOL.length]);
      // 去重
      var seen = {};
      picks = picks.filter(function (q) { if (seen[q.id]) return false; seen[q.id] = 1; return true; });
      while (picks.length < 3) {
        var cand = SG.QUEST_POOL[(seed + picks.length * 11) % SG.QUEST_POOL.length];
        if (!seen[cand.id]) { seen[cand.id] = 1; picks.push(cand); }
      }
      s.quests = { day: today, list: picks.map(function (q) { return q.id; }), done: {}, claimed: {} };
      s.dayStats = { dayKills: 0, dayMerges: 0, dayStages: 0, daySpins: 0, dayDeploys: 0, dayUnlocks: 0 };
    }
  };
  SG.canClaimDaily = function () {
    var s = SG.state;
    return !s.daily.claimed;
  };
  SG.claimDaily = function () {
    var s = SG.state;
    if (s.daily.claimed) { SG.toast('今天已经签到过啦，明天再来', '#E3B85E'); return false; }
    var lastIdx = s.daily.last ? Date.parse(s.daily.last) / 86400000 : -99;
    var todayIdx = SG.dayIndex();
    if (s.daily.last && Math.round(todayIdx - lastIdx) > 1) s.daily.streak = 0;
    s.daily.streak = Math.min(7, (s.daily.streak || 0) + 1);
    s.daily.last = SG.todayKey();
    s.daily.claimed = true;
    var r = SG.DAILY_REWARDS[(s.daily.streak - 1) % 7];
    s.coins += r.coin; s.gems += Math.max(1, Math.round(r.gem * 0.6));
    SG.toast('签到成功：金币 +' + r.coin + ' · 钻石 +' + r.gem, '#7CBF79');
    SG.burst(640, 360, '#E3B85E', 20, 1.2);
    SG.checkAchievements(); SG.save();
    return true;
  };
  SG.questProgress = function (q) {
    var v = SG.state.dayStats[q.stat] || 0;
    return { cur: Math.min(q.goal, v), goal: q.goal };
  };
  SG.claimQuest = function (id) {
    var s = SG.state;
    var q = SG.QUEST_POOL.filter(function (x) { return x.id === id; })[0];
    if (!q) return false;
    var pr = SG.questProgress(q);
    if (pr.cur < pr.goal) { SG.toast('任务还没完成哦', '#E3B85E'); return false; }
    if (s.quests.claimed[id]) { SG.toast('这个任务已经领过啦', '#E3B85E'); return false; }
    s.quests.claimed[id] = true;
    s.coins += q.coin; s.gems += Math.max(1, Math.round(q.gem * 0.6));
    SG.toast('任务奖励：金币 +' + q.coin + ' · 钻石 +' + q.gem, '#7CBF79');
    SG.save();
    return true;
  };
  SG.claimAllQuests = function () {
    var n = 0;
    (SG.state.quests.list || []).forEach(function (id) { if (SG.claimQuest(id)) n++; });
    if (!n) SG.toast('暂时没有可领取的任务奖励', '#E3B85E');
    return n;
  };

  /* ---------------- 排行榜 ---------------- */
  SG.lbValue = function (kind) {
    var s = SG.state;
    if (kind === 'gallery') return Object.keys(s.unlocked || {}).length;
    if (kind === 'kills') return s.kills || 0;
    return s.totalStages || 0;
  };
  function seedOf(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  SG.leaderboard = function (kind, period) {
    var d = new Date();
    var key = kind + '|' + period + '|' + d.getFullYear() + '-' + d.getMonth() + '-' + (period === 'month' ? 1 : (period === 'week' ? Math.floor(d.getDate() / 7) : d.getDate()));
    var seed = seedOf(key);
    var rnd = function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    var top = kind === 'gallery' ? 100 : (kind === 'kills' ? 26000 : 128);
    var decay = kind === 'gallery' ? 0.982 : (kind === 'kills' ? 0.968 : 0.972);
    var pm = period === 'week' ? 0.28 : (period === 'month' ? 0.62 : 1);
    var rows = [];
    for (var i = 0; i < 99; i++) {
      var nm = SG.RIVAL_NAMES[i % SG.RIVAL_NAMES.length];
      if (i >= SG.RIVAL_NAMES.length) nm = nm + '·' + (Math.floor(i / SG.RIVAL_NAMES.length) + 1);
      var base = top * Math.pow(decay, i) * (0.9 + rnd() * 0.22) * pm;
      rows.push({ name: nm, value: Math.max(1, Math.round(base)) });
    }
    var me = Math.round(SG.lbValue(kind) * pm);
    rows.push({ name: '我', value: me, me: true });
    rows.sort(function (a, b) { return b.value - a.value || (a.me ? -1 : 1); });
    rows.forEach(function (r, i) { r.rank = i + 1; });
    return rows;
  };

  /* ---------------- 图鉴奖励 ---------------- */
  SG.milestoneState = function () {
    var n = Object.keys(SG.state.unlocked || {}).length;
    var claimed = SG.state.claimedMilestones || {};
    return SG.MILESTONES.map(function (m) {
      return { n: m.n, gem: m.gem, done: n >= m.n, claimed: !!claimed[m.n] };
    });
  };
  SG.claimMilestone = function (n) {
    var s = SG.state;
    var m = SG.MILESTONES.filter(function (x) { return x.n === n; })[0];
    if (!m) return false;
    var have = Object.keys(s.unlocked || {}).length;
    if (have < m.n) { SG.toast('再解锁 ' + (m.n - have) + ' 只就能领取', '#E3B85E'); return false; }
    if (!s.claimedMilestones) s.claimedMilestones = {};
    if (s.claimedMilestones[n]) return false;
    s.claimedMilestones[n] = 1;
    s.gems += Math.max(1, Math.round(m.gem * 0.6));
    SG.toast('图鉴里程碑：钻石 +' + m.gem, '#84B6D6');
    SG.save();
    return true;
  };
})(typeof window !== 'undefined' ? window : globalThis);
