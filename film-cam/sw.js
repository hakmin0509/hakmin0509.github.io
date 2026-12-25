/* 담다 (DAMDA) — 오프라인 지원 Service Worker v3.0 (상대 경로, /film-cam/ 하위 호스팅 대응) */
'use strict';

var VERSION = 'damda-v3.0.0';
var SHELL = [
  './',
  './index.html',
  './styles.css',
  './presets.js',
  './engine.js',
  './app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION).then(function (cache) {
      return cache.addAll(SHELL);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* 페이지 이동: 네트워크 우선. 앱 셸(/film-cam/ 또는 /film-cam/index.html) 이동일 때만 index.html 캐시를 갱신해
     privacy.html 같은 다른 페이지 열람이 캐시된 index.html을 덮어쓰지 않도록 한다. */
  if (req.mode === 'navigate') {
    var indexPath = new URL('./index.html', self.location.href).pathname;
    var dirPath = new URL('./', self.location.href).pathname;
    var isShellNav = url.pathname === indexPath || url.pathname === dirPath;
    event.respondWith(
      fetch(req).then(function (res) {
        if (isShellNav && res && res.ok) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put('./index.html', copy); });
        }
        return res;
      }).catch(function () {
        var hit = isShellNav ? caches.match('./index.html').then(function (r) { return r || caches.match('./'); }) : caches.match(req, { ignoreSearch: true });
        return hit.then(function (r) {
          return r || new Response('오프라인 상태예요. 인터넷에 연결한 뒤 다시 열어 주세요.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        });
      })
    );
    return;
  }

  /* 정적 자산: 캐시 우선 + 백그라운드 갱신(stale-while-revalidate) */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
