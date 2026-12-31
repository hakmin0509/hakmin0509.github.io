/* 김학민 앱 모음 허브(/apps/) 서비스워커 — apps-hub-v27
   /apps/ 안의 요청만 가로채 네트워크 우선으로 처리합니다.
   성공한 응답은 캐시에 저장해 오프라인일 때 마지막으로 받은 허브 화면·아이콘을 보여 줍니다.
   다른 출처(광고 등)와 /apps/ 밖 경로는 가로채지 않습니다. */
const CACHE = 'apps-hub-v27';
const CACHE_PREFIX = 'apps-hub-';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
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
  if (url.pathname.indexOf('/apps/') !== 0) return;
  if (url.pathname === '/apps/sw.js') return; // 서비스워커 스크립트 자체는 가로채지 않음

  // 허브 화면 이동: 네트워크 우선, 실패하면 캐시된 허브 화면(오프라인 폴백)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put('./index.html', copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then((hit) => hit || caches.match('./index.html'))
            .then((hit) => hit || caches.match('./'))
            .then((hit) => hit || new Response('오프라인 상태라 이 화면을 불러올 수 없어요.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            }))
        )
    );
    return;
  }

  // /apps/ 안의 정적 자산(매니페스트·아이콘·첫 화면 아이콘 등): 네트워크 우선, 실패하면 캐시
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
