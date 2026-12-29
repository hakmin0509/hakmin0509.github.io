/* 스윙체크 서비스워커 v4 — Network-First (항상 네트워크 우선, 오프라인일 때만 캐시)
   - HTML/CSS/JS 등 모든 동일 출처 GET 요청은 네트워크에서 먼저 받아옵니다.
   - 네트워크 요청은 HTTP 캐시를 재검증(cache: 'no-cache')하므로
     GitHub Pages·인앱 브라우저에 남은 옛 app.css·app.js가 다시 물리지 않습니다.
   - 네트워크 실패(오프라인)일 때만 캐시를 사용합니다.
   - 앱 셸(정적 파일)만 캐시합니다. 업로드한 영상·실시간 카메라 스트림·분석 데이터는 브라우저 밖으로 나가지 않습니다.
   - MediaPipe CDN(교차 출처) 요청은 가로채지 않습니다. */
const CACHE = 'swingcheck-v4';
const ASSETS = [
  './',
  './index.html',
  './intro.html',
  './app.css?v=4',
  './app.js?v=4',
  './refs.js?v=4',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(
        ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' })))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; // CDN 등 교차 출처는 그대로 통과

  // Network-First: 항상 네트워크에서 최신 파일을 받아온다.
  // HTTP 캐시에 남은 옛 파일이 응답하지 않도록 cache: 'no-cache'로 서버에 재검증한다.
  event.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res && res.ok) {
        const copy = res.clone();
        event.waitUntil(caches.open(CACHE).then((cache) => cache.put(req, copy)));
      }
      return res;
    } catch (err) {
      // 네트워크 실패(오프라인)일 때만 캐시 사용
      const cached = await caches.match(req);
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const shell = await caches.match('./index.html');
        if (shell) return shell;
      }
      return new Response('오프라인 상태입니다. 네트워크에 연결한 뒤 다시 시도해 주세요.', {
        status: 503,
        statusText: 'Offline',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
