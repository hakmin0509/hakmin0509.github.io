/* 오르빗코리아 3D (OrbitKR 3D) 서비스워커 — orbit-kr-v1
   같은 출처(GET)만 네트워크 우선으로 받아 캐시에 저장하고, 오프라인이면 캐시로 응답합니다.
   캐시 키는 실제 요청 URL 그대로이며, 내비게이션 실패 시에만 index.html/intro.html 폴백을 고릅니다.
   외부 출처(CelesTrak GP·TLE API)는 가로채지 않습니다. */
const CACHE = 'orbit-kr-v1';
const CACHE_PREFIX = 'orbit-kr-';
const PRECACHE = [
  './',
  './index.html',
  './intro.html',
  './style.css',
  './app.js',
  './manifest.webmanifest',
  './vendor/three.min.js',
  './vendor/satellite.min.js',
  './data/world.js',
  './data/snapshot.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './assets/intro-1.png',
  './assets/intro-2.png',
  './assets/intro-3.png'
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
  if (url.pathname.indexOf(new URL('./', self.location.href).pathname) !== 0) return;

  const isNav = req.mode === 'navigate';

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => {
        return caches.match(req, { ignoreSearch: true }).then((hit) => {
          if (hit) return hit;
          if (isNav) {
            return caches.match(pageFallbackKey(url), { ignoreSearch: true }).then((fb) => {
              if (fb) return fb;
              return caches.match('./index.html');
            });
          }
          return caches.match('./index.html');
        }).then((r) => r || Response.error());
      })
  );
});
