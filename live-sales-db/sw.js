/* 라이브커머스 매출·DB 스튜디오 서비스워커 — Network-First
   온라인일 때는 항상 최신 파일을 받고, 오프라인일 때만 캐시로 동작합니다.
   방송 매출·정산 입력값은 localStorage에만 저장되며 캐시에 넣지 않습니다. */
const CACHE = 'live-sales-db-v1';
const ASSETS = [
  './',
  './index.html',
  './intro.html',
  './app.css?v=1',
  './app.js?v=1',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(ASSETS.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; // 폰트 CDN 등 교차 출처는 그대로 통과

  event.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res && res.ok) {
        const copy = res.clone();
        event.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}));
      }
      return res;
    } catch (err) {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req, { ignoreSearch: false });
      if (hit) return hit;
      const hitIgnore = await cache.match(req, { ignoreSearch: true });
      if (hitIgnore) return hitIgnore;
      if (req.mode === 'navigate') {
        const shell = await cache.match('./index.html');
        if (shell) return shell;
      }
      return new Response('오프라인 상태입니다. 연결 후 다시 시도해 주세요.', {
        status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
