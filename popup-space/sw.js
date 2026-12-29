/* 팝업스페이스(PopUp Space) PWA 서비스워커 — popupspace-v1
   /popup-space/ 안의 GET 요청을 네트워크 우선으로 처리하고, 성공한 응답을 캐시에 저장해
   오프라인에서도 앱 껍데기(HTML·CSS·JS·매니페스트·아이콘)가 열리게 합니다.
   다른 출처와 /popup-space/ 밖 경로는 가로채지 않습니다. */
const CACHE_NAME = 'popupspace-v1';
const CACHE_PREFIX = 'popupspace-';
const PRECACHE = [
  './',
  './index.html',
  './intro.html',
  './style.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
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
  if (url.pathname.indexOf('/popup-space/') !== 0) return;

  // 화면 이동: 네트워크 우선, 실패하면 캐시된 문서 (앱 껍데기만 index.html 캐시에 반영)
  if (req.mode === 'navigate') {
    const isAppShell = url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (isAppShell && res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  // 정적 자원: 네트워크 우선 + 캐시 갱신, 오프라인이면 캐시 응답
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
