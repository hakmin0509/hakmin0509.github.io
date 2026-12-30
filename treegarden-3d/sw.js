/* 3D 정원·조경 스튜디오 서비스워커 — treegarden-3d-v1
   같은 출처(GET)만 네트워크 우선으로 받아 캐시에 저장하고, 오프라인이면 캐시로 응답합니다.
   중요: 캐시 키는 언제나 실제 요청 URL 그대로입니다.
   intro.html 을 방문해도 './index.html' 캐시를 덮어쓰지 않으며,
   내비게이션 실패 시에만 해당 페이지(intro.html 또는 index.html) 폴백을 고릅니다. */
const CACHE = 'treegarden-3d-v1';
const CACHE_PREFIX = 'treegarden-3d-';
const PRECACHE = [
  './',
  './index.html',
  './intro.html',
  './style.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './vendor/three.min.js',
  './vendor/OrbitControls.js',
  './vendor/GLTFExporter.js',
  './assets/intro-1.jpg',
  './assets/intro-2.jpg',
  './assets/intro-3.jpg'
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
  // intro.html 로 들어온 요청만 intro.html 폴백을 씁니다. 그 밖의 화면은 index.html.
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
          // 실제 요청 URL 그대로 저장 — intro.html 방문이 index.html 캐시를 건드리지 않습니다.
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
