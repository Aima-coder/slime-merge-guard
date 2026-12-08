/* 在 Node 里模拟微信小游戏环境，跑通 platforms/wechat/game.js
 * 目的：验证入口适配（canvas / document / 触摸 / 存储）与首帧渲染不崩
 * 用法：node test-minigame.js
 */
const path = require('path');

const PLAT = (process.argv.find(a => a.indexOf('--plat=') === 0) || '--plat=wx').split('=')[1];
let frames = 0;
const MAX_FRAMES = 4;

function fakeCtx() {
  const grad = { addColorStop() {} };
  return new Proxy({}, {
    get(t, k) {
      if (k === 'canvas') return { width: 1280, height: 720 };
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => grad;
      if (k === 'measureText') return () => ({ width: 12 });
      if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
      if (k === 'createImageData') return () => ({ data: new Uint8ClampedArray(4) });
      if (k === 'isPointInPath') return () => false;
      if (typeof k === 'string' && ['fillStyle', 'strokeStyle', 'font', 'textAlign', 'textBaseline',
        'lineCap', 'lineJoin', 'filter', 'shadowColor', 'globalCompositeOperation'].includes(k)) return '';
      if (typeof k === 'string' && ['lineWidth', 'globalAlpha', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY'].includes(k)) return 1;
      return () => {};
    },
    set() { return true; }
  });
}

function fakeCanvas() {
  const c = {
    width: 1280, height: 720,
    getContext: () => fakeCtx(),
    addEventListener(type, fn) { (c.__h = c.__h || {})[type] = fn; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 })
  };
  return c;
}

const store = {};
const touch = { start: [], move: [], end: [], cancel: [] };
let resizeCb = null;

global.GameGlobal = global;
const API = {
  createCanvas: () => fakeCanvas(),
  getSystemInfoSync: () => ({ windowWidth: 844, windowHeight: 390, pixelRatio: 2, platform: 'devtools' }),
  getStorageSync: (k) => (store[k] === undefined ? '' : store[k]),
  setStorageSync: (k, v) => { store[k] = v; },
  onTouchStart: (f) => touch.start.push(f),
  onTouchMove: (f) => touch.move.push(f),
  onTouchEnd: (f) => touch.end.push(f),
  onTouchCancel: (f) => touch.cancel.push(f),
  onWindowResize: (f) => { resizeCb = f; },
  vibrateShort: () => {},
  showShareMenu: () => {},
  onShareAppMessage: () => {},
  onHide: () => {},
  onShow: () => {},
  createRewardedVideoAd: () => ({ onClose() {}, offClose() {}, show: () => Promise.resolve(), load: () => Promise.resolve() })
};
if (PLAT === 'tt') global.tt = API; else global.wx = API;
global.requestAnimationFrame = (cb) => {
  if (frames++ < MAX_FRAMES) setTimeout(() => { try { cb(Date.now()); } catch (e) { console.error('frame error:', e); process.exit(1); } }, 0);
  return frames;
};

const errors = [];
process.on('uncaughtException', (e) => { errors.push(String(e && e.stack || e)); });

try {
  require(path.join(__dirname, PLAT === 'tt' ? 'platforms/douyin/game.js' : 'platforms/wechat/game.js'));
} catch (e) {
  console.error('入口加载失败：', e);
  process.exit(1);
}

setTimeout(() => {
  const SG = global.SG;
  const ok = [];
  const bad = [];
  function check(name, cond, extra) { (cond ? ok : bad).push(name + (extra ? '  [' + extra + ']' : '')); }

  check('SG 命名空间已注入', !!SG);
  check('平台识别正确', SG && SG.platform.env === (PLAT === 'tt' ? 'douyin' : 'wechat'), SG && SG.platform.env);
  check('状态机已初始化', !!(SG && SG.state));
  if (SG && SG.state) {
    check('存档可读（金币是数字）', typeof SG.state.coins === 'number', 'coins=' + SG.state.coins);
    check('默认画风存在', !!SG.styleById(SG.state.style), SG.state.style);
    check('20 套画风已注册', SG.STYLES.length === 20, SG.STYLES.length);
    check('默认在首页', SG.state.home === true);
  }
  check('触摸已绑定', touch.start.length > 0 && touch.end.length > 0, 'start=' + touch.start.length);
  check('渲染帧已执行', frames > 0, 'frames=' + frames);
  check('无未捕获异常', errors.length === 0, errors[0] || '');

  // 模拟点击「开始冒险」按钮，验证交互链路
  try {
    const reg = SG.ui.regions.filter(r => r.id === 'start')[0];
    // 逻辑坐标 → 屏幕坐标（和适配层 getBoundingClientRect 的算法一致）
    const vw2 = 844, vh2 = 390;
    const sc = Math.min(vw2 / 1280, vh2 / 720);
    const left = (vw2 - 1280 * sc) / 2, top = (vh2 - 720 * sc) / 2;
    const toClient = (x, y) => ({ clientX: left + x * sc, clientY: top + y * sc });
    if (reg) {
      const pt = toClient(reg.x + reg.w / 2, reg.y + reg.h / 2);
      touch.start[0]({ touches: [pt], changedTouches: [] });
      touch.end[0]({ touches: [], changedTouches: [pt] });
      check('点击「开始冒险」进入战斗', SG.state.home === false, 'home=' + SG.state.home);
    } else {
      check('首页「开始冒险」按钮已注册', false);
    }
  } catch (e) {
    check('模拟点击不报错', false, String(e));
  }

  console.log('\n通过 ' + ok.length + ' 项：');
  ok.forEach(x => console.log('  PASS ' + x));
  if (bad.length) {
    console.log('\n失败 ' + bad.length + ' 项：');
    bad.forEach(x => console.log('  FAIL ' + x));
    process.exit(1);
  }
  console.log('\n小游戏入口可用（' + PLAT + '）。');
  process.exit(0);
}, 600);
