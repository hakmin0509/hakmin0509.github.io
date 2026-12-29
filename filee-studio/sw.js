/* Filee Studio PWA 서비스워커 — filee-studio-v1
   같은 출처(이 사이트)의 GET 요청을 네트워크 우선으로 처리하고, 성공한 응답을 캐시에 저장해
   오프라인에서도 앱 껍데기와 변환 라이브러리(pdf.js·pdf-lib·JSZip)가 열리게 합니다.
   다른 출처 요청(AdSense)은 가로채지 않고 그대로 네트워크로 보냅니다. */
const CACHE_NAME = "filee-studio-v1";
const CACHE_PREFIX = "filee-studio-";
const PRECACHE = [
  "./",
  "./index.html",
  "./intro.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./vendor/pdf.min.js",
  "./vendor/pdf.worker.min.js",
  "./vendor/pdf-lib.min.js",
  "./vendor/jszip.min.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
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
          .then((hit) => hit || new Response("오프라인 상태라 이 파일을 불러올 수 없어요.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" }
          }))
      )
  );
});
