/* 클린루 (CleanLoo) · 깨끗한 화장실 지도 PWA 서비스워커 · clean-toilet-rank-v9
   같은 출처(이 사이트)의 GET 요청을 네트워크 우선으로 처리하고, 성공한 응답을 캐시에 저장해
   오프라인에서도 앱 껍데기(HTML·매니페스트·아이콘)가 열리게 합니다.
   다른 출처 요청(OpenStreetMap Overpass API, AdSense, 사용자가 연결한 Supabase 등)은 가로채지 않고 그대로 네트워크로 보냅니다. */
const CACHE_NAME = "clean-toilet-rank-v9";
const CACHE_PREFIX = "clean-toilet-rank-";
const PRECACHE = [
  "./",
  "./index.html",
  "./intro.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon.svg",
  "./assets/qrcode.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  // 화면 이동: 네트워크 우선, 실패하면 캐시된 문서
  // 앱 껍데기(/, /index.html) 이동만 ./index.html 캐시에 반영해 intro.html이 앱 캐시를 덮지 않게 함
  if (req.mode === "navigate") {
    const isAppShell = url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
    event.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          if (isAppShell && res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then((hit) => hit || caches.match("./index.html"))
            .then((hit) => hit || caches.match("./"))
            .then((hit) => hit || new Response("오프라인 상태라 이 화면을 불러올 수 없어요.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" }
            }))
        )
    );
    return;
  }

  // 같은 출처 정적 자산: 네트워크 우선, 실패하면 캐시
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match(req))
      )
  );
});
