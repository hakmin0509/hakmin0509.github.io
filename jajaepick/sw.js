/* 자재픽 서비스워커 — jajaepick-v1
   같은 출처(GET)만 네트워크 우선으로 받아 캐시에 저장하고, 오프라인이면 캐시로 응답합니다.
   내비게이션 실패 시에는 요청한 페이지(intro.html 또는 index.html) 폴백을 고릅니다.
   외부 출처(Google Gemini API · 카카오맵 · 네이버지도)는 가로채지 않습니다. */
const CACHE = 'jajaepick-v1';
const CACHE_PREFIX = 'jajaepick-';
const PRECACHE = [
  './',
  './index.html',
  './intro.html',
  './app.css',
  './app.js',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './examples/ex1.jpg',
  './examples/ex2.jpg',
  './examples/ex3.jpg',
  './examples/ex4.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' }))))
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

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(new URL('./', self.location.href).pathname) !== 0) return;
  if (url.pathname.endsWith('/sw.js')) return;

  if (req.mode === 'navigate') {
    const fallback = /\/intro\.html$/i.test(url.pathname) ? './intro.html' : './index.html';
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then((hit) => hit || caches.match(fallback))
            .then((hit) => hit || caches.match('./index.html'))
            .then((hit) => hit || new Response('오프라인 상태라 이 화면을 불러올 수 없어요.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            }))
        )
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true })
          .then((hit) => hit || new Response('', { status: 503 }))
      )
  );
});
