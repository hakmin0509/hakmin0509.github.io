/* 스컬타 3D 스튜디오 PWA 서비스워커 — sculta-3d-lab-v1
   같은 출처(이 사이트)의 GET 요청을 네트워크 우선으로 처리하고 성공한 응답을 캐시에 저장해
   오프라인에서도 앱 껍데기·WASM 엔진·Three.js 뷰어·소개 이미지가 열리게 합니다. */
const CACHE_NAME = "sculta-3d-lab-v1";
const CACHE_PREFIX = "sculta-3d-lab-";
const PRECACHE = [
  "./",
  "./index.html",
  "./intro.html",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./vendor/sculta/edge.mjs",
  "./vendor/sculta/sculta.wasm",
  "./vendor/three/build/three.module.min.js",
  "./vendor/three/examples/jsm/controls/OrbitControls.js",
  "./vendor/three/examples/jsm/loaders/GLTFLoader.js",
  "./vendor/three/examples/jsm/utils/BufferGeometryUtils.js",
  "./vendor/three/examples/jsm/environments/RoomEnvironment.js",
  "./assets/intro/hero-studio.png",
  "./assets/intro/preset-mug.png",
  "./assets/intro/preset-flange.png",
  "./assets/intro/preset-stand.png",
  "./assets/intro/preset-clip.png",
  "./assets/intro/preset-sign.png",
  "./assets/intro/preset-hex.png"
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
            headers: { "content-type": "text/plain; charset=utf-8" }
          }))
      )
  );
});
