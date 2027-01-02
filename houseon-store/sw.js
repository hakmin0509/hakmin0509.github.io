/* 하우스온 스토어 (House On Store) 서비스워커 — houseon-store-v1
   같은 출처(GET)만 네트워크 우선으로 받아 캐시에 저장하고, 오프라인이면 캐시로 응답합니다.
   캐시 키는 실제 요청 URL 그대로라 intro.html 을 방문해도 index.html 캐시를 덮어쓰지 않습니다.
   외부 출처 요청은 가로채지 않습니다. */
const CACHE = 'houseon-store-v1';
const CACHE_PREFIX = 'houseon-store-';
const PRECACHE = [
  './',
  './index.html',
  './intro.html',
  './app.css',
  './data.js',
  './app.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

function pageFallbackKey(url) {
  if (/\/intro\.html$/i.test(url.pathname)) return './intro.html';
  return './index.html';
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match(pageFallbackKey(url))))
  );
});
