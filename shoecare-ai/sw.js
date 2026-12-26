/* 슈케어 AI PWA 서비스워커 — shoecare-ai-v1
   범위(scope)는 이 파일이 있는 /shoecare-ai/ 폴더로 한정됩니다.
   같은 출처의 /shoecare-ai/ 아래 GET 요청만 처리하고(루트·다른 앱 폴더는 가로채지 않음),
   네트워크 우선 전략으로 최신 파일을 받아 캐시에 저장해 오프라인에서도 앱 껍데기가 열리게 합니다.
   외부 출처 요청(Google Gemini API 등)과 POST 등은 가로채지 않고 그대로 네트워크로 보냅니다.
   (사용자 API 키와 사진 요청은 캐시에 남지 않음) */
const CACHE_PREFIX = "shoecare-ai-";
const CACHE_NAME = "shoecare-ai-v1";
const PRECACHE = [
  "./",
  "./index.html",
  "./intro.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./assets/demo-heel.jpg"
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
  // 다른 출처(Gemini API 등)는 가로채지 않음
  if (url.origin !== self.location.origin) return;
  // /shoecare-ai/ 범위 밖(루트 페이지, 다른 앱 폴더 등)은 가로채지 않음
  const scopePath = new URL(self.registration.scope).pathname; // 예: /shoecare-ai/
  if (url.pathname.indexOf(scopePath) !== 0) return;

  // 화면 이동(navigation): 네트워크 우선, 실패하면 캐시된 앱 껍데기
  if (req.mode === "navigate") {
    const path = url.pathname;
    const isAppShell = path === scopePath || path === scopePath + "index.html" || path === scopePath + "index.htm";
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
            .then((hit) => hit || (isAppShell ? caches.match("./index.html") : null))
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
