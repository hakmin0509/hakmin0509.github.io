/* AI 공부 매니저 PWA 서비스워커 — ai-study-manager-v2
   같은 출처(이 사이트)의 GET 요청을 네트워크 우선으로 처리하고, 성공한 응답을 캐시에 저장해
   오프라인에서도 앱 껍데기(HTML·매니페스트·아이콘)가 열리게 합니다.
   Gemini API(generativelanguage.googleapis.com) 등 다른 출처 요청은 가로채지 않고 그대로 네트워크로 보냅니다.
   (사용자 API 키와 요청이 캐시에 남지 않음) */
const CACHE_NAME = "ai-study-manager-v2";
const CACHE_PREFIX = "ai-study-manager-";
const PRECACHE = [
  "./",
  "./index.html",
  "./intro.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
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

  // 화면 이동(navigation): 네트워크 우선(HTTP 캐시 재검증), 실패하면 캐시된 문서
  // 앱 껍데기(/, /index.html) 이동만 ./index.html 캐시에 반영 — intro.html 등 다른 문서가 앱 오프라인 캐시를 덮지 않게 함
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
