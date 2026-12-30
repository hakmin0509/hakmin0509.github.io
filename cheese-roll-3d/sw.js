/* 치즈 굴리는 돼지 3D (Cheese Roll Pig 3D) PWA 서비스워커 — cheese-roll-3d-v1
   /cheese-roll-3d/ 안의 GET 요청만 네트워크 우선으로 처리하고 성공한 응답을 캐시에 저장합니다.
   화면 이동은 네트워크 우선이며, 앱 껍데기(./ 또는 ./index.html)를 열 때만 index.html 캐시를 갱신합니다.
   intro.html·이미지 등 다른 화면은 자기 주소(req) 그대로 캐시하므로 index.html 캐시를 덮어쓰지 않습니다.
   다른 출처(Three.js CDN 등)와 /cheese-roll-3d/ 밖 경로는 가로채지 않습니다. */
const CACHE_NAME = 'cheese-roll-3d-v1';
const CACHE_PREFIX = 'cheese-roll-3d-';
const SCOPE_PATH = '/cheese-roll-3d/';
const PRECACHE = [
  './',
  './index.html',
  './intro.html',
  './style.css',
  './app.js',
  './manifest.webmanifest',
  './vendor/three.min.js',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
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

function isAppShell(pathname) {
  return pathname === SCOPE_PATH || pathname.endsWith('/index.html');
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
  if (url.pathname === SCOPE_PATH + 'sw.js') return;

  // 화면 이동: 네트워크 우선. index.html 캐시는 앱 껍데기를 열 때만 갱신
  if (req.mode === 'navigate') {
    const shell = isAppShell(url.pathname);
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            const key = shell ? './index.html' : req;
            caches.open(CACHE_NAME).then((cache) => cache.put(key, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then((hit) => hit || (shell ? caches.match('./index.html') : null) || caches.match('./index.html'))
        )
    );
    return;
  }

  // 정적 자원: 네트워크 우선 + 캐시 갱신, 오프라인이면 캐시 응답
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
