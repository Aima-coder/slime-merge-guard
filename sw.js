/* 史莱姆合成守卫战 · Service Worker
 * 目标：装到手机主屏后，第二次打开可以完全离线启动。
 * 策略：图片缓存优先（不常变）；HTML/JS 网络优先（改了代码立刻生效，离线回退缓存）
 */
const VERSION = 'v1.0.9';
const CACHE = 'slime-' + VERSION;

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-120.png',
  './icon-152.png',
  './icon-167.png',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './js/styles.js',
  './js/config.js',
  './js/ad-units.js',
  './js/ui.js',
  './js/art.js',
  './js/audio.js',
  './js/platform.js',
  './js/engine.js',
  './js/scene.js',
  './js/screens.js',
  './js/main.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(ASSETS.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  const isImg = /\.(png|jpe?g|webp|gif|svg|ico)$/i.test(url.pathname);

  if (isImg) {
    /* 图片：缓存优先（体积大、不常改） */
    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then((hit) => {
        if (hit) return hit;
        return fetch(req).then((res) => {
          if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
          return res;
        }).catch(() => hit);
      })
    );
    return;
  }

  /* 页面与脚本：网络优先 —— 修了 bug 玩家刷新一次就能拿到，
     断网/弱网再回退到缓存，保证离线可玩。 */
  e.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
      return res;
    }).catch(() =>
      caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))
    )
  );
});
