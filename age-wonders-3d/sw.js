/* 에이지 원더스 3D 서비스워커 — 네트워크 우선 + 오프라인 캐시 폴백 */
const CACHE = 'age-wonders-3d-v1';
const SHELL = [
  './',
  './index.html',
  './css/base.css',
  './css/style3d.css',
  './js/data.js',
  './js/icons.js',
  './js/engine.js',
  './js/ai.js',
  './js/audio.js',
  './js/scene3d.js',
  './js/ui3d.js',
  './js/vendor/three.module.min.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.indexOf('age-wonders-3d-') === 0 && k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
