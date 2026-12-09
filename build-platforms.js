/* ============================================================
 * 一键生成三端工程：node build-platforms.js
 *   platforms/wechat  微信小游戏（game.js + game.json + project.config.json）
 *   platforms/douyin  抖音小游戏（同上）
 *   platforms/taptap  H5（index.html + PWA manifest + Capacitor 配置）
 * appid 写在 launch.config.json，没有就用占位符
 * ============================================================ */
const fs = require('fs');
const path = require('path');
const root = __dirname;

const FILES = [
  'styles.js', 'config.js', 'ad-units.js', 'ui.js', 'art.js', 'audio.js',
  'platform.js', 'engine.js', 'scene.js', 'screens.js', 'main.js'
];

function readJSON(p, def) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return def; }
}
const launch = readJSON(path.join(root, 'launch.config.json'), {});
const wxAppid = (launch.wechat && launch.wechat.appid) || 'wx0000000000000000';
const ttAppid = (launch.douyin && launch.douyin.appid) || 'tt0000000000000000';
const appName = launch.appName || '战斗吧！史莱姆';
const pkgName = (launch.taptap && launch.taptap.packageName) || 'com.yourname.slimemerge';

function copyDir(src, dest) {
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f), d = path.join(dest, f);
    if (fs.statSync(s).isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}
function write(p, content) {
  const dir = path.dirname(p);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(p, content);
}

const missing = FILES.filter(f => !fs.existsSync(path.join(root, 'js', f)));
if (missing.length) {
  console.error('缺少模块：' + missing.join(' '));
  process.exit(1);
}

/* ---------- 小游戏入口（微信 / 抖音共用模板） ---------- */
function gameEntry(plat) {
  const P = plat === 'wx' ? 'wx' : 'tt';
  return `/* ${plat === 'wx' ? '微信' : '抖音'}小游戏入口 —— 由 build-platforms.js 生成，请勿手改 */
var PLAT = ${P};
var canvas = PLAT.createCanvas();
var info = PLAT.getSystemInfoSync();
var vw = info.windowWidth, vh = info.windowHeight;
var dpr = Math.min(info.pixelRatio || 1, 2);

var G = (typeof GameGlobal !== 'undefined') ? GameGlobal : globalThis;
G.window = G;
G.canvas = canvas;
G.innerWidth = vw;
G.innerHeight = vh;
G.devicePixelRatio = dpr;
if (!G.requestAnimationFrame) G.requestAnimationFrame = function (cb) { return setTimeout(function () { cb(Date.now()); }, 16); };
if (!G.cancelAnimationFrame) G.cancelAnimationFrame = clearTimeout;

/* ---- 把 canvas 变成 main.js 认识的「DOM 元素」 ---- */
var handlers = { down: [], move: [], up: [] };
canvas.addEventListener = function (type, fn) {
  if (type === 'pointerdown' || type === 'touchstart') handlers.down.push(fn);
  else if (type === 'pointermove') handlers.move.push(fn);
  else if (type === 'pointerup' || type === 'pointercancel' || type === 'touchend') handlers.up.push(fn);
};
canvas.getBoundingClientRect = function () {
  var s = Math.min(vw / 1280, vh / 720);
  return { left: (vw - 1280 * s) / 2, top: (vh - 720 * s) / 2, width: 1280 * s, height: 720 * s };
};
canvas.style = canvas.style || {};

G.document = {
  readyState: 'complete',
  getElementById: function (id) { return id === 'game' ? canvas : null; },
  createElement: function (t) { return t === 'canvas' ? PLAT.createCanvas() : { style: {} }; },
  addEventListener: function () {},
  querySelector: function () { return canvas; }
};

/* ---- 触摸 → pointer 事件 ---- */
function wrap(e) {
  var t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || {};
  return {
    clientX: t.clientX != null ? t.clientX : (e.clientX || 0),
    clientY: t.clientY != null ? t.clientY : (e.clientY || 0),
    button: 0, cancelable: false,
    preventDefault: function () {},
    touches: e.touches || [], changedTouches: e.changedTouches || []
  };
}
function fire(list, e) {
  var w = wrap(e);
  for (var i = 0; i < list.length; i++) { try { list[i](w); } catch (err) { console.error(err); } }
}
PLAT.onTouchStart(function (e) { fire(handlers.down, e); });
PLAT.onTouchMove(function (e) { fire(handlers.move, e); });
PLAT.onTouchEnd(function (e) { fire(handlers.up, e); });
if (PLAT.onTouchCancel) PLAT.onTouchCancel(function (e) { fire(handlers.up, e); });

/* ---- resize ---- */
G.addEventListener = function (type, fn) { if (type === 'resize') G.__onResize = fn; };
if (PLAT.onWindowResize) {
  PLAT.onWindowResize(function (res) {
    vw = res.windowWidth; vh = res.windowHeight;
    G.innerWidth = vw; G.innerHeight = vh;
    if (G.__onResize) G.__onResize();
  });
}

/* ---- 加载游戏 ---- */
${FILES.map(f => `require('./js/${f}');`).join('\n')}

/* ---- 分享菜单 ---- */
if (SG && SG.platform && SG.platform.share) SG.platform.share();
`;
}

