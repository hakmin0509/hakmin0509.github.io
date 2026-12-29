/* 벤더 브릿지 (VendorBridge) 서비스워커 — vendorbridge-v1 (네트워크 우선)
   /vendor-bridge/ 안의 요청만 가로채 네트워크를 먼저 시도하고, 실패하면 캐시로 오프라인 화면을 보여 줍니다. */
const CACHE = 'vendorbridge-v1';
const CACHE_PREFIX = 'vendorbridge-';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './intro.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/vendor-bridge/') !== 0) return;
  if (url.pathname === '/vendor-bridge/sw.js') return;

  // 네트워크 우선: 성공한 응답은 캐시에 복사해 두고, 실패하면 캐시로 폴백
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true })
          .then((hit) => hit || caches.match('./index.html'))
          .then((hit) => hit || new Response('오프라인 상태라 이 화면을 불러올 수 없어요.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          }))
      )
  );
});
