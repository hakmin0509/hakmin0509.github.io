/* 여행 짐 검사기 PWA 서비스워커 — travel-pack-check-v1
   범위(scope)는 이 파일이 있는 폴더입니다.
   같은 출처의 이 폴더 아래 GET 요청만 처리하고(루트·다른 앱 폴더는 가로채지 않음),
   네트워크 우선 전략으로 최신 파일을 받아 캐시에 저장해 오프라인에서도 앱 껍데기가 열리게 합니다.
   모든 기록은 사용자의 브라우저(localStorage)에만 있고 서버로 보내지 않습니다. */
var CACHE_PREFIX = "travel-pack-check-";
var CACHE_NAME = "travel-pack-check-v1";
var PRECACHE = [
  "./",
  "./index.html",
  "./intro.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", function(event){
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache){ return cache.addAll(PRECACHE); })
      .then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(event){
  event.waitUntil(
    caches.keys()
      .then(function(keys){
        return Promise.all(keys.filter(function(k){
          return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME;
        }).map(function(k){ return caches.delete(k); }));
      })
      .then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(event){
  var req = event.request;
  if(req.method !== "GET") return;

  var url;
  try { url = new URL(req.url); } catch(e){ return; }
  if(url.origin !== self.location.origin) return;
  var scopePath = new URL(self.registration.scope).pathname;
  if(url.pathname.indexOf(scopePath) !== 0) return;

  if(req.mode === "navigate"){
    var path = url.pathname;
    var isAppShell = path === scopePath || path === scopePath + "index.html" || path === scopePath + "index.htm" || path === scopePath + "intro.html";
    event.respondWith(
      fetch(req, { cache: "no-cache" })
        .then(function(res){
          if(isAppShell && res && res.ok){
            var copy = res.clone();
            var key = url.pathname === scopePath + "intro.html" ? "./intro.html" : "./index.html";
            caches.open(CACHE_NAME).then(function(cache){ cache.put(key, copy); });
          }
          return res;
        })
        .catch(function(){
          return caches.match(req, { ignoreSearch: true })
            .then(function(hit){ return hit || (isAppShell ? caches.match("./index.html") : null); })
            .then(function(hit){ return hit || caches.match("./"); })
            .then(function(hit){
              return hit || new Response("오프라인 상태라 이 화면을 불러올 수 없어요.", {
                status: 503,
                headers: { "Content-Type": "text/plain; charset=utf-8" }
              });
            });
        })
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then(function(res){
        if(res && res.ok && res.type === "basic"){
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function(cache){ cache.put(req, copy); });
        }
        return res;
      })
      .catch(function(){
        return caches.match(req, { ignoreSearch: true }).then(function(hit){ return hit || caches.match(req); });
      })
  );
});
