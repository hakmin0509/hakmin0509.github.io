/* 스윙체크 오프라인 캐시 서비스워커 v3 (풀스크린 카메라 UI) (실시간 카메라 코칭)
   - 앱 셸(정적 파일)만 캐시합니다. 업로드한 영상·실시간 카메라 스트림·분석 데이터는 브라우저 밖으로 나가지 않습니다.
   - MediaPipe CDN(교차 출처) 요청은 가로채지 않습니다. */
const CACHE = 'swingcheck-v3';
const ASSETS = [
  './',
  './index.html',
  './intro.html',
  './app.css',
  './app.js',
  './refs.js',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // CDN 등 교차 출처는 그대로 통과

  // 네트워크 우선 → 실패 시 캐시 (업데이트가 바로 반영되도록)
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
      }
      return res;
    }).catch(() =>
      caches.match(req).then((cached) => cached || (req.mode === 'navigate' ? caches.match('./index.html') : Promise.reject(new Error('offline'))))
    )
  );
});