/* ---------- 微信 ---------- */
const wxDir = path.join(root, 'platforms/wechat');
copyDir(path.join(root, 'js'), path.join(wxDir, 'js'));
write(path.join(wxDir, 'game.js'), gameEntry('wx'));
write(path.join(wxDir, 'game.json'), JSON.stringify({
  deviceOrientation: 'landscape',
  showStatusBar: false,
  networkTimeout: { request: 15000, downloadFile: 20000 }
}, null, 2));
write(path.join(wxDir, 'project.config.json'), JSON.stringify({
  description: appName,
  appid: wxAppid,
  projectname: 'slime-merge-guard',
  compileType: 'game',
  libVersion: '3.4.0',
  setting: { es6: false, minified: true, postcss: false, urlCheck: false, autoAudits: false }
}, null, 2));
write(path.join(wxDir, 'sitemap.json'), JSON.stringify({ rules: [{ action: 'allow', page: '*' }] }, null, 2));
console.log('wechat  -> platforms/wechat（game.js / game.json / project.config.json）');

/* ---------- 抖音 ---------- */
const ttDir = path.join(root, 'platforms/douyin');
copyDir(path.join(root, 'js'), path.join(ttDir, 'js'));
write(path.join(ttDir, 'game.js'), gameEntry('tt'));
write(path.join(ttDir, 'game.json'), JSON.stringify({
  deviceOrientation: 'landscape',
  showStatusBar: false
}, null, 2));
write(path.join(ttDir, 'project.config.json'), JSON.stringify({
  appid: ttAppid,
  projectname: appName,
  compileType: 'game',
  setting: { es6: false, minified: true },
  miniprogramRoot: './'
}, null, 2));
console.log('douyin  -> platforms/douyin（game.js / game.json / project.config.json）');

/* ---------- TapTap / H5 ---------- */
const tapDir = path.join(root, 'platforms/taptap');
copyDir(path.join(root, 'js'), path.join(tapDir, 'js'));
fs.copyFileSync(path.join(root, 'index.html'), path.join(tapDir, 'index.html'));
/* Capacitor 的 webDir 必须独立，否则 cap sync 会把 android/ 自己也复制进去 */
const tapWww = path.join(tapDir, 'www');
copyDir(path.join(root, 'js'), path.join(tapWww, 'js'));
fs.copyFileSync(path.join(root, 'index.html'), path.join(tapWww, 'index.html'));
/* Service Worker：H5 / PWA 离线缓存（小游戏端不需要） */
if (fs.existsSync(path.join(root, 'sw.js'))) {
  fs.copyFileSync(path.join(root, 'sw.js'), path.join(tapDir, 'sw.js'));
  fs.copyFileSync(path.join(root, 'sw.js'), path.join(tapWww, 'sw.js'));
}

/* PWA 图标：把 assets/icons/web 里的图拷进 H5 目录 */
const webIconDir = path.join(root, 'assets/icons/web');
const hasWebIcons = fs.existsSync(webIconDir);
if (hasWebIcons) {
  for (const f of fs.readdirSync(webIconDir)) {
    /* 1024 只给商店/宣传用，打进 APK 会白胖 3MB+ */
    if (/^icon-1024/.test(f)) continue;
    fs.copyFileSync(path.join(webIconDir, f), path.join(tapDir, f));
    fs.copyFileSync(path.join(webIconDir, f), path.join(tapWww, f));
  }
}
write(path.join(tapDir, 'manifest.webmanifest'), JSON.stringify({
  name: appName,
  short_name: '战斗吧史莱姆',
  start_url: './index.html',
  display: 'fullscreen',
  orientation: 'landscape',
  background_color: '#2b2432',
  theme_color: '#66BFA4',
  icons: hasWebIcons ? [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ] : []
}, null, 2));
write(path.join(tapDir, 'capacitor.config.json'), JSON.stringify({
  appId: pkgName,
  appName: appName,
  webDir: 'www',
  bundledWebRuntime: false,
  android: { allowMixedContent: true }
}, null, 2));
console.log('taptap  -> platforms/taptap（index.html / manifest / capacitor.config.json）');

console.log('\n广告位：编辑 js/ad-units.js（留空 = 演示广告）');
console.log('AppID：编辑 launch.config.json 后重新执行本脚本');
